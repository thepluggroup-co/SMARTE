#!/bin/bash
# Chaque nuit à 2 h 30, heure de Douala, par cron. Base, médias et comptes de contrôle sont chiffrés au fil de l'eau par age
# avec la clé publique (la clé privée reste hors du serveur), copiés hors du serveur par rclone, gardés 14 jours sur place et
# 30 jours hors du serveur. Aucun fichier en clair n'est écrit. Succès ou échec sont signalés au service de battement.
set -euo pipefail
cd "$(dirname "$0")/.."

# Seules ces valeurs sont lues dans .env, sans l'exécuter : une autre valeur pourrait contenir un espace.
lire() { sed -n "s/^$1=//p" .env | tail -n 1; }
cle=$(lire SAUVEGARDE_CLE_PUBLIQUE)
destination=$(lire SAUVEGARDE_DESTINATION)
surveillance=$(lire SAUVEGARDE_SURVEILLANCE)
disque_max=$(lire SAUVEGARDE_DISQUE_MAX)
disque_max=${disque_max:-85}

C="docker compose -f docker-compose.production.yml"
jour=$(date +%Y%m%d%H%M)
dossier=sauvegardes
fini=non

signaler() { if [ -n "$surveillance" ]; then curl -fsS -m 10 --retry 3 -o /dev/null "$surveillance$1" || true; fi; }
terminer() {
  if [ "$fini" != oui ]; then
    # Une sauvegarde incomplète ne doit pas passer pour bonne lors d'une restauration.
    rm -f "$dossier"/*-"$jour".*
    echo "Sauvegarde $jour en échec : rien n'est gardé de cette nuit, la purge n'est pas faite." >&2
    signaler /fail
  fi
}
trap terminer EXIT

[ -n "$cle" ] || { echo "SAUVEGARDE_CLE_PUBLIQUE manque dans .env" >&2; exit 1; }
[ -n "$destination" ] || { echo "SAUVEGARDE_DESTINATION manque dans .env" >&2; exit 1; }

occupation=$(df -P . | awk 'NR == 2 { sub("%", "", $5); print $5 }')
if [ "$occupation" -ge "$disque_max" ]; then
  echo "Disque occupé à $occupation % (seuil $disque_max %)." >&2
  exit 1
fi

mkdir -p "$dossier"
# Les comptes juste avant la base : la restauration doit retrouver les mêmes nombres.
# shellcheck disable=SC2016 # les variables se lisent dans le conteneur
$C exec -T base sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At -F ";" -v ON_ERROR_STOP=1' < scripts/comptescontrole.sql \
  | age -r "$cle" > "$dossier/comptes-$jour.txt.age"
# shellcheck disable=SC2016
$C exec -T base sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' | age -r "$cle" > "$dossier/erp-$jour.dump.age"
$C exec -T application tar czf - -C /medias . | age -r "$cle" > "$dossier/medias-$jour.tgz.age"
for f in comptes-"$jour".txt.age erp-"$jour".dump.age medias-"$jour".tgz.age; do
  [ -s "$dossier/$f" ] || { echo "$f est vide." >&2; exit 1; }
done

rclone copy "$dossier" "$destination" --include "*-$jour.*"
copies=$(rclone lsf "$destination" --include "*-$jour.*" | wc -l)
[ "$copies" -eq 3 ] || { echo "$copies fichier(s) sur 3 copiés hors du serveur." >&2; exit 1; }

find "$dossier" -type f -mtime +14 -delete
rclone delete "$destination" --min-age 30d
fini=oui
signaler ""
echo "Sauvegarde $jour faite et copiée hors du serveur."
