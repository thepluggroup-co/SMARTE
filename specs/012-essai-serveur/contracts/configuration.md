# Contrat de configuration du serveur d'essai

Réglages, scripts et services externes du serveur d'essai. Toutes les valeurs secrètes se saisissent **sur le serveur**, dans `.env` ou dans la configuration de `rclone`, jamais dans le dépôt et jamais transmises à Claude.

## Variables de l'application (`.env`, transmises par `docker-compose.production.yml`)

| Variable | Nouvelle ou transmise | Valeur sur le serveur d'essai | Rôle |
| --- | --- | --- | --- |
| `ERP_ENVIRONNEMENT` | Nouvelle | `essai` | Bandeau d'essai, en-tête `noindex`, autorise les prestataires factices |
| `ERP_ESSAI_PORTE` | Nouvelle | Identifiant commun, au moins 16 caractères | Active la porte d'essai ; l'application refuse de démarrer s'il est plus court |
| `ERP_PAIEMENT_FACTICE_SECRET` | Existante | `openssl rand -hex 32` | Prestataire de paiement factice ; refusé sans `ERP_ENVIRONNEMENT=essai` |
| `ERP_MESSAGES_FACTICE` | Existante | `1` | Prestataire de messages factice ; refusé sans `ERP_ENVIRONNEMENT=essai` |
| `ERP_IA_CLE`, `ERP_IA_MODELE` | Existantes | Clé du compte d'API de SGC, modèle choisi | Assistant Care et fiches de vente |
| `ERP_CANAL_CODES_PAR_MINUTE` | Transmise | Vide (30 par défaut) | Débit des codes de connexion des clients |
| `ERP_CANAL_CONNEXIONS_PAR_MINUTE` | Transmise | Vide (60 par défaut) | Débit des connexions des clients |
| `ERP_CANAL_CARE_PAR_MINUTE` | Transmise | Vide (30 par défaut) | Débit de l'assistant Care |
| `ERP_VIDEO_MAX_MO` | Transmise | Vide | Taille maximale d'une vidéo |
| `ERP_TACHES_PLANIFIEES` | Nouvelle, jamais dans `.env` | `non` seulement pour l'instance lancée sur une base restaurée (`run -e`) | Coupe les tâches planifiées : aucun message ni webhook renvoyé depuis d'anciennes données |

Les variables déjà présentes (`ERP_DOMAINE`, `POSTGRES_PASSWORD`, `ERP_APP_MOT_DE_PASSE`, `ERP_CLE_SECRETS`, `SGC_ADMIN_*`, débits des commandes et des paiements) gardent leur rôle. `ERP_CLE_SECRETS` est aussi gardée hors du serveur, en deux lieux.

## Variables de Caddy

| Variable | Rôle |
| --- | --- |
| `ERP_DOMAINE` | Sous-domaine de l'essai (existante) |
| `ACME_EMAIL` | Adresse du compte Let's Encrypt, qui reçoit les avertissements d'expiration (nouvelle) |

`Caddyfile` : option globale `email {$ACME_EMAIL}` ; `handle_errors 502 503` sert `public/maintenance.html`, monté en lecture seule dans le conteneur de Caddy.

## Image

| Service | Image | Construit |
| --- | --- | --- |
| `application` | `smarte/application:courante` | Oui (`build: .`) |
| `migration`, `provisionnement` | `smarte/application:courante` | Non, réutilise l'image |

Les trois services portent `pull_policy: never` : l'image n'est jamais tirée d'un registre public, où quelqu'un pourrait publier une image du même nom. Elle se construit par `docker compose -f docker-compose.production.yml build application` avant `up` ou `run`. Avant une mise à jour, l'image en place est étiquetée `smarte/application:precedente`.

## Variables de la sauvegarde (`.env`, lues par `scripts/sauvegarde.sh`)

| Variable | Exemple de forme | Rôle |
| --- | --- | --- |
| `SAUVEGARDE_CLE_PUBLIQUE` | `age1…` | Clé publique `age` ; la clé privée reste hors du serveur |
| `SAUVEGARDE_DESTINATION` | `ovh:smarte-essai-sauvegardes` | Destination `rclone` dans une autre région que le serveur |
| `SAUVEGARDE_SURVEILLANCE` | `https://hc-ping.com/<identifiant>` | Adresse de battement ; le script ajoute `/fail` en cas d'échec |
| `SAUVEGARDE_DISQUE_MAX` | `85` | Occupation du disque, en %, au-delà de laquelle la sauvegarde échoue |

Les identifiants du stockage objet vont dans la configuration de `rclone` de l'utilisateur qui lance le `cron`, saisis sur le serveur.

## Scripts

### `scripts/sauvegarde.sh` (modifié)

- Lancé par `cron` à 2 h 30, heure de Douala (fuseau du système réglé sur `Africa/Douala`).
- Produit dans `sauvegardes/` : `erp-AAAAMMJJHHMM.dump.age`, `medias-AAAAMMJJHHMM.tgz.age`, `comptes-AAAAMMJJHHMM.txt.age`. Aucun fichier en clair n'est écrit.
- Code de sortie 0 seulement si les trois fichiers existent, ne sont pas vides et sont copiés hors du serveur. Sinon, code non nul et battement `/fail`.
- Garde 14 jours sur place et 30 jours hors du serveur.

### `scripts/restauration.sh` (nouveau)

```text
scripts/restauration.sh <AAAAMMJJHHMM> <fichier de la clé privée>
```

- Prend les fichiers dans `sauvegardes/`, sinon les récupère hors du serveur.
- Déchiffre dans un dossier temporaire, effacé à la fin même en cas d'erreur.
- Supprime puis recrée la base `erp_restauration` (jamais `erp`), restaure avec `pg_restore --exit-on-error`, compte avec `scripts/comptescontrole.sql` et compare au fichier `comptes`.
- Affiche « Restauration conforme » ou la liste des tables qui diffèrent, avec un code de sortie non nul dans ce cas.
- La clé privée est apportée pour l'occasion, puis effacée du serveur.

### `scripts/comptescontrole.sql` (nouveau)

Une ligne `table;nombre` par table de contrôle, triée par nom : `commandes_web`, `documents_vente`, `ecritures`, `inscriptions`, `lignes_vente`, `mouvements_portefeuille`, `mouvements_stock`, `paiements_en_ligne`, `photos_produits`, `produits`, `reglements`, `sessions_formation`, `tiers`, `utilisateurs`, `ventes_comptoir`. Lancé par le rôle propriétaire de la base dans le conteneur, qui n'est pas soumis à la sécurité au niveau des lignes.

### `scripts/donneesessai.ts` (nouveau)

```text
docker compose -f docker-compose.production.yml run --rm -e SGC_ADMIN_EMAIL -e SGC_ADMIN_MOT_DE_PASSE application node --import tsx scripts/donneesessai.ts
```

- Refuse de tourner sans `ERP_ENVIRONNEMENT=essai`.
- Crée le serveur dans le processus, sans tâches planifiées ni porte d'essai, et se connecte avec le super administrateur créé au provisionnement.
- Appelle `peuplerDonneesFictives` (`scripts/donneesfictives.ts`, extrait de `scripts/apercu.ts`). Ne crée aucun compte.
- Relancé, il ne recrée rien et l'annonce.

## Services externes

| Service | Reçoit | Alerte |
| --- | --- | --- |
| Battement de la sauvegarde (par exemple Healthchecks.io) | Un appel par nuit, succès ou échec | E-mail au responsable technique si échec ou absence d'appel avant 4 h |
| Disponibilité (par exemple UptimeRobot) | Interrogation de `https://<domaine>/sante` toutes les 5 minutes | E-mail en cas de panne et avant l'expiration du certificat |
| Stockage objet OVHcloud, autre région | Fichiers chiffrés seulement | — |

Aucun de ces services ne reçoit de donnée de SMARTE en clair.
