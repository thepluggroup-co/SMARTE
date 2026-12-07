# Recherche : essai privé de SMARTE sur un serveur

Phase 0 du [plan](plan.md). Chaque point donne la décision, sa raison et les solutions écartées. Les prix sont des ordres de grandeur connus au 5 décembre 2026, à vérifier au moment de commander.

## État de départ relevé dans le dépôt

- `docker-compose.production.yml` prévoit déjà la base PostgreSQL 16, l'application, Caddy et deux services d'installation (migration, provisionnement). L'application n'expose aucun port vers l'extérieur ; seul Caddy publie 80 et 443.
- `Dockerfile` : Node 22, `TZ=Africa/Douala`, exécution par `tsx`, utilisateur `node`. L'image n'a jamais été construite dans le contrôle GitHub.
- `scripts/sauvegarde.sh` produit un fichier `pg_dump` et une archive des médias, **non chiffrés**, gardés 14 jours sur place, sans copie hors serveur ni alerte.
- Les tâches planifiées tournent dans le processus de l'application (`webhooksAuto`, `src/serveur.ts`) : boucle horaire pour les calculs de nuit, boucle à la minute pour les messages, les webhooks et l'expiration des commandes et des places de précommande. Elles exigent une seule instance.
- `src/index.ts` lit `ERP_CANAL_CODES_PAR_MINUTE`, `ERP_CANAL_CONNEXIONS_PAR_MINUTE`, `ERP_CANAL_CARE_PAR_MINUTE` et `ERP_VIDEO_MAX_MO`, mais `docker-compose.production.yml` ne les transmet pas.
- **Aucun moyen de simuler un avis de paiement factice hors des tests** : `signerAvisFactice` n'est utilisé que par `tests/paiementoutils.ts`. Sur un serveur, une commande Mobile Money resterait « lancée » pour toujours.
- **L'application envoie `Authorization: Bearer <jeton>` à chaque appel** (`public/app.js`, `caisse.js`, `documents.js`, `modules.js`…). Ce point écarte l'authentification HTTP de base (R2).
- Le guide de mise en ligne décrit encore une boutique Bagisto, remplacée le 5 décembre 2026 par la vitrine servie par SMARTE (demande n° 22).
- La demande n° 20 (hébergement de glomari-web) est devenue sans objet ; son idée de valider la configuration de production dans le contrôle GitHub est reprise en R11.

## R1 — Serveur chez OVHcloud, en France

**Décision** — Un VPS OVHcloud d'entrée de gamme dans un centre de données en France : au moins 2 vCPU, 4 Go de mémoire et 40 Go de disque (l'offre courante en donne souvent plus pour 6 à 15 € par mois). Système Ubuntu Server 24.04 LTS. Docker Engine et le greffon Compose installés depuis le dépôt officiel de Docker. Fuseau du système réglé sur `Africa/Douala`, pour que l'heure de la sauvegarde planifiée corresponde à celle de l'application.

**Raison** — Choix de la direction du 5 décembre 2026 : assistance en français, facture en euros. La taille dépasse le minimum du guide (2 vCPU, 4 Go). L'essai porte sur une dizaine de testeurs, une base de moins d'un gigaoctet et quelques gigaoctets de médias.

**Écarté** — Hetzner (moins cher, assistance en anglais), hébergement au Cameroun (offres à rechercher, mise en place plus longue). Une offre « gérée » avec PostgreSQL fourni n'apporte rien pour un essai et ne se reproduit pas à l'identique en production.

**Durcissement** — Connexion SSH par clé seulement, mot de passe SSH désactivé, connexion directe de `root` interdite. Pare-feu `ufw` : 22, 80 et 443 seulement. Mises à jour de sécurité automatiques (`unattended-upgrades`). Docker contourne `ufw` pour les ports qu'il publie : seul Caddy en publie, donc la règle tient. Aucun mot de passe n'est transmis à Claude ; tout se saisit sur le serveur.

## R2 — Identifiant commun : une porte d'essai dans SMARTE, avec un cookie signé

**Décision** — Une « porte d'essai » dans SMARTE (`src/porteessai.ts`), active seulement si `ERP_ESSAI_PORTE` est défini. Sans cookie valide, une page demande l'identifiant commun ; s'il est juste, le serveur dépose un cookie `HttpOnly`, `Secure`, `SameSite=Lax`, signé avec `cleSecrets` et valable 30 jours. Exemptés : la porte elle-même, `/sante`, les avis de paiement des prestataires (protégés par leur signature), le manifeste et l'icône de l'application installable, `robots.txt`. Essais limités à 10 par minute et par adresse. Changer l'identifiant invalide tous les cookies, car la signature inclut son empreinte. Contrat : [routes.md](contracts/routes.md).

**Raison** — Le choix du 5 décembre 2026 est un identifiant commun, sans rien à installer. Un cookie part avec chaque requête, en plus de l'en-tête `Authorization: Bearer` de l'application, et le service hors connexion le transmet aussi. La porte se teste avec Vitest comme le reste du serveur, profite du limiteur de débit existant et reste éteinte en production.

**Écarté** :
- **Authentification HTTP de base dans Caddy** : le navigateur n'ajoute pas l'identifiant de base à une requête qui porte déjà `Authorization: Bearer`, donc chaque appel de l'application serait refusé. Le manifeste de l'application installable est en outre chargé sans identifiants par défaut.
- **Cookie vérifié par Caddy, déposé par une page statique** : cookie lisible par JavaScript, aucune limite d'essais, secret dans la configuration de Caddy.
- **VPN et liste d'adresses** : écartés par la décision de la direction.

**À vérifier sur le serveur** — Sur iPhone, une application installée sur l'écran d'accueil garde ses propres cookies : le testeur saisit l'identifiant une fois de plus dans l'application installée.

## R3 — Certificat HTTPS automatique par Caddy

**Décision** — Caddy obtient et renouvelle seul le certificat Let's Encrypt du sous-domaine. Les ports 80 et 443 restent ouverts à tous, puisque la porte d'essai est dans SMARTE. L'adresse e-mail du compte ACME (`ACME_EMAIL`, option globale `email` du `Caddyfile`) reçoit les avertissements d'expiration. La surveillance externe (R6) contrôle aussi la date d'expiration.

**Raison** — Rien à renouveler à la main. Avec une porte dans Caddy ou un VPN, il aurait fallu un défi DNS.

**Écarté** — Certificat acheté (renouvellement manuel), défi DNS (identifiants de la zone sur le serveur, inutile ici).

## R4 — Sauvegardes chiffrées par clé publique, copiées dans une autre région

**Décision** — Chaque nuit à 2 h 30 (heure de Douala), `scripts/sauvegarde.sh` :
1. vérifie l'espace disque (échec au-delà de 85 % d'occupation) ;
2. écrit les comptes de contrôle (R5) ;
3. fait le `pg_dump` et l'archive des médias, chiffrés au fil de l'eau par `age` avec la **clé publique** (`SAUVEGARDE_CLE_PUBLIQUE`), sans fichier en clair sur le disque ;
4. copie les fichiers chiffrés par `rclone` vers le stockage objet OVHcloud (compatible S3) d'**une autre région** que le serveur ;
5. supprime les copies de plus de 14 jours sur le serveur et de plus de 30 jours hors du serveur ;
6. signale le succès ou l'échec à la surveillance (R6).

La clé privée est créée sur l'ordinateur du responsable technique (`age-keygen`) et gardée en deux lieux hors du serveur (gestionnaire de mots de passe et support hors ligne). Le serveur ne détient que la clé publique : il peut chiffrer, jamais relire.

**Raison** — Répond à FR-008 et à la limite connue « sauvegardes non chiffrées ». Un serveur compromis ne permet pas de lire les anciennes sauvegardes. `age` et `rclone` sont des paquets d'Ubuntu 24.04, sans service à faire tourner.

**Écarté** :
- **restic** : chiffrement par mot de passe gardé sur le serveur, donc lisible par qui le compromet ;
- **gpg** : plus lourd à manier pour le même résultat ;
- **instantanés du VPS par OVHcloud** : image entière, pas forcément cohérente pour la base, chez le même fournisseur. Ils restent un complément facultatif.

## R5 — Restauration prouvée par des comptes de contrôle

**Décision** — `scripts/comptescontrole.sql` compte les lignes de tables métier qui ne changent pas la nuit : `tiers`, `produits`, `photos_produits`, `mouvements_stock`, `documents_vente`, `reglements`, `ventes_comptoir`, `lignes_vente`, `sessions_formation`, `inscriptions`, `commandes_web`, `paiements_en_ligne`, `mouvements_portefeuille`, `ecritures`, `utilisateurs`. La sauvegarde écrit ces comptes juste avant le `pg_dump`, dans un fichier chiffré joint. `scripts/restauration.sh` récupère une sauvegarde (sur place ou dans le stockage objet), la déchiffre avec la clé privée apportée pour l'occasion, la restaure dans une base `erp_restauration`, recompte et compare. Une instance d'essai se lance ensuite sur cette base, liée à `127.0.0.1` seulement et jointe par un tunnel SSH, pour vérifier la connexion.

**Raison** — Rend vérifiable le critère « mêmes enregistrements » (SC-003) sans comparer des écrans à la main. Les comptes sont pris à 2 h 30, quand personne ne travaille ; les tâches de nuit écrivent dans d'autres tables.

**Précision après relecture (6 décembre 2026)** — Les comptes se prennent avant **et** après le `pg_dump`. Égaux, ils valent pour l'instantané de `pg_dump` pris entre les deux, car les tables de contrôle ne font que grandir. Sinon, une saisie a eu lieu pendant la sauvegarde : elle recommence, trois fois au plus, puis échoue. Un instantané exporté partagé avec `pg_dump --snapshot` serait exact dans tous les cas, mais demande de garder une session `psql` ouverte pendant toute la copie ; il est écarté pour l'essai.

**Écarté** — Somme de contrôle du fichier : elle prouve la copie, pas la restauration. Comparaison complète table par table : trop lente et inutile pour cet essai.

## R6 — Surveillance externe gratuite, alertes par e-mail

**Décision** — Deux services externes à formule gratuite, qui ne reçoivent aucune donnée de SMARTE :
- un service de « battement » (par exemple Healthchecks.io) : la sauvegarde l'appelle à la fin, avec succès ou échec ; sans appel avant 4 h, il envoie un e-mail ;
- un service de disponibilité (par exemple UptimeRobot) : il interroge `https://<domaine>/sante` toutes les 5 minutes, alerte en cas de panne et surveille l'expiration du certificat.

Le disque presque plein est signalé par la sauvegarde (R4, étape 1).

**Raison** — Couvre FR-010 sans serveur de messagerie ni logiciel de surveillance à installer. `/sante` reste joignable sans la porte d'essai.

**À vérifier à l'inscription** — Le contenu des formules gratuites (fréquence, alerte de certificat) change avec le temps.

**Écarté** — Envoi d'e-mails depuis le serveur (`msmtp` et compte SMTP à gérer, et une panne du serveur empêche justement l'alerte), Uptime Kuma installé sur le même serveur (tombe avec lui).

## R7 — Tâches planifiées : une seule instance, heure de Douala

**Décision** — Pas de changement de code. La procédure garantit une seule instance de `application` (pas de `--scale`, et le service `run` des scripts ne lance pas `webhooksAuto`). La recette vérifie sur le serveur l'expiration en moins de 2 minutes, l'absence d'envoi entre 21 h et 7 h, les calculs de nuit et la reprise après redémarrage.

**Raison** — Le code règle déjà les heures sur `Africa/Douala` et l'image fixe `TZ`. La boucle horaire démarre une heure après le lancement : après un redémarrage, un calcul de nuit peut prendre jusqu'à une heure de retard, ce qui reste acceptable.

**Écarté** — Déplacer les tâches dans un `cron` du système : nouveau code et double source de vérité, sans gain pour l'essai.

## R8 — Simulation du paiement factice par le même circuit d'avis signé

**Décision** — Nouvelle route `POST /paiements-en-ligne/:id/essai` (`src/paiementenligne.ts`), avec le corps `{ "verdict": "reussi" | "echoue" }`. Elle n'existe que si le prestataire factice est actif (sinon `404 introuvable`, comme `GET /messages/code-essai`). Elle exige `entites.gerer` sur la branche de la commande ou de la campagne, et un paiement `lance` du prestataire `factice`. Elle lit le paiement, termine sa transaction, signe l'avis avec le secret factice (`signerAvisFactice`), puis appelle **la route d'avis réelle** par `app.inject`. Le chemin de la vérification de signature, de la facture, du stock et du colis est donc exactement celui du futur prestataire. L'acte est inscrit au journal. L'écran « Paiements en ligne » (`public/canalenligne.js`) affiche « Confirmer (essai) » et « Refuser (essai) » sur ces lignes. Contrat : [routes.md](contracts/routes.md).

**Raison** — Sans cet outil, aucun parcours payé en ligne ne se termine sur le serveur (FR-011). Passer par la route d'avis plutôt que par la fonction interne éprouve aussi la lecture du corps brut et la signature.

**Écarté** — Script en ligne de commande sur le serveur (les testeurs n'y ont pas accès), page publique de « faux opérateur » (surface d'attaque inutile), modification directe de la base (contourne le circuit à éprouver).

## R9 — Mention d'essai et garde-fou des prestataires factices

**Décision** :
- `ERP_ENVIRONNEMENT=essai` marque le serveur d'essai. `GET /environnement` renvoie `{ "essai": true }`.
- `public/app.js` affiche alors un bandeau fixe « Essai, données fictives » sur tous les écrans de l'application. La vitrine reçoit le même bandeau quand la demande n° 22 est fusionnée. Les autres pages publiques ne s'atteignent qu'après la porte d'essai, qui l'annonce aussi.
- `src/index.ts` refuse de démarrer si `ERP_PAIEMENT_FACTICE_SECRET` ou `ERP_MESSAGES_FACTICE` est défini sans `ERP_ENVIRONNEMENT=essai`, et `scripts/donneesessai.ts` refuse de tourner hors essai.
- En essai, chaque réponse porte `X-Robots-Tag: noindex, nofollow`.

**Raison** — FR-005 et cas limite « vraie donnée saisie par erreur ». Le garde-fou empêche qu'un prestataire factice reste actif en production, ce que CLAUDE.md interdit avec de vraies données.

**Écarté** — Injecter le bandeau dans chaque page HTML par le serveur : les fichiers statiques sont des flux, et l'injection serait fragile.

## R10 — Données fictives : reprendre celles de la copie de démonstration

**Décision** — Extraire de `scripts/apercu.ts` la partie qui crée les données métier (programme et sessions GTA, cours, identité, portefeuilles, zone, boutique ouverte, articles, stock, commande en ligne, campagne de précommande, achat approuvé, facture réglée, ticket) dans `scripts/donneesfictives.ts`. L'aperçu local l'appelle comme aujourd'hui. Le nouveau `scripts/donneesessai.ts` l'appelle sur le serveur, une seule fois, avec la session du super administrateur créé au provisionnement. Il ne crée **aucun compte** : le super administrateur crée les comptes des testeurs depuis l'écran des accès, et chacun saisit son mot de passe sur le serveur.

**Raison** — Ces données ont servi à la recette automatique (73 cas réussis sur 76) : les parcours sont connus. Aucun mot de passe de démonstration n'arrive sur le serveur.

**Écarté** — Restaurer la base de la copie de démonstration (mot de passe de démonstration connu, organisation « demo » au lieu de SGC), tout saisir à la main (long, et non reproductible).

## R11 — Construire l'image et valider la configuration dans le contrôle GitHub

**Décision** — Ajouter à `.github/workflows/verification.yml` un travail qui construit l'image (`docker build`), valide `docker-compose.production.yml` avec des valeurs fictives (`docker compose config --quiet`), valide le `Caddyfile` (`caddy validate` dans l'image `caddy:2`) et vérifie les scripts shell (`sh -n`, `shellcheck`).

**Raison** — L'image n'a jamais été construite. Une erreur de construction se verrait sinon seulement sur le serveur. L'idée vient de la demande n° 20, devenue sans objet.

## R12 — Mise à jour et retour arrière

**Décision** — Seul `application` porte `build:` et l'étiquette `smarte/application:courante` ; `migration` et `provisionnement` réutilisent cette image. Avant une mise à jour : sauvegarde manuelle, puis `docker tag smarte/application:courante smarte/application:precedente`. Retour arrière : remettre l'étiquette précédente, restaurer la sauvegarde d'avant la mise à jour (les migrations ne se défont pas), relancer `application`. Pendant le redémarrage, Caddy sert `public/maintenance.html` (`handle_errors` sur 502 et 503).

**Raison** — FR-013 et SC-007. Une seule construction par mise à jour, au lieu de trois aujourd'hui (une par service). Une migration qui échoue se rattrape par la sauvegarde, puisqu'on ne modifie jamais une migration appliquée.

**Écarté** — Registre d'images et déploiement par étiquette Git : utile en production, pas pour un essai sur un seul serveur.

## R13 — Réglages manquants transmis à l'application

**Décision** — `docker-compose.production.yml` transmet aussi `ERP_CANAL_CODES_PAR_MINUTE`, `ERP_CANAL_CONNEXIONS_PAR_MINUTE`, `ERP_CANAL_CARE_PAR_MINUTE`, `ERP_VIDEO_MAX_MO`, `ERP_ENVIRONNEMENT` et `ERP_ESSAI_PORTE`. Le service `web` reçoit `ACME_EMAIL`. `.env.production.exemple` les décrit. Contrat : [configuration.md](contracts/configuration.md).

**Raison** — FR-014 : le guide parle de ces réglages, mais le serveur ne pourrait pas les changer.

## R14 — IA réelle pour la recette Care

**Décision** — SGC ouvre un compte d'API avec un plafond de dépense. Le responsable technique renseigne `ERP_IA_CLE` et `ERP_IA_MODELE` dans le `.env` du serveur seulement et choisit un modèle Claude actuel, assez rapide pour le délai de 9 secondes de l'assistant. Le coût de la recette se relève dans la console du fournisseur avant et après les 120 conversations.

**Raison** — US5. La clé ne doit jamais entrer dans le dépôt (CLAUDE.md, guide).

## R15 — Hébergement en France et données personnelles

**Décision** — Pour l'essai, avec des données fictives, l'hébergement en France ne pose pas de question. Avant de vraies données, le juriste vérifie si la loi camerounaise sur les données personnelles encadre leur hébergement hors du pays. Ce point rejoint la liste « avant de vraies données ».
