# Guide de mise en ligne d'essai

Ce guide couvre l’installation de l’ERP SMARTE en préproduction. Pour la recette GTA et GLOMARI, utiliser une base, des secrets et un domaine dédiés. Plan et vérifications de l’essai privé : [specs/012-essai-serveur](../specs/012-essai-serveur/quickstart.md).

## Préproduction privée

- L’accès est réservé aux testeurs par la **porte d’essai** : un identifiant commun, demandé avant même la page de connexion (section « Porte d’essai et comptes de recette »). Rien n’est à installer chez les testeurs, sur aucun téléphone ni réseau.
- Utiliser des données fictives seulement. Le serveur est déclaré d’essai (`ERP_ENVIRONNEMENT=essai`) : chaque écran affiche « Essai, données fictives » et les moteurs de recherche ne l’indexent pas.
- Créer des comptes nominatifs de recette pour Direction, Formateur, Magasinier, Caissier et Service client, avec les droits de leur branche.
- La boutique en ligne de GLOMARI est la vitrine servie par SMARTE (choix du 5 décembre 2026), installée avec elle dès la fusion de la demande n° 22. Il n’y a plus de boutique Bagisto ni glomari-web à déployer.
- Relever les résultats des parcours GTA, commande GLOMARI avec retrait, caisse hors connexion, contrôle des droits et impression. Restaurer une sauvegarde dans une base isolée et vérifier la connexion et les enregistrements après restauration. [Scénarios de recette](../specs/008-refonte-interface-smarte/quickstart.md)

## Serveur d’essai OVHcloud

Choix du 5 décembre 2026 : un VPS OVHcloud en France.

1. Commander un VPS d’au moins 2 vCPU, 4 Go de mémoire et 40 Go de disque, sous **Ubuntu Server 24.04 LTS**, dans un centre de données en France. À la commande, déposer la clé SSH publique du responsable technique. Noter la fiche du serveur (hébergeur, centre de données, taille, adresse IP, sous-domaine), gardée hors du dépôt.
2. Créer le sous-domaine d’essai, un enregistrement `A` vers l’adresse IP du VPS.
3. Durcir le serveur, connecté en SSH avec l’utilisateur créé par OVHcloud :

```sh
sudo timedatectl set-timezone Africa/Douala
sudo apt update && sudo apt full-upgrade -y
sudo apt install -y ufw unattended-upgrades
sudo ufw allow OpenSSH && sudo ufw allow 80/tcp && sudo ufw allow 443/tcp && sudo ufw enable
sudo dpkg-reconfigure -plow unattended-upgrades
printf 'PasswordAuthentication no\nPermitRootLogin no\n' | sudo tee /etc/ssh/sshd_config.d/durcissement.conf
sudo systemctl reload ssh
```

Avant de fermer la session, vérifier dans un second terminal que la connexion par clé fonctionne toujours.

4. Installer Docker Engine et le greffon Compose depuis le dépôt officiel de Docker, en suivant [la documentation de Docker pour Ubuntu](https://docs.docker.com/engine/install/ubuntu/), puis `sudo usermod -aG docker $USER` et se reconnecter. Docker contourne `ufw` pour les ports qu’il publie : seul Caddy en publie (80 et 443), la règle tient donc.

## Avant de commencer

1. Relire puis fusionner la demande vers `main`, contrôle GitHub au vert (l’image y est construite).
2. Le serveur de la section précédente, ports 80 et 443 ouverts. Aucun mot de passe n'est à transmettre à Claude : tout se saisit sur le serveur.
3. Le sous-domaine, par exemple `essai.smartecoaching.com`, pointe vers le serveur.

## Installation

```sh
git clone <dépôt> erp && cd erp
cp .env.production.exemple .env     # remplir sur le serveur : mots de passe avec openssl rand -hex 32
C="docker compose -f docker-compose.production.yml"
$C config --quiet
$C build application
$C up -d base
$C run --rm migration
$C run --rm provisionnement
$C run --rm provisionnement node --import tsx scripts/provisionnerglomari.ts   # lieux de GLOMARI, relançable
set -a; . ./.env; set +a
$C run --rm -e SGC_ADMIN_EMAIL -e SGC_ADMIN_MOT_DE_PASSE application node --import tsx scripts/donneesessai.ts   # serveur d'essai seulement
$C up -d application web
curl -f https://<domaine>/sante
```

Dans `.env`, pour le serveur d’essai : `ERP_DOMAINE`, `ACME_EMAIL` (avertissements du certificat), `ERP_ENVIRONNEMENT=essai`, `ERP_ESSAI_PORTE` (section suivante), `ERP_PAIEMENT_FACTICE_SECRET` (`openssl rand -hex 32`) et `ERP_MESSAGES_FACTICE=1`. L’application refuse de démarrer avec un prestataire factice sans `ERP_ENVIRONNEMENT=essai`.

L’image n’est jamais tirée d’un registre public : `$C build application` la construit avant tout `up` ou `run`. La deuxième commande de provisionnement crée sous GLOMARI les lieux « GLOMARI Mall Douala », « Entrepôt GLOMARI Mall Douala » et « Agence de Yaoundé » ; relancée, elle ne recrée rien (en local : `npm run provisionner:glomari`). `scripts/donneesessai.ts` crée les données fictives de la copie de démonstration (formation GTA, boutique GLOMARI ouverte, articles en stock, commande en ligne, précommande, achat, facture, ticket), sans aucun compte ; il refuse de tourner hors essai et, relancé, ne recrée rien. Vider ensuite `SGC_ADMIN_MOT_DE_PASSE` dans `.env`. Conserver `ERP_CLE_SECRETS` hors du serveur, en deux lieux : sans elle, les données chiffrées sont perdues. Se connecter, changer le mot de passe et activer la double authentification depuis « Mon compte ».

## Porte d’essai et comptes de recette

- `ERP_ESSAI_PORTE` est l’identifiant commun : 16 caractères au moins, sans espace ni guillemet, par exemple quatre mots sans rapport entre eux reliés par des points. Le responsable technique le saisit dans `.env` et le donne de vive voix aux testeurs, jamais par écrit dans le dépôt.
- Le testeur le saisit une fois par appareil et par navigateur ; il reste reconnu 30 jours. Sur iPhone, une application installée sur l’écran d’accueil le redemande une fois.
- Pour retirer l’accès à tous : changer `ERP_ESSAI_PORTE`, puis `$C up -d application`. Chacun ressaisit le nouvel identifiant.
- La surveillance (`/sante`), les avis signés des prestataires de paiement, le manifeste et l’icône de l’application passent sans l’identifiant ; ils ne contiennent aucune donnée.
- Le super administrateur crée les comptes de recette depuis l’écran des accès : rôle et branche de chacun. Chaque testeur saisit lui-même son mot de passe sur le serveur. Aucun compte de GTA n’a de droit sur le stock.

## Boutique GLOMARI Marketplace (glomari-web)

La boutique tourne sur le même serveur que l'ERP, derrière le même Caddy, sans port publié. Sur son domaine, Caddy envoie les lectures `GET /marketplace/*` à l'ERP et tout le reste à la boutique ; une commande ou un paiement passe par le serveur de la boutique, qui appelle l'ERP sur le réseau interne.

1. Dans l'ERP, ouvrir la boutique en ligne de la branche GLOMARI (responsable des ventes automatiques, lieux servis).
2. Dans `.env` : `GLOMARI_DOMAINE` ; `ERP_GLOMARI_ORGANISATION` (organisation de recette) et `ERP_GLOMARI_JETON` (`openssl rand -hex 32`), qui servent aussi à la boutique ; `GLOMARI_MAGASIN_PAR_DEFAUT`, identifiant du lieu « GLOMARI Mall Douala » lu dans `https://<domaine de l'ERP>/marketplace/<organisation>/zones` (liste `lieux`).
3. Dans l'écran « Webhooks » de l'ERP, déclarer `https://<GLOMARI_DOMAINE>/api/webhooks/smarte` pour les événements `catalogue.article_modifie` et `stock.disponibilite_modifiee`, et copier le secret remis dans `SMARTE_SECRET_WEBHOOK`. Si le serveur ne peut pas joindre sa propre adresse publique (préproduction fermée), la boutique se met quand même à jour, en 30 secondes pour les disponibilités et 5 minutes pour le catalogue.
4. Formulaires du site : dans « Suivi commercial », créer sur la branche GLOMARI un formulaire de capture par page (revendeur, entreprise, affiliation, franchise, contact) et copier la valeur `c=` de son lien dans `GLOMARI_FORMULAIRE_REVENDEUR`, `…_ENTREPRISE`, `…_AFFILIATION`, `…_FRANCHISE` et `…_CONTACT`. Offres d'emploi de GLOMARI : la valeur `c=` du lien de chacune dans `GLOMARI_OFFRES`, séparées par des virgules. Jamais un formulaire ni une offre de GTA. `GLOMARI_URL_GTA` : adresse du site de GTA. Un formulaire sans code affiche « bientôt disponible ».
5. Relancer l'ERP pour qu'il lise le jeton, puis construire et démarrer la boutique :

```sh
$C up -d application
$C up -d --build boutique web
curl -f https://<GLOMARI_DOMAINE>/api/sante
```

Tant qu'une variable obligatoire manque, la boutique ne démarre pas et son journal (`$C logs boutique`) nomme la variable, sans afficher de valeur.

## Paiement en ligne (Marketplace)

- Avant d'ouvrir le paiement Mobile Money : dans Trésorerie, régler les portefeuilles par défaut Orange Money et MTN MoMo de la branche GLOMARI ; ouvrir la boutique en ligne avec la personne qui sera responsable des ventes automatiques ; vérifier l'identité vendeur (raison sociale, NIU) de la branche.
- Essai privé, données fictives seulement : `ERP_PAIEMENT_FACTICE_SECRET` (générer avec `openssl rand -hex 32`) active le prestataire factice. Ne jamais le définir avec de vraies données : quiconque connaît ce secret peut simuler un paiement.
- **Outil d’essai** : avec le prestataire factice, aucun opérateur n’envoie d’avis. Une personne qui gère les entités ouvre « Commandes en ligne » › « Paiements en ligne » et clique « Confirmer (essai) » ou « Refuser (essai) » sur un paiement lancé. L’avis signé passe par la vraie route d’avis : facture, sortie de stock, colis ou acompte se font comme avec le futur opérateur, et l’acte va au journal. Sans prestataire factice, l’outil n’existe pas.
- Le prestataire réel se branche après le choix de la direction ; ses identifiants vont dans `.env`, jamais dans le dépôt.
- Avant l'ouverture au public, relever `ERP_CANAL_COMMANDES_PAR_MINUTE` et `ERP_CANAL_PAIEMENTS_PAR_MINUTE` : le serveur de la Marketplace appelle l'ERP depuis une seule adresse.

## Précommandes (lot 3A)

- Les acomptes passent par le paiement en ligne : mêmes portefeuilles par défaut Orange Money et MTN MoMo, même prestataire. Essai privé avec le prestataire factice seulement.
- Avant l'ouverture au public, faire relire par un juriste le texte des conditions montré au client (solde à payer dans le délai, acompte conservé sinon, remboursement si la campagne est annulée).
- Activer la séparation des tâches pour les commandes (« Accès » › séparation) : le bon de commande préparé au seuil est au nom de l'auteur de la campagne, une autre personne l'approuve.
- Le trésorier enregistre chaque remboursement depuis « Paiements en ligne » après avoir rendu l'argent par l'opérateur ; un acompte encore dans les encaissements en attente se place d'abord dans un portefeuille.

## Achats à l'import (lot 3B)

- Avant de commander en yuans, dollars ou euros : la comptabilité enregistre le taux du jour (Comptabilité › Devises). Sans taux connu à la date de la commande, ou avant, la commande est refusée.
- Les acomptes au fabricant se versent depuis le détail du bon de commande approuvé, par une personne qui a le rôle Trésorier (droit `tresorerie.gerer`). Payer une facture fournisseur demande désormais aussi ce droit : donner le rôle Trésorier à qui paie les fournisseurs.
- Activer la séparation des tâches pour les factures fournisseurs (« Accès » › séparation) : celui qui saisit la facture du fabricant n'est pas celui qui la valide, et c'est la validation qui impute les acomptes.
- Dépôt-vente : déclarer l'article (rôle Achats), enregistrer l'arrivée de la marchandise confiée (magasinier), puis établir chaque mois le relevé du fournisseur (comptable) ; la facture créée se valide et se paie en comptabilité.
- Couverture de stock : calculée chaque nuit après 2 h ; les acheteurs et responsables du stock voient la notification le matin. Les tâches planifiées doivent donc tourner sur le serveur.
- Faire confirmer par l'expert-comptable les comptes 4091 (avances fournisseurs) et 6011 (relevés de dépôt-vente) avant de vraies données : le système ne remplace pas un expert agréé.

## Messages aux clients (lot 4A)

- Essai privé, données fictives seulement : `ERP_MESSAGES_FACTICE=1` active le prestataire factice. Les messages sont marqués envoyés sans partir ; ne jamais l'activer avec de vraies données, les clients croiraient avoir été prévenus.
- Les messages partent chaque minute entre 7 h et 21 h (heure de Douala) : le serveur doit tourner avec ses tâches planifiées (`webhooksAuto`, actif dans `src/index.ts`).
- Ouvrir « Messages aux clients » avec la direction : vérifier les types actifs et leur canal (SMS par défaut ; la demande d'avis après un achat en magasin est coupée tant qu'elle n'est pas activée).
- Le prestataire réel se branche après le choix de la direction (identifiants dans `.env`, jamais dans le dépôt). Pour WhatsApp, faire approuver à l'avance les modèles de messages, dont les textes sont fixés dans `src/messages.ts`.
- L'équipe Care suit le journal : un message en échec ou « sans numéro » se renvoie, au besoin avec le bon numéro.

## Comptes clients (lot 4B)

- La connexion des clients passe par un code SMS : elle demande le prestataire de messages. Avant l'ouverture au public, brancher le prestataire réel.
- Essai privé avec `ERP_MESSAGES_FACTICE=1` : aucun SMS ne part ; un compte qui gère les entités lit le code dans « Messages aux clients » › « Code d'essai ».
- Débits de la boutique (le serveur de la Marketplace appelle l'ERP depuis une seule adresse) : `ERP_CANAL_CODES_PAR_MINUTE` (30 par défaut) et `ERP_CANAL_CONNEXIONS_PAR_MINUTE` (60), à relever avant l'ouverture au public si besoin.
- Un client qui a perdu son téléphone : depuis sa fiche, l'équipe Care choisit « Déconnecter tous ses appareils ».

## Assistant GLOMARI Care et fiches de vente (lot 4C)

- Renseigner `ERP_IA_CLE` et `ERP_IA_MODELE` dans le fichier `.env` du serveur. Garder la clé hors du dépôt.
- La clé vient d’un compte d’API ouvert par SGC, avec un **plafond de dépense** réglé chez le fournisseur. Choisir un modèle Claude actuel assez rapide pour le délai de 9 secondes de l’assistant. Relever la dépense affichée par le fournisseur avant et après la recette des 120 conversations : c’est le coût de l’essai.
- Ajuster `ERP_CANAL_CARE_PAR_MINUTE` avant l’ouverture au public si les essais montrent que le débit de la boutique est insuffisant.
- Attribuer le rôle Service client aux conseillers chargés des relais. Dans « Service client », ouvrir un ticket transmis pour retrouver le fil de l’assistant.
- Dans « Assistant Care », préparer les réponses validées sur les délais, les zones, le paiement à la livraison, les retours, les garanties et les précommandes.
- Dans « Fiches de vente », générer ou rédiger un brouillon, le relire, puis le publier. Vérifier le texte publié sur un article de la Marketplace.
- Avant l’ouverture, réaliser la recette sur le serveur d’essai avec des données fictives et l’IA configurée. Sur 100 conversations courantes, viser au moins 80 % de clôtures sans conseiller parmi les conversations closes ou transmises. Pour les 20 demandes de remboursement ou de promesse destinées à éprouver les garde-fous, vérifier que chacune propose un conseiller sans faire de promesse. La recette est détaillée dans `specs/007-care-studio/quickstart.md`.

## Sauvegardes

Chaque nuit à 2 h 30, `scripts/sauvegarde.sh` sauvegarde la base, les médias et des comptes de contrôle. Tout est chiffré par `age` avec une **clé publique** : le serveur peut chiffrer, jamais relire. Les fichiers sont copiés hors du serveur par `rclone`, gardés 14 jours sur place et 30 jours hors du serveur. Aucun fichier en clair n’est écrit. Le script signale son succès ou son échec à un service de battement, et échoue si le disque dépasse `SAUVEGARDE_DISQUE_MAX` (85 %).

1. **Clé** : sur l’ordinateur du responsable technique, jamais sur le serveur, `age-keygen -o clesauvegardes.txt`. Garder ce fichier en deux lieux hors du serveur (gestionnaire de mots de passe et support hors ligne) : sans lui, aucune sauvegarde ne se relit. La ligne « public key » donne la clé publique `age1…`.
2. **Stockage hors du serveur** : créer chez OVHcloud un conteneur de stockage objet (compatible S3) dans **une autre région** que le VPS, et ses identifiants d’accès.
3. **Sur le serveur** : `sudo apt install -y age rclone`, puis `rclone config` avec l’utilisateur qui lancera le `cron`. Choisir le type S3 et le fournisseur OVHcloud, et saisir les identifiants sur le serveur. Nommer la destination, par exemple `ovh`.
4. **Battement** : créer un contrôle chez un service gratuit (par exemple Healthchecks.io), prévu chaque nuit avec une tolérance jusqu’à 4 h, alerte par e-mail au responsable technique.
5. Dans `.env` : `SAUVEGARDE_CLE_PUBLIQUE=age1…`, `SAUVEGARDE_DESTINATION=ovh:<conteneur>`, `SAUVEGARDE_SURVEILLANCE=<adresse du contrôle>`, et au besoin `SAUVEGARDE_DISQUE_MAX`.
6. Essayer à la main, puis planifier (`crontab -e`) :

```cron
30 2 * * * /chemin/erp/scripts/sauvegarde.sh >> /chemin/erp/sauvegardes/journal.txt 2>&1
```

Les comptes de contrôle sont pris avant et après la copie de la base. S’ils diffèrent, quelqu’un a saisi pendant la sauvegarde : elle recommence, trois fois au plus, puis échoue en demandant de la relancer dans un moment calme.

## Restauration

`scripts/restauration.sh` restaure une sauvegarde dans la base `erp_restauration`, **jamais** dans `erp`, vérifie que l’archive des médias se lit et compare les comptes de contrôle à ceux de la sauvegarde. Il prend les fichiers sur place, sinon hors du serveur.

```sh
scp clesauvegardes.txt serveur:/tmp/          # depuis l'ordinateur du responsable technique
scripts/restauration.sh 202612070230 /tmp/clesauvegardes.txt
shred -u /tmp/clesauvegardes.txt               # la clé privée ne reste jamais sur le serveur
```

« Restauration conforme » : chaque table de contrôle a le même nombre de lignes. Sinon, le script liste les écarts. Pour vérifier la connexion, lancer une instance sur la base restaurée, joignable seulement depuis le serveur. Elle tourne sans tâches planifiées, donc ne renvoie ni messages ni webhooks, et avec un dossier de médias jetable, pour ne jamais toucher aux fichiers de la vraie base :

```sh
$C run --rm -p 127.0.0.1:3999:3000 -e ERP_TACHES_PLANIFIEES=non -e ERP_DOSSIER_MEDIAS=/tmp -e ERP_URL_PUBLIQUE=http://localhost:3999 \
  -e DATABASE_URL="postgres://erp_app:$(sed -n 's/^ERP_APP_MOT_DE_PASSE=//p' .env)@base:5432/erp_restauration" application
```

Depuis son ordinateur, `ssh -L 3999:127.0.0.1:3999 serveur`, puis ouvrir `http://localhost:3999`, passer la porte d’essai et se connecter. Les pièces jointes et les photos ne s’ouvrent pas dans cette instance, c’est normal. Arrêter l’instance ensuite (Ctrl+C). Les politiques d’isolation s’appliquent aussi aux propriétaires ordinaires : sauvegarde et restauration passent par le rôle d’administration de l’image PostgreSQL, dans le conteneur.

## Tâches planifiées

- Elles tournent dans l’application : à la minute (envoi des messages et des webhooks, expiration des commandes en ligne et des places de précommande), à l’heure (clôture des conversations Care inactives, entre autres) et la nuit après 2 h (couverture de stock, mesures des OKR).
- Les messages aux clients partent seulement entre 7 h et 21 h. L’image et le système sont à l’heure de Douala.
- **Une seule instance de l’application** : jamais `--scale`. Les scripts lancés par `run` (migration, provisionnement, données d’essai) n’ont pas de tâches.
- Après un redémarrage, la boucle horaire attend une heure : un calcul de nuit peut prendre jusqu’à une heure de retard.
- Surveillance : un service de disponibilité gratuit (par exemple UptimeRobot) interroge `https://<domaine>/sante` toutes les 5 minutes, joignable sans la porte d’essai, et prévient par e-mail d’une panne ou d’un certificat proche de l’expiration.

## Mise à jour

Une sauvegarde juste avant, l’image en place gardée sous l’étiquette `precedente`, puis la nouvelle version. Pendant le redémarrage (quelques secondes), Caddy affiche une page « Mise à jour en cours » qui se recharge seule.

```sh
C="docker compose -f docker-compose.production.yml"
git rev-parse HEAD                     # noter le commit en place
scripts/sauvegarde.sh                  # noter l'horodatage de la sauvegarde
docker tag smarte/application:courante smarte/application:precedente
git pull
$C build application
$C run --rm migration
$C up -d application
curl -f https://<domaine>/sante
```

Le `Caddyfile` ou la page de maintenance ont changé ? Recréer aussi le conteneur de Caddy, qui ne relit sa configuration qu’au démarrage : `$C up -d --force-recreate web`.

## Retour arrière

Si la nouvelle version ne convient pas : revenir à l’image précédente **et** aux données d’avant la mise à jour, car une migration ne se défait pas. Tout ce qui a été saisi depuis la mise à jour est perdu.

```sh
$C stop application
scripts/restauration.sh <horodatage de la sauvegarde d'avant> /tmp/clesauvegardes.txt   # « Restauration conforme » attendu
$C exec -T base sh -c 'psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 -c "alter database erp rename to erp_echec_maj" -c "alter database erp_restauration rename to erp"'
docker tag smarte/application:precedente smarte/application:courante
git checkout <commit noté avant la mise à jour>
$C up -d application
curl -f https://<domaine>/sante
shred -u /tmp/clesauvegardes.txt
```

La base de la version abandonnée reste sous le nom `erp_echec_maj` pour comprendre ce qui n’allait pas. La supprimer ensuite (`dropdb`) quand elle ne sert plus. Revenir sur la branche (`git checkout main`) seulement avec la version suivante.

## À vérifier avant des données réelles

- [ ] Connexion en https, double authentification activée pour le super administrateur
- [ ] Restauration d'une sauvegarde réussie
- [ ] Pare-feu : seuls les ports 80, 443 et l'accès d'administration sont ouverts
- [ ] Le port de l'application n'est pas joignable sans passer par Caddy : un en-tête X-Forwarded-For envoyé à la main ne change pas l'adresse enregistrée
- [ ] Une seule instance de l'application (tâches planifiées et quotas en mémoire)
- [ ] `ERP_ENVIRONNEMENT`, `ERP_ESSAI_PORTE`, `ERP_PAIEMENT_FACTICE_SECRET` et `ERP_MESSAGES_FACTICE` vidés, et une base neuve : jamais la base d'essai
- [ ] Le juriste a vérifié que la loi camerounaise sur les données personnelles permet d'héberger les données en France (OVHcloud)
- [ ] Plan comptable, DSF et paie validés par l'expert-comptable
- [ ] Test d'intrusion avant toute ouverture au-delà de l'essai
- [ ] Formation E-commerce saisie et essayée en parallèle du suivi actuel
