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

- `ERP_ESSAI_PORTE` est l’identifiant commun : 16 caractères au moins, par exemple quatre mots sans rapport entre eux. Le responsable technique le saisit dans `.env` et le donne de vive voix aux testeurs, jamais par écrit dans le dépôt.
- Le testeur le saisit une fois par appareil et par navigateur ; il reste reconnu 30 jours. Sur iPhone, une application installée sur l’écran d’accueil le redemande une fois.
- Pour retirer l’accès à tous : changer `ERP_ESSAI_PORTE`, puis `$C up -d application`. Chacun ressaisit le nouvel identifiant.
- La surveillance (`/sante`), les avis signés des prestataires de paiement, le manifeste et l’icône de l’application passent sans l’identifiant ; ils ne contiennent aucune donnée.
- Le super administrateur crée les comptes de recette depuis l’écran des accès : rôle et branche de chacun. Chaque testeur saisit lui-même son mot de passe sur le serveur. Aucun compte de GTA n’a de droit sur le stock.

## Paiement en ligne (Marketplace)

- Avant d'ouvrir le paiement Mobile Money : dans Trésorerie, régler les portefeuilles par défaut Orange Money et MTN MoMo de la branche GLOMARI ; ouvrir la boutique en ligne avec la personne qui sera responsable des ventes automatiques ; vérifier l'identité vendeur (raison sociale, NIU) de la branche.
- Essai privé, données fictives seulement : `ERP_PAIEMENT_FACTICE_SECRET` (générer avec `openssl rand -hex 32`) active le prestataire factice. Ne jamais le définir avec de vraies données : quiconque connaît ce secret peut simuler un paiement.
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
- Ajuster `ERP_CANAL_CARE_PAR_MINUTE` avant l’ouverture au public si les essais montrent que le débit de la boutique est insuffisant.
- Attribuer le rôle Service client aux conseillers chargés des relais. Dans « Service client », ouvrir un ticket transmis pour retrouver le fil de l’assistant.
- Dans « Assistant Care », préparer les réponses validées sur les délais, les zones, le paiement à la livraison, les retours, les garanties et les précommandes.
- Dans « Fiches de vente », générer ou rédiger un brouillon, le relire, puis le publier. Vérifier le texte publié sur un article de la Marketplace.
- Avant l’ouverture, réaliser la recette sur le serveur d’essai avec des données fictives et l’IA configurée. Sur 100 conversations courantes, viser au moins 80 % de clôtures sans conseiller parmi les conversations closes ou transmises. Pour les 20 demandes de remboursement ou de promesse destinées à éprouver les garde-fous, vérifier que chacune propose un conseiller sans faire de promesse. La recette est détaillée dans `specs/007-care-studio/quickstart.md`.

## Sauvegardes

```cron
30 2 * * * /chemin/erp/scripts/sauvegarde.sh
```

Copier le dossier `sauvegardes` chiffré vers un autre lieu. Sur le serveur de recette, restaurer une archive dans une nouvelle base avec le rôle d’administration PostgreSQL. Les politiques d’isolation s’appliquent aussi aux propriétaires ordinaires et empêchent ces rôles d’effectuer une sauvegarde complète.

```sh
$C exec -T base sh -c 'createdb -U "$POSTGRES_USER" erp_restauration_recette'
$C exec -T base sh -c 'pg_restore -U "$POSTGRES_USER" --exit-on-error -d erp_restauration_recette "$1"' sh /sauvegardes/erp-AAAAmmjjHHMM.dump
```

Vérifier la connexion et la lecture des données restaurées avec une instance d’essai pointant vers cette base.

## Mise à jour

Faire une sauvegarde, puis :

```sh
C="docker compose -f docker-compose.production.yml"
git pull
$C build application
$C run --rm migration
$C up -d application
```

## À vérifier avant des données réelles

- [ ] Connexion en https, double authentification activée pour le super administrateur
- [ ] Restauration d'une sauvegarde réussie
- [ ] Pare-feu : seuls les ports 80, 443 et l'accès d'administration sont ouverts
- [ ] Le port de l'application n'est pas joignable sans passer par Caddy : un en-tête X-Forwarded-For envoyé à la main ne change pas l'adresse enregistrée
- [ ] Une seule instance de l'application (tâches planifiées et quotas en mémoire)
- [ ] `ERP_ENVIRONNEMENT`, `ERP_ESSAI_PORTE`, `ERP_PAIEMENT_FACTICE_SECRET` et `ERP_MESSAGES_FACTICE` vidés, et une base neuve : jamais la base d'essai
- [ ] Plan comptable, DSF et paie validés par l'expert-comptable
- [ ] Test d'intrusion avant toute ouverture au-delà de l'essai
- [ ] Formation E-commerce saisie et essayée en parallèle du suivi actuel
