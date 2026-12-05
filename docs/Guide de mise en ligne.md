# Guide de mise en ligne d'essai

Ce guide couvre l’installation de l’ERP SMARTE en préproduction. Pour la recette GTA et GLOMARI, utiliser une base, des secrets et un domaine dédiés.

## Préproduction privée

- Restreindre l’accès aux testeurs via un VPN ou des règles réseau avant de démarrer Caddy. Vérifier l’accès HTTPS depuis le réseau de recette et l’absence d’accès depuis l’extérieur. Adapter la configuration de certificats à l’accès réseau retenu.
- Utiliser des données fictives. Créer des comptes nominatifs de recette pour Direction, Formateur, Magasinier et Service client. Attribuer les droits de chaque branche avant la recette.
- Pour la boutique glomari-web, suivre la section « Boutique GLOMARI Marketplace » : elle s'installe avec l'ERP, sur le même serveur. Pour la boutique Bagisto, déployer une instance Bagisto dédiée avec l’extension du dépôt et son planificateur. Renseigner `ERP_GLOMARI_ORGANISATION` et `ERP_GLOMARI_JETON` sur l’ERP et le même jeton côté boutique. L’identifiant est celui de l’organisation de recette. Les réglages de l’extension et les scénarios figurent dans le [guide d’intégration](<GLOMARI et SMARTE en local.md>).
- Relever les résultats des parcours GTA, commande GLOMARI avec retrait, caisse hors connexion, contrôle des droits et impression. Restaurer une sauvegarde dans une base isolée et vérifier la connexion et les enregistrements après restauration. [Scénarios de recette](../specs/008-refonte-interface-smarte/quickstart.md)

## Avant de commencer

1. Relire puis fusionner la demande unique vers `main`.
2. Serveur Linux avec Docker, 2 vCPU et 4 Go de mémoire au moins, ports 80 et 443 ouverts. Aucun mot de passe n'est à transmettre à Claude.
3. Un sous-domaine, par exemple `erp.smartecoaching.com`, pointant vers le serveur, et un second pour la boutique GLOMARI (`GLOMARI_DOMAINE`).

## Installation

```sh
git clone <dépôt> erp && git clone <dépôt glomari-web> glomari-web && cd erp
cp .env.production.exemple .env     # remplir : mots de passe avec openssl rand -hex 32
C="docker compose -f docker-compose.production.yml"
$C config --quiet
$C --profile outils build
$C up -d base
$C run --rm migration
$C run --rm provisionnement
$C run --rm provisionnement node --import tsx scripts/provisionnerglomari.ts   # lieux de GLOMARI, relançable
$C up -d application web
curl -f https://<domaine>/sante
```

La deuxième commande de provisionnement crée sous GLOMARI les lieux « GLOMARI Mall Douala », « Entrepôt GLOMARI Mall Douala » et « Agence de Yaoundé » ; relancée, elle ne recrée rien (en local : `npm run provisionner:glomari`). Vider ensuite `SGC_ADMIN_MOT_DE_PASSE` dans `.env`. Conserver `ERP_CLE_SECRETS` hors du serveur : sans elle, les données chiffrées sont perdues. Se connecter, changer le mot de passe et activer la double authentification depuis « Mon compte ».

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
git pull && git -C ../glomari-web pull
$C --profile outils build
$C run --rm migration
$C up -d application boutique
```

## À vérifier avant des données réelles

- [ ] Connexion en https, double authentification activée pour le super administrateur
- [ ] Restauration d'une sauvegarde réussie
- [ ] Pare-feu : seuls les ports 80, 443 et l'accès d'administration sont ouverts
- [ ] Le port de l'application n'est pas joignable sans passer par Caddy : un en-tête X-Forwarded-For envoyé à la main ne change pas l'adresse enregistrée
- [ ] Une seule instance de l'application (tâches planifiées et quotas en mémoire)
- [ ] Le port de la boutique n'est pas joignable sans Caddy : `curl -m 5 http://<adresse du serveur>:3000` échoue
- [ ] Sur le domaine de la boutique, une écriture vers l'ERP est refusée : `curl -s -o /dev/null -w '%{http_code}' -X POST https://<GLOMARI_DOMAINE>/marketplace/x/commandes` rend 405
- [ ] Plan comptable, DSF et paie validés par l'expert-comptable
- [ ] Test d'intrusion avant toute ouverture au-delà de l'essai
- [ ] Formation E-commerce saisie et essayée en parallèle du suivi actuel
