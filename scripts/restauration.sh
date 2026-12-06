#!/bin/bash
# Restaure une sauvegarde dans la base erp_restauration, jamais dans erp, puis compare ses comptes de contrôle à ceux pris au
# moment de la sauvegarde. La clé privée age est apportée pour l'occasion, puis effacée du serveur.
#   scripts/restauration.sh AAAAMMJJHHMM <fichier de la clé privée>
set -euo pipefail
cd "$(dirname "$0")/.."

[ $# -eq 2 ] || { echo "Usage : $0 AAAAMMJJHHMM <fichier de la clé privée>" >&2; exit 2; }
jour=$1
cle=$2
[[ "$jour" =~ ^[0-9]{12}$ ]] || { echo "Horodatage attendu : AAAAMMJJHHMM, par exemple 202612070230." >&2; exit 2; }
[ -r "$cle" ] || { echo "Clé privée illisible : $cle" >&2; exit 2; }

C="docker compose -f docker-compose.production.yml"
destination=$(sed -n "s/^SAUVEGARDE_DESTINATION=//p" .env | tail -n 1)
temporaire=$(mktemp -d)
trap 'rm -rf "$temporaire"' EXIT

# Sur place si la sauvegarde y est encore, sinon hors du serveur.
fichier() {
  if [ -s "sauvegardes/$1" ]; then
    echo "sauvegardes/$1"
  else
    rclone copyto "$destination/$1" "$temporaire/$1" >&2
    echo "$temporaire/$1"
  fi
}
base=$(fichier "erp-$jour.dump.age")
comptes=$(fichier "comptes-$jour.txt.age")
medias=$(fichier "medias-$jour.tgz.age")

age -d -i "$cle" "$comptes" > "$temporaire/comptes-origine.txt"
age -d -i "$cle" "$medias" | tar tzf - > /dev/null
echo "Archive des médias lisible."

# shellcheck disable=SC2016 # les variables se lisent dans le conteneur
$C exec -T base sh -c 'dropdb -U "$POSTGRES_USER" --if-exists erp_restauration && createdb -U "$POSTGRES_USER" erp_restauration'
# shellcheck disable=SC2016
age -d -i "$cle" "$base" | $C exec -T base sh -c 'pg_restore -U "$POSTGRES_USER" --exit-on-error -d erp_restauration'
# shellcheck disable=SC2016
$C exec -T base sh -c 'psql -U "$POSTGRES_USER" -d erp_restauration -At -F ";" -v ON_ERROR_STOP=1' < scripts/comptescontrole.sql \
  > "$temporaire/comptes-restauration.txt"

if diff "$temporaire/comptes-origine.txt" "$temporaire/comptes-restauration.txt"; then
  echo "Restauration conforme : $(wc -l < "$temporaire/comptes-origine.txt") tables de contrôle identiques dans erp_restauration."
else
  echo "Écarts entre la sauvegarde (<) et la restauration (>) : voir ci-dessus." >&2
  exit 1
fi
