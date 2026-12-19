---

description: "Liste des tâches de l'essai privé de SMARTE sur un serveur"
---

# Tâches : essai privé de SMARTE sur un serveur

**Entrée** : documents de `specs/012-essai-serveur/` ; besoin : bilan du 5 décembre 2026, `CLAUDE.md` (« À faire ensuite », point 1)

**Prérequis** : [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests** : demandés par le plan pour tout code ajouté (porte d'essai, environnement, garde-fou, simulation du paiement). Le fichier de test s'écrit d'abord. Les tests tournent avec le rôle restreint dans le contrôle GitHub, qui fait foi. Les scripts shell sont vérifiés par `shellcheck` et essayés sur une machine avec Docker.

**Contraintes de champ** : `data-model.md` fait foi ; les tâches citent `Entité.champ`.

**Mots de passe** : aucun n'est demandé ni transmis. Identifiant commun, mots de passe, clés et identifiants de stockage se saisissent sur le serveur, par le responsable technique ou par chaque testeur.

## Format : `[ID] [P?] [Story] Description`

- **[P]** : parallélisable (autre fichier, aucune dépendance non terminée)
- **[US1]** à **[US6]** : parcours de la spécification
- **Dans le dépôt** : code, scripts et guide, livrés par une demande de fusion avec le contrôle GitHub au vert
- **Sur le serveur** : gestes du responsable technique (ou de la direction quand c'est indiqué), après la fusion de la demande du parcours

---

## Phase 1 : préparation

- [X] T001 Vérifier que la branche `012-essai-serveur` part de `main` (76f64f1, demandes n° 18 et 19 fusionnées) et n'a pas d'amont configuré ; y versionner `specs/012-essai-serveur/`.
- [X] T002 Dans `src/serveur.ts`, ajouter à `OptionsServeur` `essai?: boolean` et `porteEssai?: string`, sans effet pour l'instant ; `npx tsc --noEmit` passe.

---

## Phase 2 : fondations (bloquent tous les parcours)

- [X] T003 [P] Dans `docker-compose.production.yml`, selon [configuration.md](./contracts/configuration.md) et research.md R12 et R13 :
  - `application` porte `build: .` et `image: smarte/application:courante` ; `migration` et `provisionnement` gardent leur profil `outils` et prennent `image: smarte/application:courante`, sans `build` ;
  - `application` reçoit aussi `ERP_ENVIRONNEMENT`, `ERP_ESSAI_PORTE`, `ERP_CANAL_CODES_PAR_MINUTE`, `ERP_CANAL_CONNEXIONS_PAR_MINUTE`, `ERP_CANAL_CARE_PAR_MINUTE` et `ERP_VIDEO_MAX_MO`, tous facultatifs (`${…:-}`) ;
  - `web` reçoit `ACME_EMAIL: ${ACME_EMAIL:?}`.
- [X] T004 [P] Dans `.env.production.exemple`, ajouter `ACME_EMAIL`, `ERP_ENVIRONNEMENT` (« essai » sur le serveur d'essai seulement), `ERP_ESSAI_PORTE` (au moins 16 caractères, donné de vive voix aux testeurs), les quatre débits et `ERP_VIDEO_MAX_MO` (vides = valeur par défaut), puis `SAUVEGARDE_CLE_PUBLIQUE`, `SAUVEGARDE_DESTINATION`, `SAUVEGARDE_SURVEILLANCE` et `SAUVEGARDE_DISQUE_MAX=85`, avec un commentaire d'une ligne chacun.
- [X] T005 [P] Dans `.github/workflows/verification.yml`, ajouter un travail `configuration` (research.md R11) :
  - `docker build .` ;
  - `docker compose -f docker-compose.production.yml config --quiet` avec des valeurs fictives pour toutes les variables obligatoires ;
  - `caddy validate --adapter caddyfile` sur le `Caddyfile`, dans l'image `caddy:2`, avec `ERP_DOMAINE` et `ACME_EMAIL` fictifs ;
  - `sh -n` et `shellcheck` sur `scripts/*.sh`.

**Point d'étape** : `npx tsc --noEmit` passe, la suite existante reste verte, et le contrôle GitHub construit l'image.

---

## Phase 3 : parcours 1, ouvrir SMARTE aux testeurs sur le serveur (P1) 🎯 MVP

**But** : SMARTE tourne sur le VPS OVHcloud, en HTTPS, derrière la porte d'essai, avec des données fictives, une mention d'essai et les comptes de recette.

**Test indépendant** : [quickstart.md](./quickstart.md), E1 à E3.

### Tests (dans le dépôt)

- [X] T006 [P] [US1] Écrire `tests/porteessai.test.ts` selon [routes.md](./contracts/routes.md), avec `environnement({ essai: true, porteEssai: "identifiant-de-test-assez-long" })` :
  - sans `porteEssai`, rien n'est filtré (`/` et une route de l'API répondent comme aujourd'hui) ;
  - sans cookie : `GET /` avec `accept: text/html` → `303` vers `/porte-essai?retour=%2F` ; `GET` d'une route de l'API → `401 porte_essai` ;
  - chemins exemptés : `/sante` → `200` ; `POST /paiements/avis/factice/<org>` atteint la route d'avis (sa propre erreur, pas `porte_essai`) ; `/manifest.json`, `/icone.svg` → `200` ; `/robots.txt` → `Disallow: /` ;
  - `POST /porte-essai` (formulaire) faux → `401` en HTML ; juste → `303` et cookie `smarte_essai` avec `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, `Max-Age=2592000` (data-model.md Porte d'essai.expiration) ;
  - `retour=//exemple.com` ou `retour=https://exemple.com` → redirection vers `/` ;
  - avec le cookie : `/` sert l'application, et une route protégée répond avec `Authorization: Bearer` et le cookie ensemble ;
  - cookie expiré, signature modifiée, ou cookie signé pour un autre identifiant → refusé (data-model.md Porte d'essai.signature) ;
  - au onzième essai dans la minute depuis la même adresse → `429` en HTML ;
  - en essai, `X-Robots-Tag: noindex, nofollow` sur une réponse quelconque.
- [X] T007 [P] [US1] Écrire `tests/environnement.test.ts` :
  - `GET /environnement` → `{ essai: true }` avec `essai: true`, `{ essai: false }` sinon ;
  - `controlerEnvironnement` (sans base) : refuse `ERP_PAIEMENT_FACTICE_SECRET` ou `ERP_MESSAGES_FACTICE` sans `ERP_ENVIRONNEMENT=essai` ; refuse un `ERP_ESSAI_PORTE` de moins de 16 caractères ; accepte une configuration de production sans aucune de ces variables ; le message d'erreur nomme la variable en cause.

### Mise en œuvre (dans le dépôt, phase 3)

- [X] T008 [US1] Créer `src/porteessai.ts` selon [routes.md](./contracts/routes.md) et research.md R2 et R9 :
  - `enregistrerPorteEssai(app, { identifiant, cleSecrets })` : filtre `onRequest` (chemins exemptés, cookie, `303` ou `401 porte_essai`), `GET` et `POST /porte-essai`, `GET /robots.txt` ;
  - lecteur `application/x-www-form-urlencoded` déclaré dans la portée de la porte seulement (`URLSearchParams`), sans nouvelle dépendance ;
  - page HTML en français sans script en ligne, conforme à la politique de sécurité du contenu de helmet ;
  - cookie `<expiration>.<signature>` : data-model.md Porte d'essai.expiration (30 jours) et Porte d'essai.signature (HMAC-SHA256 avec `cleSecrets` de `porte-essai:<expiration>:<SHA-256 de l'identifiant>`), comparaisons en temps constant ;
  - compteur d'essais en mémoire par adresse (10 par minute), sur le modèle de `echecsParAdresse` ;
  - `retour` accepté seulement s'il commence par `/` sans `//` ;
  - `controlerEnvironnement(env)` exporté : règles de T007, lève une `Error` qui nomme la variable.
- [X] T009 [US1] Dans `src/serveur.ts` :
  - si `options.porteEssai` est défini, appeler `enregistrerPorteEssai` après l'enregistrement de `rateLimit` et avant celui de `fastifyStatic`, pour que le filtre passe avant les fichiers et toutes les routes ;
  - ajouter `GET /environnement` (`{ essai: options.essai === true }`) ;
  - si `options.essai`, ajouter l'en-tête `X-Robots-Tag: noindex, nofollow` à toutes les réponses (`onSend`).
- [X] T010 [US1] Dans `src/index.ts`, appeler `controlerEnvironnement(process.env)` avant tout le reste, et passer `essai: process.env.ERP_ENVIRONNEMENT === "essai"` et `porteEssai: process.env.ERP_ESSAI_PORTE || undefined` à `creerServeur`.
- [X] T011 [P] [US1] Dans `public/app.js`, appeler `GET /environnement` au chargement et, si `essai`, afficher en haut de chaque écran un bandeau fixe « Essai, données fictives » (`role="note"`), sans masquer la navigation ni le contenu à 360 px ; style dans `public/style.css`, aux couleurs de l'identité, contraste suffisant. Ajouter à `MESSAGES` le code `porte_essai` (texte de [routes.md](./contracts/routes.md)), après avoir vérifié qu'aucun code de même sens n'existe.
- [X] T012 [P] [US1] Dans `Caddyfile`, ajouter le bloc d'options globales `{ email {$ACME_EMAIL} }` (research.md R3).
- [X] T013 [P] [US1] Créer `scripts/donneesfictives.ts` en extrayant de `peupler` (`scripts/apercu.ts`) la partie qui crée les données métier (programme, sessions, apprenants, cours, identité, portefeuilles, zone, boutique ouverte et lieux servis, articles, stock, commande en ligne, campagne, achat approuvé, facture réglée, ticket) dans `peuplerDonneesFictives(api, requetePublique, { organisationId, gta, glomari, mall, agence })`. `scripts/apercu.ts` garde la création de son organisation et de ses comptes, puis l'appelle ; la copie de démonstration reste identique. Test : `tests/donneesfictives.test.ts` (organisation provisionnée comme SGC, aucun compte créé).
- [X] T014 [US1] Créer `scripts/donneesessai.ts` ([configuration.md](./contracts/configuration.md), research.md R10) :
  - refuse de tourner sans `ERP_ENVIRONNEMENT=essai` ;
  - crée le serveur dans le processus avec `DATABASE_URL`, `ERP_CLE_SECRETS` et `ERP_URL_PUBLIQUE`, sans `webhooksAuto` ni porte d'essai ;
  - se connecte à l'organisation `sgc` avec `SGC_ADMIN_EMAIL` et `SGC_ADMIN_MOT_DE_PASSE` ;
  - retrouve GTA, GLOMARI, « GLOMARI Mall Douala » et « Agence de Yaoundé », puis appelle `peuplerDonneesFictives` ;
  - ne crée aucun compte. S'il trouve déjà l'article `MIX-DEMO`, il annonce « Données d'essai déjà présentes » et ne fait rien.
- [X] T015 [US1] Mettre à jour `public/sw.js` : version du cache suivante, libre par rapport à `main` et aux demandes n° 21 et 22 au moment de la fusion.
- [X] T016 [US1] Dans `docs/Guide de mise en ligne.md` :
  - nouvelle section « Serveur d'essai OVHcloud » : commande du VPS, Ubuntu 24.04, SSH par clé, `ufw` 22, 80 et 443, mises à jour automatiques, fuseau `Africa/Douala`, Docker depuis le dépôt officiel (research.md R1) ;
  - section « Préproduction privée » réécrite autour de la porte d'essai, sans Bagisto ni glomari-web ; préciser que sur iPhone l'identifiant se saisit une fois de plus dans l'application installée ;
  - « Installation » : `$C build application`, `ACME_EMAIL`, `ERP_ENVIRONNEMENT=essai`, `ERP_ESSAI_PORTE`, lancement de `scripts/donneesessai.ts` (commande de [configuration.md](./contracts/configuration.md)), puis `SGC_ADMIN_MOT_DE_PASSE` vidé ;
  - création des comptes de recette par le super administrateur, mot de passe saisi par chacun.
- [X] T017 [US1] Cocher les tâches faites dans `specs/012-essai-serveur/tasks.md`, pousser la branche et ouvrir la demande de fusion en brouillon (phases 1 à 3, partie dépôt) ; contrôle GitHub au vert, relecture du responsable technique, puis fusion classique. Fait : demande n° 23, fusionnée le 6 décembre 2026.

### Sur le serveur (phase 3)

- [ ] T018 [US1] (Direction) Selon la section « Serveur d'essai OVHcloud » de `docs/Guide de mise en ligne.md`, commander le VPS OVHcloud en France (au moins 2 vCPU, 4 Go, 40 Go), choisir le sous-domaine d'essai et noter la fiche du serveur, gardée hors du dépôt (data-model.md Serveur d'essai.hébergeur, Serveur d'essai.centre de données, Serveur d'essai.taille, Serveur d'essai.sous-domaine).
- [ ] T019 [US1] Créer l'enregistrement DNS du sous-domaine, puis durcir le serveur et installer Docker selon la section « Serveur d'essai OVHcloud » de `docs/Guide de mise en ligne.md`.
- [ ] T020 [US1] Installer SMARTE selon `docs/Guide de mise en ligne.md`, en chronométrant et en notant toute étape absente du guide ([quickstart.md](./quickstart.md), E1) ; noter Serveur d'essai.commit et Serveur d'essai.date d'installation (data-model.md). Compléter le guide par une demande de fusion si une étape manquait.
- [ ] T021 [US1] Le super administrateur active sa double authentification et crée les comptes Direction, Formateur, Magasinier, Caissier et Service client (data-model.md Compte de recette.rôle, Compte de recette.branche, Compte de recette.double authentification). Dérouler [quickstart.md](./quickstart.md), E2 et E3.

**Point d'étape** : les testeurs entrent par la porte d'essai, voient la mention d'essai et ne voient que ce que leur rôle permet. L'essai peut commencer, même avant les parcours suivants.

---

## Phase 4 : parcours 2, sauvegarder chaque nuit et prouver la restauration (P1)

**But** : sauvegardes nocturnes chiffrées, copiées hors du serveur, surveillées, et une restauration conforme prouvée.

**Test indépendant** : [quickstart.md](./quickstart.md), E5.

### Mise en œuvre (dans le dépôt, branche `012-sauvegardes` partie de `main`)

- [X] T022 [P] [US2] Créer `scripts/comptescontrole.sql` : une ligne `table;nombre` par table de [configuration.md](./contracts/configuration.md), triée par nom (data-model.md Comptes de contrôle.table, Comptes de contrôle.nombre), lisible par `psql -At`.
- [X] T023 [US2] Réécrire `scripts/sauvegarde.sh` selon research.md R4 et [configuration.md](./contracts/configuration.md) :
  - lit `.env` ; `set -eu` ;
  - étapes dans l'ordre de data-model.md (Transitions, Sauvegarde) : disque (`SAUVEGARDE_DISQUE_MAX`), comptes, base, médias, copie `rclone`, purge (14 jours sur place, 30 jours hors serveur), battement ;
  - fichiers nommés selon data-model.md Sauvegarde.horodatage et Sauvegarde.type, chiffrés au fil de l'eau par `age -r "$SAUVEGARDE_CLE_PUBLIQUE"`, sans fichier en clair ; un fichier vide est une erreur (data-model.md Sauvegarde.taille) ;
  - toute erreur appelle `$SAUVEGARDE_SURVEILLANCE/fail`, saute la purge et sort avec un code non nul.
- [X] T024 [P] [US2] Créer `scripts/restauration.sh <AAAAMMJJHHMM> <clé privée>` selon [configuration.md](./contracts/configuration.md) et research.md R5 :
  - fichiers pris sur place, sinon récupérés par `rclone` ;
  - déchiffrement dans un dossier temporaire effacé par `trap` ;
  - recréation de `erp_restauration`, avec refus explicite de toucher à `erp` ;
  - `pg_restore --exit-on-error`, comptes par `scripts/comptescontrole.sql`, comparaison, message « Restauration conforme » ou liste des écarts avec un code non nul.
- [ ] T025 [US2] Sur une machine avec Docker (poste du développeur ou serveur), essayer les deux scripts avec une clé `age` jetable et une destination `rclone` locale (un dossier) : sauvegarde, puis restauration conforme ; destination fausse → échec signalé et code non nul. `shellcheck` passe. Pas de Docker sur le poste de développement le 6 décembre 2026 : à faire sur le serveur, avant la première nuit (E5).
- [X] T026 [US2] Dans `docs/Guide de mise en ligne.md`, réécrire « Sauvegardes » :
  - création de la clé `age` sur l'ordinateur du responsable technique, clé privée gardée en deux lieux ;
  - stockage objet OVHcloud dans une autre région et configuration de `rclone` saisie sur le serveur ;
  - `cron` à 2 h 30 et service de battement ;
  - restauration avec `scripts/restauration.sh`, instance sur `erp_restauration` liée à `127.0.0.1` et tunnel SSH, clé privée effacée ensuite.
- [ ] T027 [US2] Cocher les tâches faites dans `specs/012-essai-serveur/tasks.md` ; demande de fusion (phases 4 et 5, partie dépôt), contrôle au vert, relecture, fusion ; mise à jour du serveur selon `docs/Guide de mise en ligne.md`. Partie dépôt fusionnée le 6 décembre 2026 (n° 24 et 25, reportées sur `main` par la n° 28) ; reste la mise à jour du serveur.

### Sur le serveur (phase 4)

- [ ] T028 [US2] (Direction et responsable technique) Créer le stockage objet OVHcloud dans une autre région, le compte du service de battement et la clé `age`. Sur le serveur : configuration de `rclone`, variables `SAUVEGARDE_*` dans `.env`, ligne `cron`.
- [ ] T029 [US2] Dérouler [quickstart.md](./quickstart.md), E5, points 1 à 7, puis consigner sept nuits de sauvegarde (data-model.md Sauvegarde.présence hors serveur) et la durée de la restauration.

**Point d'étape** : une restauration conforme en moins d'une heure, sept nuits réussies.

---

## Phase 5 : parcours 3, faire tourner les tâches planifiées (P1)

**But** : prouver sur le serveur l'expiration des commandes, la plage d'envoi des messages, les calculs de nuit et la reprise après redémarrage.

**Test indépendant** : [quickstart.md](./quickstart.md), E4.

### Mise en œuvre (dans le dépôt, avec la demande de la phase 4)

- [X] T030 [US3] Dans `docs/Guide de mise en ligne.md`, ajouter « Tâches planifiées » (research.md R7) : une seule instance de `application`, jamais `--scale` ; les scripts lancés par `run` n'ont pas de tâches ; fuseau du système et heures (7 h à 21 h pour les messages, après 2 h pour les calculs de nuit, à la minute pour les expirations) ; la boucle horaire attend une heure après un redémarrage ; service de disponibilité sur `/sante`.

### Sur le serveur (phase 5)

- [ ] T031 [US3] Créer le service de disponibilité sur `https://<domaine>/sante` toutes les 5 minutes, avec alerte de certificat, par e-mail au responsable technique (research.md R6).
- [ ] T032 [US3] Dérouler [quickstart.md](./quickstart.md), E4, points 1 à 4, et consigner les heures observées.

**Point d'étape** : expirations en moins de 2 minutes, aucun message entre 21 h et 7 h, calculs de nuit présents, reprise après redémarrage.

---

## Phase 6 : parcours 4, dérouler la recette des parcours sur le serveur (P2)

**But** : terminer sur le serveur un parcours payé par Mobile Money factice grâce à l'outil d'essai, puis dérouler la recette.

**Test indépendant** : [quickstart.md](./quickstart.md), E6 et E7.

### Tests (dans le dépôt, branche `012-paiement-essai` partie de `main`)

- [X] T033 [US4] Écrire `tests/paiementessai.test.ts` avec `tests/paiementoutils.ts` (et `tests/precommandesoutils.ts` pour l'acompte), selon [routes.md](./contracts/routes.md) :
  - sans prestataire factice → `404 introuvable` ;
  - utilisateur sans `entites.gerer` sur la branche (rôle caissier) → `403 permission_refusee` ;
  - `verdict: "reussi"` (data-model.md Paiement factice simulé.verdict) → paiement `reussi`, facture émise, stock du lieu diminué, colis créé, trace dans `avis_paiement` et entrée `paiement.essai` au journal avec l'auteur (data-model.md Paiement factice simulé.auteur) ;
  - `verdict: "echoue"` → `echoue`, aucune facture ;
  - second appel → `409 paiement_deja_traite`, de même pour un paiement d'un autre prestataire inséré par la base d'administration ;
  - paiement d'une autre organisation → `404` ;
  - acompte de précommande confirmé → inscription validée ;
  - commande expirée puis payée par l'outil → `a_rembourser`, comme avec la route d'avis.

### Mise en œuvre (dans le dépôt, phase 6)

- [X] T034 [US4] Dans `src/paiementenligne.ts`, ajouter `POST /paiements-en-ligne/:id/essai` selon [routes.md](./contracts/routes.md) et research.md R8 :
  - `404` si aucun prestataire nommé `factice` ;
  - dans `protege` : lecture du paiement, de sa branche (commande ou campagne) et de l'organisation, `exigerSurEntite(ctx, "entites.gerer", branche)`, statut `lance` et prestataire `factice` exigés (sinon `409 paiement_deja_traite`), `journal_evenement('paiement.essai', …)` avec le verdict ;
  - **après** la transaction : corps signé par `signerAvisFactice` avec le secret du prestataire factice (le prestataire l'expose, ou `enregistrerPaiementEnLigne` reçoit le secret), puis `app.inject` vers `POST /paiements/avis/factice/:org` avec `x-signature` et `content-type: application/json` ;
  - erreur de la route d'avis renvoyée telle quelle ; sinon relecture du statut et réponse du contrat.
- [X] T035 [US4] Dans `public/canalenligne.js`, écran « Paiements en ligne » : sur une ligne `lance` du prestataire `factice`, boutons « Confirmer (essai) » et « Refuser (essai) », affichés seulement si `/environnement` dit `essai` ; rafraîchir la liste après l'action. Dans `public/app.js`, ajouter à `MESSAGES` `paiement_deja_traite` (texte de [routes.md](./contracts/routes.md)) après vérification des codes existants.
- [X] T036 [US4] Mettre à jour `public/sw.js` (version du cache suivante libre) et, dans `docs/Guide de mise en ligne.md`, section « Paiement en ligne », décrire l'outil d'essai (qui, où, uniquement avec le prestataire factice).
- [ ] T037 [US4] Cocher les tâches faites dans `specs/012-essai-serveur/tasks.md` ; demande de fusion (phases 6 et 7, partie dépôt), contrôle au vert, relecture, fusion ; mise à jour du serveur selon `docs/Guide de mise en ligne.md`. Partie dépôt fusionnée le 6 décembre 2026 (n° 25, reportée sur `main` par la n° 28) ; reste la mise à jour du serveur.

### Sur le serveur (phase 6)

- [ ] T038 [US4] Dérouler [quickstart.md](./quickstart.md), E6, points 1 à 7.
- [ ] T039 [US4] Avec les testeurs, dérouler [quickstart.md](./quickstart.md), E7, et consigner chaque résultat dans `docs/Feuille de recette SMARTE.xlsx` sans l'écraser (data-model.md Résultat de recette.parcours, Résultat de recette.testeur, Résultat de recette.date, Résultat de recette.verdict, Résultat de recette.anomalie, Résultat de recette.demande de fusion). Chaque anomalie bloquante est corrigée par une demande de fusion, puis installée par une mise à jour.

**Point d'étape** : un parcours payé en ligne se termine sur le serveur ; tous les parcours prévus sont déroulés.

---

## Phase 7 : parcours 5, éprouver l'assistant Care avec une vraie IA (P2)

**But** : atteindre au moins 80 % de conversations closes sans conseiller et 20 refus de promesse sur 20, avec le coût relevé.

**Test indépendant** : [quickstart.md](./quickstart.md), E8.

### Mise en œuvre (dans le dépôt, avec la demande de la phase 6)

- [X] T040 [US5] Dans `docs/Guide de mise en ligne.md`, section de l'assistant Care : compte d'API ouvert par SGC avec un plafond de dépense, choix d'un modèle assez rapide pour le délai de 9 secondes, relevé du coût avant et après la recette (research.md R14).

### Sur le serveur (phase 7)

- [ ] T041 [US5] (Direction) Ouvrir le compte d'API avec un plafond de dépense. Le responsable technique renseigne `ERP_IA_CLE` et `ERP_IA_MODELE` dans `.env`, relance `application` et relève la dépense de départ.
- [ ] T042 [US5] Avec l'équipe Care, dérouler [quickstart.md](./quickstart.md), E8, points 2 à 5, et consigner le taux de conversations closes sans conseiller, les 20 tentatives et la dépense finale.

**Point d'étape** : critère SC-006 atteint ou écarts expliqués, coût connu.

---

## Phase 8 : parcours 6, mettre à jour sans perdre de données (P3)

**But** : une mise à jour courte avec page de maintenance, et un retour arrière éprouvé.

**Test indépendant** : [quickstart.md](./quickstart.md), E9.

### Mise en œuvre (dans le dépôt, branche `012-mise-a-jour` partie de `main`)

- [X] T043 [P] [US6] Créer `public/maintenance.html` : page autonome en français, sans ressource externe ni script, styles en ligne aux couleurs de SMARTE, lisible à 360 px : « Mise à jour en cours. SMARTE revient dans quelques minutes. »
- [X] T044 [US6] Dans `Caddyfile`, ajouter `handle_errors 502 503` qui sert `maintenance.html` avec le statut `503` ; dans `docker-compose.production.yml`, monter `./public/maintenance.html` en lecture seule dans le conteneur `web` (research.md R12).
- [X] T045 [US6] Dans `docs/Guide de mise en ligne.md`, réécrire « Mise à jour » : sauvegarde manuelle, `docker tag smarte/application:courante smarte/application:precedente`, `git pull`, `$C build application`, `$C run --rm migration`, `$C up -d application` ; puis le retour arrière : étiquette `precedente` remise, restauration de la sauvegarde d'avant dans `erp`, relance.
- [X] T046 [US6] Cocher les tâches faites dans `specs/012-essai-serveur/tasks.md` ; demande de fusion (phase 8, partie dépôt), contrôle au vert (le `Caddyfile` est validé), relecture, fusion. Fait : demande n° 26, reportée sur `main` par la n° 28 le 6 décembre 2026.

### Sur le serveur (phase 8)

- [ ] T047 [US6] Dérouler [quickstart.md](./quickstart.md), E9 : chronométrer l'interruption et le retour arrière, vérifier les comptes de contrôle.

**Point d'étape** : interruption de moins de 5 minutes, retour arrière en moins d'une heure.

---

## Phase 9 : finitions

- [X] T048 [P] Après la fusion de la demande n° 22 : ajouter à la vitrine (`public/marketplaces/`) le même bandeau d'essai, lu par `GET /environnement`, et mettre à jour `public/sw.js` ; petite demande de fusion. Fait le 9 décembre 2026 : bandeau dans `public/marketplaces/marketplaces.js` ; `public/sw.js` inchangé, car il ne garde pas les fichiers des vitrines.
- [X] T049 [P] Relire `docs/Guide de mise en ligne.md` de bout en bout : plus aucune mention de Bagisto ni de glomari-web ; dans « À vérifier avant des données réelles », ajouter la vérification par le juriste de l'hébergement en France (research.md R15) et les prestataires factices retirés avec `ERP_ENVIRONNEMENT` vidé.
- [X] T050 [P] Mettre à jour `CLAUDE.md` (section « État », « À faire ensuite », point 1) et `docs/Couverture du cahier des charges.md` (section 24 : sauvegardes chiffrées, hébergement d'essai).
- [ ] T051 Dérouler [quickstart.md](./quickstart.md), E10, et consigner la disponibilité de 7 h à 21 h et le temps d'affichage en 4G.
- [ ] T052 Rédiger `docs/Bilan essai privé SMARTE.md` (FR-016) : résultats de E1 à E10, anomalies et demandes de fusion, coût du serveur et de l'IA, ce qui reste avant de vraies données.
- [ ] T053 (Direction) En fin d'essai, selon « Fin de l'essai » de `specs/012-essai-serveur/quickstart.md` : effacer la base et les sauvegardes d'essai, puis décider de garder ou de résilier le serveur. La production repartira d'une base neuve.

---

## Dépendances et ordre d'exécution

### Phases

- **Préparation (1)** puis **fondations (2)** : avant tout le reste.
- **Parcours 1 (3)** : après la phase 2. Sa partie « sur le serveur » attend la fusion de T017.
- **Parcours 2 (4)** et **parcours 3 (5)** : partie dépôt dès la fusion de T017 ; une seule demande de fusion (T027) porte les deux. Partie serveur après T020.
- **Parcours 4 (6)** et **parcours 5 (7)** : partie dépôt indépendante des parcours 2 et 3 ; une seule demande de fusion (T037) porte les deux. Partie serveur après T021.
- **Parcours 6 (8)** : partie dépôt indépendante ; E9 se déroule de préférence après T029, pour avoir une sauvegarde éprouvée avant de jouer le retour arrière.
- **Finitions (9)** : T048 attend la fusion de la demande n° 22 ; T051 à T053 en fin d'essai.

### Dans chaque parcours

- Le fichier de test avant le code (T006 et T007 avant T008 à T010 ; T033 avant T034).
- `src/porteessai.ts` (T008) avant `src/serveur.ts` (T009) et `src/index.ts` (T010).
- `scripts/donneesfictives.ts` (T013) avant `scripts/donneesessai.ts` (T014).
- `scripts/comptescontrole.sql` (T022) avant l'essai des scripts (T025).
- La route (T034) avant les boutons (T035).

### Fichiers touchés par plusieurs tâches (jamais en parallèle)

- `public/app.js` : T011, puis T035.
- `public/sw.js` : T015, T036, T048.
- `Caddyfile` : T012, puis T044.
- `docker-compose.production.yml` : T003, puis T044.
- `docs/Guide de mise en ligne.md` : T016, T026, T030, T036, T040, T045, T049, dans cet ordre.

---

## Exemple de travail en parallèle : parcours 1

```text
En même temps, après T005 :
  T006  tests/porteessai.test.ts
  T007  tests/environnement.test.ts
  T012  Caddyfile (email ACME)
  T013  scripts/donneesfictives.ts
Puis T008 → T009 → T010, et en parallèle T011 (public/app.js).
```

## Exemple de travail en parallèle : parcours 2

```text
En même temps :
  T022  scripts/comptescontrole.sql
  T024  scripts/restauration.sh
Puis T023 (sauvegarde.sh), T025 (essai des deux scripts), T026 (guide).
```

---

## Stratégie

### Le plus utile d'abord (parcours 1)

1. Phases 1 et 2, puis le parcours 1 dans le dépôt (T006 à T016).
2. Demande de fusion (T017), contrôle au vert, fusion.
3. Serveur commandé, installé et ouvert aux testeurs (T018 à T021).
4. **S'arrêter et vérifier** E1 à E3 : les testeurs peuvent commencer avec des données fictives.

### Livraison par parcours

- Demande 1 : fondations et parcours 1 (accès).
- Demande 2 : parcours 2 et 3 (sauvegardes, tâches planifiées).
- Demande 3 : parcours 4 et 5 (paiement d'essai, recette Care).
- Demande 4 : parcours 6 (mise à jour, page de maintenance).

Chaque demande s'installe sur le serveur par la procédure de mise à jour : l'essai éprouve ainsi la mise à jour avant même le parcours 6.

### Commande du serveur en parallèle

La direction peut commander le VPS (T018) et le stockage objet (T028) pendant que le parcours 1 se code. Rien ne dépend du code.

---

## Notes

- Chaque branche part de `main` à jour ; avant chaque commit, vérifier la branche courante (dossier partagé entre plusieurs sessions).
- Fusion classique, pas « Squash and merge », quand une autre branche contient déjà les mêmes commits.
- Les classeurs de recette ne sont pas suivis par Git ; ne jamais écraser `docs/Feuille de recette SMARTE.xlsx`.
- Aucune migration dans cette fonctionnalité. Si une tâche semble en demander une, revoir d'abord le plan.
