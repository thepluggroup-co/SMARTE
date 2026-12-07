---

description: "Liste des tâches de la boutique en ligne GLOMARI Marketplace dans glomari-web (W1 à W5)"
---

# Tâches : boutique en ligne GLOMARI Marketplace dans glomari-web (W1 à W5)

**Entrée** : documents de `specs/009-glomari-marketplace-web/` ; besoin : `docs/Fiche technique globale GLOMARI.md`, sections 1.3, 2, 5, 6, 7 et 10

**Prérequis** : [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests** : demandés (FR-021 : Vitest et Playwright sur un SMARTE de test, test des secrets). Dans chaque parcours, les fichiers de test s'écrivent d'abord et doivent échouer avant le code.

**Chemins** : `glomari-web/…` désigne le nouveau dépôt, créé à côté de SMARTE (`C:\Users\anaky\SMARTE CLONE 01\glomari-web`) ; `SMARTE/…` désigne ce dépôt. Aucun fichier, composant, style ni texte de `bagisto/nextjs-commerce` n'est copié (clarification du 29 novembre 2026). Noms de fichiers créés sans tiret ni tiret bas, sauf ceux imposés par les outils (research.md, D19).

**Contraintes de champ** : `data-model.md` fait foi ; les tâches citent `Entité.champ`.

**SMARTE de test** : `SMARTE_APERCU_GLOMARI=1 npm run apercu` dans SMARTE (port 3101, données de démonstration, paiement factice). La boutique Bagisto locale peut continuer de tourner : rien ici ne l'arrête ni ne la modifie.

## Format : `[ID] [P?] [Story] Description`

- **[P]** : parallélisable (autre fichier, aucune dépendance non terminée)
- **[US1]** à **[US5]** : parcours de la spécification

---

## Phase 1 : préparation (W1)

**But** : créer le dépôt et ses outils.

- [X] T001 Créer le dossier `glomari-web/` à côté de SMARTE, `git init`, branche `w1-fondations`. Y copier `SMARTE/docs/Fiche technique globale GLOMARI.md` vers `glomari-web/docs/` et `SMARTE/specs/009-glomari-marketplace-web/` vers `glomari-web/specs/009-glomari-marketplace-web/`. Le dépôt GitHub `thepluggroup-co/glomari-web` ne se crée qu'avec l'accord d'Achille.
- [X] T002 Créer `glomari-web/package.json` : `"private": true`, `"type": "module"`, `engines.node` `>=22`. Dépendances épinglées à la version exacte du jour d'installation : `next` 16.4, `react` et `react-dom` 19, `next-intl` 4, `zod` 4, `server-only`. Outils : `typescript` 5.9, `tailwindcss` 4 et `@tailwindcss/postcss`, `eslint` et `eslint-config-next`, `vitest`, `@playwright/test`, `@axe-core/playwright`, `pg` et `@types/pg` (tests seulement), `tsx`. Scripts : `dev`, `build`, `start`, `lint`, `test` (`vitest run`), `parcours` (`playwright test`), `verifier:secrets`, `configurer:local`, `essai:avis`, `essai:webhook`. Lancer `npm install` pour produire `package-lock.json`.
- [X] T003 [P] Créer `glomari-web/tsconfig.json` (strict, `noUncheckedIndexedAccess`, alias `@/*`) ; laisser Next.js produire `glomari-web/next-env.d.ts`.
- [X] T004 [P] Créer `glomari-web/eslint.config.mjs` (règles de Next.js) avec une règle `no-restricted-syntax` : `process.env.SMARTE_CLE_API` et `process.env.SMARTE_SECRET_WEBHOOK` ne se lisent que dans `glomari-web/lib/config.ts`.
- [X] T005 [P] Créer `glomari-web/postcss.config.mjs` et `glomari-web/app/globals.css` : `@import "tailwindcss"`, jetons `@theme` `indigo` `#2B0185`, `violet` `#6F2F9F`, `orange` `#F4A327`, `lavande` `#F6F2FB`, police système lisible ; classe de bouton d'action orange à texte indigo (contracts/ecrans.md, « Charte et accessibilité »).
- [X] T006 [P] Créer `glomari-web/vitest.config.ts` (environnement Node, alias `@`, dossier `tests/unitaires`) et `glomari-web/playwright.config.ts` (dossier `tests/parcours`, Chromium avec l'écran d'un Pixel 7, `baseURL` `http://127.0.0.1:3103`, `webServer` qui lance `npm run build && npm run start` avec `GLOMARI_RELAIS_SMARTE=1`, `globalSetup` `tests/parcours/configuration.ts`).
- [X] T007 [P] Créer `glomari-web/.env.example` avec toutes les variables de contracts/routesweb.md (« Variables d'environnement »), sans aucune valeur secrète, et `glomari-web/.gitignore` (`.env*.local`, `.next`, `node_modules`, `test-results`, `playwright-report`).
- [X] T008 [P] Créer `glomari-web/Dockerfile` (Node.js 22, construction `output: "standalone"`, utilisateur non root, port 3000, contrôle de santé sur `/api/sante`, `ARG GLOMARI_URL_SITE` lu à la construction pour T021, aucun secret dans l'image) et `glomari-web/.dockerignore`.
- [X] T009 [P] Écrire `glomari-web/README.md` en français simple : but, lancement sur le poste (quickstart.md, sections 1 et 2), variables, vérifications, règles (aucun secret dans le navigateur, aucun prix ni stock gardé, SMARTE seul moteur, noms de fichiers).

---

## Phase 2 : fondations (bloquent tous les parcours)

**But** : configuration, accès typé à SMARTE, langues, cadre commun, outils de test.

**⚠️** Aucun parcours ne commence avant la fin de cette phase.

- [X] T010 [P] Écrire `glomari-web/tests/unitaires/config.test.ts` : une variable manquante donne un message qui la nomme sans afficher de valeur ; aucun fichier de `app/`, `components/` ni `lib/` ne lit de variable `NEXT_PUBLIC_` ; `lib/config.ts` et `lib/smarte/serveur.ts` commencent par `import "server-only"`.
- [X] T011 Écrire `glomari-web/lib/config.ts` (`import "server-only"`) : lecture et contrôle des variables serveur de contracts/routesweb.md, au premier usage. Aucune configuration publique : les composants serveur passent l'organisation aux composants navigateur par leurs propriétés (research.md, D4).
- [X] T012 [P] Créer les réponses de référence `glomari-web/tests/unitaires/donnees/` (catalogue, disponibilité, zones, campagnes, devis, commande, suivi, erreurs), tirées des formes de contracts/smarte.md, et écrire `glomari-web/tests/unitaires/types.test.ts` : réponses de référence acceptées ; prix décimal ou négatif, `promotion.type` inconnu, référence ou jeton mal formés refusés ; une clé en trop (par exemple `cout`) est retirée et jamais transmise.
- [X] T013 Écrire `glomari-web/lib/smarte/types.ts` : schémas zod des réponses de SMARTE et conversion des noms en camelCase. Article : data-model.md `Article.id`, `Article.code`, `Article.nom`, `Article.parentId`, `Article.attributs`, `Article.categorie`, `Article.marque`, `Article.photos`, `Article.prixTtc`, `Article.promotion`, `Article.avis`, `Article.vente`. Catégorie : `Catégorie.parentId`. Lieu, `Zone.frais`, point relais. `Disponibilité.lieux`. Devis : `Devis.fraisLivraison`, `Devis.totalTtc`, `Devis.lignes`. Commande : `Commande.reference`, `Commande.statut`, `Commande.moyenPaiement`, `Commande.expireLe`, `Commande.totalTtc`, `Commande.fraisLivraison`, `Commande.montantAPayer`, `Commande.lignes`, `Commande.colis`, `Commande.jeton`. Erreur : `{ erreur, details }`.
- [X] T014 [P] Écrire `glomari-web/lib/smarte/erreurs.ts` : classe `ErreurSmarte(statut, code, details)`, table code → clé de message pour chaque code de contracts/smarte.md (« Codes d'erreur traduits »), plus `origine_refusee`, `smarte_indisponible`, `reponse_invalide`, `signature_invalide`, `evenement_invalide` ; code inconnu → message générique et journal du serveur.
- [X] T015 [P] Écrire `glomari-web/tests/unitaires/serveur.test.ts` (fetch simulé) : adresse `${SMARTE_URL}/marketplace/${SMARTE_ORG}/…` ; `Authorization: Bearer` absent des lectures ; `X-Forwarded-For` posé quand une adresse de visiteur est fournie ; délai de 10 secondes ou erreur 5xx → `smarte_indisponible` (503) ; réponse non conforme → `reponse_invalide` (502) ; erreur 4xx de SMARTE convertie avec son code et ses détails ; disponibilité lue par lots de 100.
- [X] T016 Écrire la base de `glomari-web/lib/smarte/serveur.ts` (`import "server-only"`) : `appelerSmarte(chemin, options)` (méthode, corps, clé de service à la demande, adresse du visiteur, délai, validation par types.ts, conversion des erreurs) et les lectures en cache de data-model.md (« Cache du serveur ») : `lireCatalogue` (étiquette `catalogue`, 300 s), `lireZones` (`zones`, 300 s), `lireCampagnes` (`campagnes`, 300 s), `lireDisponibiliteTout` (lots de 100 sur tout le catalogue, 30 s, étiquette `disponibilite`), `lireCommande(reference, jeton)` sans cache.
- [X] T017 [P] Écrire `glomari-web/lib/smarte/navigateur.ts` : lectures publiques par adresse relative `/marketplace/${organisation}/disponibilite?produits=…` et `/commandes/:reference?jeton=…`, l'organisation étant reçue en paramètre depuis un composant serveur ; réponses validées par types.ts. Aucun import de `lib/config.ts` ni de `lib/smarte/serveur.ts`.
- [X] T018 [P] Écrire `glomari-web/lib/format.ts` (FCFA entiers sans décimale en français et en anglais, dates à l'heure `Africa/Douala`) et `glomari-web/tests/unitaires/format.test.ts`.
- [X] T019 Mettre en place les langues : `glomari-web/i18n/routing.ts` (`fr` par défaut, `en` ; cookie de langue selon data-model.md, « État gardé dans le navigateur », Langue), `glomari-web/i18n/request.ts`, `glomari-web/proxy.ts` (aiguillage next-intl, sans toucher `/api`, `/marketplace`, `/_next` ni les fichiers), `glomari-web/messages/fr.json` et `glomari-web/messages/en.json` (sections commun, erreurs, boutique, panier, commande, paiement, suivi, site).
- [X] T020 [P] Écrire `glomari-web/tests/unitaires/messages.test.ts` : chaque clé de `lib/smarte/erreurs.ts` existe en français et en anglais ; `fr.json` et `en.json` ont les mêmes clés.
- [X] T021 Écrire `glomari-web/next.config.ts` : `output: "standalone"` ; extension next-intl ; réécriture `/marketplace/:chemin*` vers `${SMARTE_URL}/marketplace/:chemin*` seulement si `GLOMARI_RELAIS_SMARTE=1` (research.md, D4) ; images limitées à `${GLOMARI_URL_SITE}/marketplace/**`, AVIF et WebP, largeurs 256 et 600 (D12) ; en-têtes `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (D16) ; `poweredByHeader: false`. Ces réglages sont fixés à la construction de l'image : `GLOMARI_URL_SITE` y est un argument de construction, et `GLOMARI_RELAIS_SMARTE` n'est jamais défini pour l'image de production. Dans `glomari-web/proxy.ts`, poser la `Content-Security-Policy` avec un jeton (nonce) tiré à chaque requête et transmis à Next.js : `default-src 'self'`, `script-src 'self' 'nonce-…' 'strict-dynamic'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`, `font-src 'self'`, `connect-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`.
- [X] T022 Créer le cadre commun (contracts/ecrans.md, « Cadre commun ») : `glomari-web/app/[locale]/layout.tsx` (langue, métadonnées par défaut, `hreflang`, emplacement du tiroir du panier), `glomari-web/components/entete.tsx`, `glomari-web/components/piedpage.tsx`, `glomari-web/components/menumobile.tsx`, `glomari-web/components/choixlangue.tsx`, `glomari-web/components/icones.tsx` (icônes SVG dessinées pour le projet), `glomari-web/components/bandeau.tsx` (« Boutique momentanément fermée », « Service momentanément indisponible »). Logo provisoire : copie de `SMARTE/public/glomari.png` dans `glomari-web/public/glomari.png`, en attendant le logo vectoriel [À FOURNIR].
- [X] T023 [P] Créer `glomari-web/app/[locale]/not-found.tsx`, `glomari-web/app/[locale]/error.tsx` et `glomari-web/app/api/sante/route.ts` (répond `{ ok: true }` sans appeler SMARTE).
- [X] T024 [P] Écrire `glomari-web/scripts/configurerlocal.ts` (`npm run configurer:local`) : lit `${SMARTE_DOSSIER:-../SMARTE}/.glomari-local/smarte/glomari.json`, écrit `glomari-web/.env.local` (`SMARTE_URL`, `SMARTE_ORG`, `SMARTE_CLE_API`, `SMARTE_SECRET_WEBHOOK` tiré au hasard, `GLOMARI_URL_SITE=http://127.0.0.1:3103`, `GLOMARI_RELAIS_SMARTE=1`) ; n'affiche aucun secret ; refuse d'écraser un fichier existant sans `--remplacer`.
- [X] T025 Écrire les outils de test `glomari-web/tests/parcours/smartetest.ts` et `glomari-web/tests/parcours/configuration.ts` : lecture de `glomari.json`, `configuration.json` et `base.txt` du SMARTE de test ; connexion PostgreSQL à sa base (port 55424) ; fonctions `commandeParReference`, `reservationsDe`, `factureDe`, `stockVendable(produit, lieu)`, `referencePrestataire(reference)`, `envoyerAvisFactice(reference, statut, montant)` (corps JSON signé en HMAC SHA-256 hexadécimal avec le secret du prestataire factice, en-tête `x-signature`, `POST /paiements/avis/factice/:org`, format de `signerAvisFactice` dans `SMARTE/src/paiementenligne.ts`), `changerPrix(produit, prixHt)` et sa restauration, `creerFormulaireCapture()` (table `formulaires_capture`), `articleHorsBoutique()` (un article de GTA, créé par SQL s'il n'en existe pas) et `brancheDe(produit)`, `remettre(reference, montant)` (connexion à l'API de SMARTE avec le compte de démonstration créé par `SMARTE/scripts/apercu.ts`, puis `POST /commandes-web/:id/remettre`). `configuration.ts` vérifie que SMARTE répond avant les parcours.

**Point d'étape** : fondations prêtes.

---

## Phase 3 : parcours 4, l'équipe garde une boutique à jour et sans secret exposé (P1, W1)

**But** : webhooks signés qui vident le cache, aucun secret dans le navigateur, boutique installable, intégration continue.

**Test indépendant** : le test des secrets ne trouve rien ; un webhook signé invalide le cache, un doublon n'est pas retraité, une signature fausse est refusée ; la boutique s'installe et affiche la page hors connexion.

### Tests du parcours 4

- [X] T026 [P] [US4] Écrire `glomari-web/tests/unitaires/webhooks.test.ts` (`next/cache` simulé) : signature valide, fausse ou absente ; `cree_le` de plus de 24 heures ou de plus de 5 minutes dans le futur refusé ; même identifiant reçu deux fois → `doublon: true` sans nouvelle invalidation ; types et étiquettes du tableau de contracts/routesweb.md ; mémoire bornée de data-model.md (« Mémoire des événements reçus »).
- [X] T027 [P] [US4] Écrire `glomari-web/tests/unitaires/verifiersecrets.test.ts` : sur un dossier temporaire qui imite `.next`, le vérificateur trouve un nom ou une valeur de secret placé dans un fichier statique ou une page HTML, et ne signale rien sur un dossier propre.
- [X] T028 [P] [US4] Écrire `glomari-web/tests/parcours/fondations.spec.ts` : manifeste (nom GLOMARI, couleurs, icônes) ; service worker enregistré ; hors connexion (`context.setOffline`), la navigation affiche la page hors connexion ; passage du français à l'anglais (S15) ; l'en-tête `Content-Security-Policy` porte un jeton (nonce) différent à chaque chargement et la console ne signale aucun script bloqué.

### Code du parcours 4

- [X] T029 [US4] Écrire `glomari-web/lib/smarte/webhooks.ts` : `verifierSignature(corpsBrut, entete, secret)` (HMAC SHA-256, en-tête `sha256=<hex>`, comparaison en temps constant), `lireEvenement` (schéma `{ id, type, cree_le, donnees }`, fenêtre de dates), mémoire des identifiants (data-model.md, « Mémoire des événements reçus »), `etiquettesPour(type)`.
- [X] T030 [US4] Écrire `glomari-web/app/api/webhooks/smarte/route.ts` : exécution Node.js, corps lu par `request.text()`, `lib/smarte/webhooks.ts`, invalidation des étiquettes avec `revalidateTag` (signature de Next.js 16 vérifiée sur la documentation de la version installée, research.md, D6), réponses du tableau de contracts/routesweb.md.
- [X] T031 [P] [US4] Écrire `glomari-web/scripts/verifiersecrets.ts` (`npm run verifier:secrets`) : parcourt `.next/static/**` et les pages HTML produites dans `.next/server/**` ; cherche `SMARTE_CLE_API`, `SMARTE_SECRET_WEBHOOK` et leurs valeurs (lues dans l'environnement) ; sort en erreur avec la liste des fichiers, sans afficher les valeurs.
- [X] T032 [P] [US4] Écrire `glomari-web/scripts/essaiwebhook.ts` (`npm run essai:webhook`) : envoie à `http://127.0.0.1:3103/api/webhooks/smarte` un événement signé avec `SMARTE_SECRET_WEBHOOK` de `.env.local` ; options : type, identifiant imposé (pour le doublon), `--signature-fausse` (S14).
- [X] T033 [US4] Rendre la boutique installable (research.md, D13) : `glomari-web/app/manifest.ts` (nom GLOMARI, couleurs indigo et lavande, `display: "standalone"`, `start_url` `/fr`), icônes 192, 512 et masquable dans `glomari-web/public/icones/` à partir de `glomari-web/public/glomari.png`, icône `apple-touch-icon` de 180 pixels et réglages `appleWebApp` (titre, couleur de la barre) dans les métadonnées de `glomari-web/app/[locale]/layout.tsx` pour l'iPhone, `glomari-web/public/sw.js` (cache des fichiers `/_next/static/`, des icônes et des pages hors connexion ; jamais de cache pour `/api`, `/marketplace` ni les pages de prix ; repli hors connexion sur une navigation), `glomari-web/components/enregistrementsw.tsx` (enregistrement en production seulement), `glomari-web/app/[locale]/horsligne/page.tsx`.
- [X] T034 [US4] Écrire `glomari-web/.github/workflows/verification.yml`. Tâche `controles` : `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build` avec des valeurs fictives, `npm run verifier:secrets` avec ces mêmes valeurs. Tâche `parcours` : ubuntu-24.04 et son PostgreSQL 16 (`/usr/lib/postgresql/16/bin`), récupération de `thepluggroup-co/SMARTE` à un commit épinglé, `npm ci` puis `SMARTE_APERCU_GLOMARI=1 SMARTE_APERCU_PG_BIN=/usr/lib/postgresql/16/bin npm run apercu` en arrière-plan, attente du port 3101, `npm run configurer:local`, installation de Chromium, `npx playwright test`, rapport conservé en artefact.

**Point d'étape** : S14, S15 et S16 de quickstart.md réussis ; `verifier:secrets` ne trouve rien. Demande de fusion W1, contrôles au vert.

---

## Phase 4 : parcours 1, le visiteur trouve un article et voit son vrai prix et sa disponibilité (P1, W3) 🎯 premier lot utile

**But** : accueil, boutique, catégories, recherche, tri, filtres et fiche produit, avec les prix et la disponibilité de SMARTE.

**Test indépendant** : chaque prix affiché égale le `prix_ttc` de SMARTE ; un article sans stock dans le magasin choisi ne peut pas être ajouté au panier.

### Tests du parcours 1

- [X] T035 [P] [US1] Écrire `glomari-web/tests/unitaires/catalogue.test.ts` : groupes de variantes (data-model.md « Groupe d'articles », `Article.parentId`, `Article.attributs`) ; arbre des catégories (`Catégorie.parentId`) ; recherche sans accents ni casse sur nom, code, marque, catégorie et titre de vente (`Article.vente`) ; tris (pertinence, prix croissant et décroissant, nom) ; filtres marque, disponibilité, promotion ; 24 articles par page ; adresse `{nom-simplifié}-{uuid}` et lecture de l'identifiant (`Article.id`) ; étiquettes « Disponible », « Disponible à Yaoundé », « Sur précommande », « Indisponible » (`Disponibilité.lieux`) ; badge de promotion (`Article.promotion` : « −10 % » pour un pourcentage, « Promotion » pour un montant).
- [X] T036 [P] [US1] Écrire `glomari-web/tests/unitaires/panier.test.ts` : data-model.md `Panier.version` et `Panier.lignes` (une ligne par article, ajout cumulatif, borne au disponible du magasin choisi) ; stockage local indisponible → panier en mémoire et message ; synchronisation entre onglets par l'événement `storage`.
- [X] T037 [P] [US1] Écrire `glomari-web/tests/parcours/catalogue.spec.ts` : S1, S2 et S3 de quickstart.md ; chaque prix affiché comparé au catalogue lu directement dans SMARTE ; aucune quantité de stock affichée ; bouton « Ajouter au panier » désactivé pour un article absent du magasin choisi ; cloisonnement (FR-017) : la fiche d'un identifiant inconnu ou de `articleHorsBoutique()` donne « introuvable », et chaque article affiché appartient à la branche GLOMARI (`brancheDe`) ; lectures `/marketplace/*` du navigateur interrompues (`page.route`) → message clair, aucune commande possible (reporté de T028 : W1 n'a encore aucune lecture depuis le navigateur).

### Code du parcours 1

- [X] T038 [US1] Écrire `glomari-web/lib/catalogue.ts` (fonctions pures) : `grouper` (`Article.parentId`, `Article.attributs`), `arbreCategories` (`Catégorie.parentId`), `rechercher`, `trier`, `filtrer`, `paginer`, `simplifier` et `lireUuid` (`Article.id`), `etiquetteDisponibilite` (`Disponibilité.lieux`, campagnes ouvertes pour « Sur précommande », research.md D18), `badgePromotion` (`Article.promotion`).
- [X] T039 [US1] Écrire `glomari-web/lib/panier.ts` : stockage local `glomari.panier` selon data-model.md `Panier.version` et `Panier.lignes`, ajout, changement de quantité, retrait, vidage, borne au disponible, repli en mémoire, événement de mise à jour pour l'en-tête et les autres onglets.
- [X] T040 [US1] Écrire `glomari-web/lib/magasin.ts` et `glomari-web/components/choixmagasin.tsx` (research.md, D9) : cookie fonctionnel `magasin` de data-model.md (« Magasin choisi »), valeur par défaut `GLOMARI_MAGASIN_PAR_DEFAUT` puis premier lieu de `lireZones`, contrôle parmi les lieux actifs, cookie d'un an, `SameSite=Lax`, `Secure` en production.
- [X] T041 [P] [US1] Écrire `glomari-web/components/cartearticle.tsx` et `glomari-web/components/grillearticles.tsx` (contracts/ecrans.md, « Carte d'article ») : photo par le composant d'image de Next.js (`Article.photos`, largeur 256, vignette neutre si absente), titre de vente ou nom, prix (`Article.prixTtc`, `lib/format.ts`), badge, étiquette de disponibilité. Vérifier d'abord que l'optimiseur de Next.js 16 accepte les adresses des photos (sur le poste par le relais, sur le serveur par Caddy) ; s'il les refuse, afficher les photos de SMARTE telles quelles (600 pixels au plus, `unoptimized`, chargement différé, `sizes`) et noter ce choix dans `specs/009-glomari-marketplace-web/research.md`, D12.
- [X] T042 [P] [US1] Écrire `glomari-web/components/filtres.tsx`, `glomari-web/components/tri.tsx` et `glomari-web/components/rechercheentete.tsx` : liens et formulaires `GET` qui marchent sans JavaScript ; tiroir des filtres sur téléphone ; recherche branchée dans `components/entete.tsx`, catégories du premier niveau dans l'en-tête et le menu mobile.
- [X] T043 [US1] Écrire `glomari-web/app/[locale]/(boutique)/boutique/page.tsx` et `glomari-web/app/[locale]/(boutique)/boutique/[categorie]/page.tsx` : rendu serveur, paramètres `q`, `tri`, `marque`, `dispo`, `promo`, `page` ; catégorie avec ses sous-catégories et fil d'Ariane ; redirection quand le nom simplifié a changé ; métadonnées ; bandeau « Boutique momentanément fermée » sur `introuvable`, « Service momentanément indisponible » sur `smarte_indisponible`.
- [X] T044 [US1] Écrire `glomari-web/components/galerie.tsx` (grande photo de 600 pixels, vignettes, glissement au doigt), `glomari-web/components/choixvariante.tsx` (liens `?variante=`), `glomari-web/components/disponibilite.tsx` (relit `lib/smarte/navigateur.ts` à l'affichage, une ligne par lieu, jamais de quantité, lien vers l'autre magasin), `glomari-web/components/quantite.tsx` et `glomari-web/components/boutonajout.tsx` (orange, désactivé sans stock dans le magasin choisi, ouvre le tiroir après l'ajout).
- [X] T045 [US1] Écrire `glomari-web/app/[locale]/(boutique)/produits/[produit]/page.tsx` (contracts/ecrans.md, « Fiche produit ») : rendu serveur du groupe et de la variante choisie, prix TTC, badge et date de fin de promotion, texte de vente (`Article.vente`) ou nom, disponibilité initiale de `lireDisponibiliteTout`, articles de la même catégorie, données structurées Product (prix en XAF, disponibilité), `generateMetadata`, redirection vers l'adresse canonique. Bandeaux comme T043 : `introuvable` sur le catalogue → « Boutique momentanément fermée », `smarte_indisponible` → « Service momentanément indisponible », article absent du catalogue → page introuvable ; test écrit d'abord dans `glomari-web/tests/unitaires/fiche.test.ts` (`lib/smarte/serveur.ts` simulé).
- [X] T046 [US1] Écrire l'accueil `glomari-web/app/[locale]/(site)/page.tsx` : accroche « Un seul stock, en rayon et en ligne », grille de mise en avant (un grand article, deux petits), rangée des promotions du jour, tuiles des univers reliées aux catégories, accès à la boutique.
- [X] T047 [US1] Écrire `glomari-web/app/sitemap.ts` (catégories et fiches, en français et en anglais) et `glomari-web/app/robots.ts` (exclut `/commande`, `/suivi`, `/panier`, `/api`).

**Point d'étape** : S1, S2 et S3 réussis. Demande de fusion W3, contrôles au vert.

---

## Phase 5 : parcours 2, le client commande et son stock est réservé (P1, W4)

**But** : tiroir et page du panier, commande en une page, devis puis commande par les routes serveur, confirmation.

**Test indépendant** : parcours Playwright jusqu'à la commande réservée ; dans SMARTE, la commande, ses lignes et sa réservation ont les montants de l'écran. Dépend du parcours 1 (fiches et bouton d'ajout).

### Tests du parcours 2

- [X] T048 [P] [US2] Écrire `glomari-web/tests/unitaires/debit.test.ts` : adresse du visiteur (première valeur de `X-Forwarded-For` avec `GLOMARI_DERRIERE_PROXY=oui`, sinon la connexion) ; origine différente de `GLOMARI_URL_SITE` → 403 `origine_refusee` ; 21e devis ou 6e commande dans la minute → 429 `trop_de_tentatives`.
- [X] T049 [P] [US2] Écrire `glomari-web/tests/unitaires/routescommande.test.ts` (SMARTE simulé) : corps validés selon contracts/routesweb.md ; devis avec `glomari: { version: 1, devise: "XAF", devis: true }` sans référence ; commande avec `glomari.reference`, `glomari.totalAttenduTtc` et `totalAttenduTtc` par ligne ; `X-Forwarded-For` transmis ; un seul nouvel essai après une coupure, avec la même référence ; `prix_modifie` avec le nouveau devis dans `details` ; `stock_insuffisant` ; `reference_glomari_en_conflit` ; corps de plus de 16 Ko refusé ; `Cache-Control: no-store` ; aucun nom, téléphone ni jeton dans le journal.
- [X] T050 [P] [US2] Écrire `glomari-web/tests/parcours/commande.spec.ts` : S4, S5, S6, S9 (jusqu'à la remise par `remettre`, deux fois : une facture, un règlement, une seule sortie de stock, puis suivi « Facturée »), S11 (avec `changerPrix` puis restauration) et S12 (deux contextes de navigateur pour la dernière pièce) de quickstart.md ; chaque étape vérifiée dans SMARTE par `tests/parcours/smartetest.ts`. SMARTE injoignable pendant la confirmation : message clair, aucune commande dans SMARTE, panier conservé.

### Code du parcours 2

- [X] T051 [US2] Écrire `glomari-web/lib/debit.ts` : `adresseVisiteur(requete)`, `verifierOrigine(requete)`, compteur en mémoire par adresse et par minute (20 devis, 5 commandes, 5 paiements), selon contracts/routesweb.md (« Règles communes »).
- [X] T052 [US2] Ajouter à `glomari-web/lib/smarte/serveur.ts` `demanderDevis` et `creerCommande` (contracts/smarte.md, « Écritures ») : `Authorization: Bearer` avec `SMARTE_CLE_API`, bloc `glomari`, `X-Forwarded-For`, un seul nouvel essai après une coupure pour la commande ; résultats typés selon data-model.md `Devis.lignes`, `Devis.totalTtc`, `Devis.fraisLivraison`, `Commande.reference`, `Commande.jeton`, `Commande.expireLe`.
- [X] T053 [US2] Écrire `glomari-web/app/api/commandes/devis/route.ts` et `glomari-web/app/api/commandes/route.ts` : exécution Node.js, origine, débit, corps de 16 Ko au plus, schémas des corps, `no-store`, journal avec la seule référence `WEB-…` ; réponse 201 avec `lienSuivi` `/{locale}/suivi/{reference}?jeton=…` (`Commande.reference`, `Commande.jeton`).
- [X] T054 [US2] Écrire `glomari-web/components/tiroirpanier.tsx`, `glomari-web/components/lignepanier.tsx` et `glomari-web/app/[locale]/(boutique)/panier/page.tsx` (contracts/ecrans.md, « Tiroir du panier ») : lignes, boutons − et +, retrait, sous-total indicatif, mention des frais confirmés à l'étape commande ; à l'ouverture, articles absents retirés avec un message et quantités bornées par la disponibilité relue ; si le magasin choisi n'a pas tout et que l'autre l'a, proposition de changer de magasin ; compteur de l'en-tête.
- [X] T055 [US2] Écrire `glomari-web/components/etapescommande.tsx` et `glomari-web/app/[locale]/(boutique)/commande/page.tsx` (contracts/ecrans.md, « Étapes de la commande ») : coordonnées ; livraison selon `modes_livraison` (domicile avec zone et adresse, agence de voyage avec ville et agence, point relais actif, retrait au magasin choisi), zones avec `Zone.frais` et délai ; paiement selon `moyens_paiement` (`Commande.moyenPaiement`) ; zones lues par le serveur ; `noindex`.
- [X] T056 [US2] Écrire `glomari-web/components/recapitulatif.tsx` : demande du devis, affichage de `Devis.lignes`, `Devis.fraisLivraison` et `Devis.totalTtc`, durée de réservation, bouton désactivé pendant l'envoi ; référence de tentative de data-model.md (« Référence de tentative », clé `glomari.tentative`) créée par `crypto.randomUUID()` et gardée jusqu'au succès ; refus traités selon data-model.md (« Tentative de commande ») : nouveau total à confirmer, quantité ramenée, nouvelle référence après un conflit, retour à l'étape de livraison.
- [X] T057 [US2] Écrire `glomari-web/app/[locale]/(boutique)/commande/[reference]/page.tsx` : lecture serveur par `lireCommande` ; référence, fin de réservation à l'heure de Douala (`Commande.expireLe`), lien de suivi à copier ; panier et référence de tentative effacés dans le navigateur ; paiement à la livraison : montant à remettre (`Commande.montantAPayer`) ; emplacement de l'attente du paiement (parcours 3) ; `noindex`.

**Point d'étape** : S4, S5, S6, S9, S11 et S12 réussis. Demande de fusion W4, contrôles au vert.

---

## Phase 6 : parcours 3, le client paie par Mobile Money et suit sa commande (P1, W5)

**But** : lancement du paiement, attente qui lit le statut dans SMARTE, page de suivi.

**Test indépendant** : avec le prestataire factice, l'avis signé fait passer la page à « Paiement reçu » ; sans avis, jamais. Dépend du parcours 2 (commande réservée).

### Tests du parcours 3

- [X] T058 [P] [US3] Écrire `glomari-web/tests/unitaires/payer.test.ts` (SMARTE simulé) : origine, débit de 5 par minute, aucun nouvel essai automatique, la réponse ne dit jamais « payé », `paiement_impossible` avec son statut, `paiement_indisponible`.
- [X] T059 [P] [US3] Écrire `glomari-web/tests/unitaires/attente.test.ts` (horloge simulée) : états de data-model.md (« Attente du paiement ») ; une lecture toutes les 5 secondes ; arrêt à 10 minutes ; suspension quand la page est cachée ; paiement reçu seulement pour `Commande.statut` `payee`, `facturee`, `expediee` ou `livree` ; `expiree` et `annulee` → refusé.
- [X] T060 [P] [US3] Écrire `glomari-web/tests/parcours/paiement.spec.ts` : S7 (`envoyerAvisFactice`, puis « Paiement reçu » ; dans SMARTE, commande facturée, facture émise, stock diminué) ; S8 (aucun avis, horloge avancée par `page.clock` : délai dépassé, jamais « Paiement reçu », y compris au retour sur la page) ; S10 (suivi sans nom, téléphone ni adresse).

### Code du parcours 3

- [X] T061 [US3] Ajouter `lancerPaiement(reference, jeton, adresseVisiteur)` à `glomari-web/lib/smarte/serveur.ts` (sans nouvel essai) et écrire `glomari-web/app/api/commandes/[reference]/payer/route.ts` selon contracts/routesweb.md.
- [X] T062 [US3] Écrire `glomari-web/components/attentepaiement.tsx` (contracts/ecrans.md, « Attente du paiement ») : états prêt, lancé, reçu, délai dépassé, refusé ; texte de l'instruction de l'opérateur ; lecture par `lib/smarte/navigateur.ts` toutes les 5 secondes pendant 10 minutes, suspendue quand la page est cachée ; aucun état « reçu » sans `Commande.statut` lu dans SMARTE. L'intégrer à la page de confirmation pour `orange_money` et `mtn_momo`.
- [X] T063 [US3] Écrire `glomari-web/components/frisesuivi.tsx` et `glomari-web/app/[locale]/(boutique)/suivi/[reference]/page.tsx` : frise des statuts (`Commande.statut`, avec annulée et expirée), lignes, total, étape du colis et lien de suivi (`Commande.colis`), `noindex`.
- [X] T064 [P] [US3] Écrire `glomari-web/scripts/essaiavis.ts` (`npm run essai:avis -- WEB-…`) : retrouve la référence du prestataire par `tests/parcours/smartetest.ts` et envoie l'avis factice « reussi » du montant à payer (S7 à la main).

**Point d'étape** : S7, S8 et S10 réussis. Demande de fusion W5, contrôles au vert.

---

## Phase 7 : parcours 5, le visiteur découvre GLOMARI et laisse une demande (P3, W2)

**But** : pages du site et formulaires vers SMARTE. Peut se faire avant ou après les phases 4 à 6 ; aucune n'en dépend.

**Test indépendant** : « Devenir revendeur » avec consentement crée un prospect et une opportunité dans SMARTE ; sans consentement, refus ; champ piège rempli, rien n'est créé.

### Tests du parcours 5

- [ ] T065 [P] [US5] Écrire `glomari-web/tests/unitaires/formulaire.test.ts` (SMARTE simulé) : clé inconnue refusée ; consentement obligatoire ; champ piège → `ok` sans appel à SMARTE ; code lu dans `GLOMARI_FORMULAIRE_<CLÉ>` ; `X-Forwarded-For` transmis ; candidature vers `/offre-public/:code` limitée aux codes de `GLOMARI_OFFRES`.
- [ ] T066 [P] [US5] Écrire `glomari-web/tests/parcours/site.spec.ts` : S17 avec `creerFormulaireCapture()` ; chaque page du site rendue en français et en anglais avec titre et description ; repères « [À FOURNIR] » visibles.

### Code du parcours 5

- [ ] T067 [P] [US5] Créer les contenus du site dans `glomari-web/contenus/` (`lemall.ts`, `livraison.ts`, `revendeur.ts`, `entreprises.ts`, `affiliation.ts`, `franchise.ts`, `formation.ts`, `recrutement.ts`, `care.ts`, `contact.ts`, `mentions.ts`), en français et en anglais, avec les repères « [À FOURNIR] » ; GLOMARI les remplace progressivement, une petite demande de fusion par contenu.
- [ ] T068 [US5] Ajouter `envoyerCapture` et `envoyerCandidature` à `glomari-web/lib/smarte/serveur.ts` ; écrire les actions serveur `envoyerFormulaire` et `envoyerCandidature` dans `glomari-web/lib/formulaire.ts` (contracts/routesweb.md) et `glomari-web/components/formulairesite.tsx` (marche sans JavaScript, case de consentement, champ piège `site` caché).
- [ ] T069 [US5] Écrire les pages `glomari-web/app/[locale]/(site)/lemall/page.tsx`, `livraison/page.tsx` (zones et frais par `lireZones`), `revendeur/page.tsx`, `entreprises/page.tsx`, `affiliation/page.tsx`, `franchise/page.tsx`, `formation/page.tsx` (lien `GLOMARI_URL_GTA`), `recrutement/page.tsx` (offres de `GLOMARI_OFFRES` lues par `GET /offre-public/:code`, candidature), `care/page.tsx`, `contact/page.tsx`, `mentions/page.tsx` : rendu serveur, `generateMetadata` en français et en anglais.
- [ ] T070 [US5] Ajouter les pages du site à `glomari-web/app/sitemap.ts` et leurs liens à `glomari-web/components/piedpage.tsx`.

**Point d'étape** : S17 réussi. Demande de fusion W2, contrôles au vert.

---

## Phase 8 : mise en ligne commune et finitions

**But** : héberger la boutique au même endroit que SMARTE (P1), vérifier l'accessibilité et le poids, documenter.

- [ ] T071 Dans SMARTE, créer la branche de P1 depuis `main` et modifier `SMARTE/docker-compose.production.yml` : service `boutique` construit depuis `${GLOMARI_WEB_DOSSIER:-../glomari-web}` (aucun argument de construction depuis T083), `restart: always`, `GLOMARI_URL_SITE=https://${GLOMARI_DOMAINE}` et `GLOMARI_MAGASIN_PAR_DEFAUT` (Mall de Douala), aucun port publié, variables de contracts/routesweb.md avec `SMARTE_URL=http://application:3000`, `SMARTE_ORG` et `SMARTE_CLE_API` tirés de `ERP_GLOMARI_ORGANISATION` et `ERP_GLOMARI_JETON`, `GLOMARI_DERRIERE_PROXY=oui`, contrôle de santé sur `/api/sante`, `depends_on: application` ; Caddy dépend aussi de `boutique` et reçoit `GLOMARI_DOMAINE` (contracts/smarte.md, P1).
- [ ] T072 Modifier `SMARTE/Caddyfile` : bloc `{$GLOMARI_DOMAINE}` avec compression ; `GET` et `HEAD` sur `/marketplace/*` vers `application:3000` ; toute autre méthode sur `/marketplace/*` → 405 ; tout le reste vers `boutique:3000`.
- [ ] T073 [P] Compléter `SMARTE/.env.production.exemple` (`GLOMARI_DOMAINE`, `GLOMARI_WEB_DOSSIER`, `SMARTE_SECRET_WEBHOOK`, codes des formulaires, `GLOMARI_OFFRES`, `GLOMARI_URL_GTA`) et `SMARTE/docs/Guide de mise en ligne.md` (construction de la boutique, déclaration du webhook, contrôles : port de la boutique injoignable sans Caddy, `POST /marketplace/…` refusé sur le domaine de la boutique).
- [ ] T074 Vérifier `SMARTE/docker-compose.production.yml` et `SMARTE/Caddyfile` par `docker compose -f docker-compose.production.yml config` sans erreur, puis ouvrir la demande de fusion de P1 ; contrôle GitHub de SMARTE au vert.
- [ ] T075 [P] Écrire `glomari-web/tests/parcours/accessibilite.spec.ts` (`@axe-core/playwright`) sur l'accueil, la boutique, une fiche et la commande : aucune violation grave ; boutons orange à texte indigo ; cibles tactiles de 44 pixels.
- [ ] T076 Mesurer SC-002 avec Lighthouse (profil mobile, construction de production) sur l'accueil, une catégorie et la fiche du mixeur ; consigner les résultats dans `glomari-web/docs/Mesures de performance.md` ; réduire le JavaScript envoyé si une page dépasse 150 Ko compressés ou 2,5 secondes.
- [ ] T077 [P] Mettre à jour `glomari-web/README.md` (état de W1 à W5, variables, mise en ligne commune) et, dans SMARTE, la section « État » de `SMARTE/CLAUDE.md`, `SMARTE/docs/Couverture du cahier des charges.md` et `SMARTE/docs/Cahier de recette SMARTE.md` (lien vers la boutique glomari-web sur le port 3000 et essais équivalents à G01 et G02, à côté de ceux de la boutique Bagisto, qui restent).
- [ ] T078 Dérouler avec Achille les scénarios S1 à S17 de `specs/009-glomari-marketplace-web/quickstart.md` sur le poste, avec des données fictives (S16 sur un téléphone Android et sur un iPhone), et noter les écarts ; S1 à S10 et la section 5 sur le serveur d'essai une fois P1 fusionné.

---

## Dépendances et ordre d'exécution

### Entre les phases

- **Phase 1** → **Phase 2** → parcours.
- **Parcours 4 (W1)** : après la phase 2 ; fournit l'intégration continue utilisée par tous les suivants.
- **Parcours 1 (W3)** : après la phase 2 ; indépendant du parcours 4 pour le code, mais fusionné après lui (ordre W1 puis W3).
- **Parcours 2 (W4)** : après le parcours 1 (fiches, bouton d'ajout, `lib/panier.ts`).
- **Parcours 3 (W5)** : après le parcours 2 (commande réservée, page de confirmation).
- **Parcours 5 (W2)** : après la phase 2 ; indépendant des parcours 1 à 3 (l'accueil vient du parcours 1).
- **Phase 8** : P1 (T071 à T074) peut se faire dès la fin du parcours 4 ; le reste après les parcours voulus.

### Dans chaque parcours

Tests d'abord (ils échouent), puis bibliothèques (`lib/`), puis routes serveur, puis composants et pages. Point d'étape et demande de fusion à la fin.

### Parallélisme

- Phase 1 : T003 à T009 ensemble, après T002.
- Phase 2 : T010, T012, T014, T015, T017, T018, T020, T023, T024 ensemble ; T013 après T012 ; T016 après T013 et T014 ; T022 après T019.
- Parcours 4 : T026, T027, T028 ensemble ; puis T031 et T032 en même temps que T029.
- Parcours 1 : T035, T036, T037 ensemble ; T041 et T042 ensemble après T038.
- Parcours 2 : T048, T049, T050 ensemble.
- Parcours 3 : T058, T059, T060 ensemble ; T064 à tout moment après T025.
- Parcours 5 : T065, T066, T067 ensemble ; ce parcours peut avancer en même temps que les parcours 1 à 3.
- Phase 8 : T073, T075, T077 ensemble.

### Exemple : lancer ensemble les tests du parcours 1

```text
T035 tests/unitaires/catalogue.test.ts
T036 tests/unitaires/panier.test.ts
T037 tests/parcours/catalogue.spec.ts
```

### Exemple : lancer ensemble les tests du parcours 2

```text
T048 tests/unitaires/debit.test.ts
T049 tests/unitaires/routescommande.test.ts
T050 tests/parcours/commande.spec.ts
```

---

## Stratégie de livraison

### Premier lot utile

Phases 1 et 2, parcours 4 (W1), puis parcours 1 (W3) : une boutique consultable sur téléphone, avec les vrais prix et la disponibilité de SMARTE, sans secret exposé. S'arrêter, faire la recette S1 à S3 et S14 à S16 avec Achille.

### Ensuite, une étape à la fois

1. Parcours 2 (W4) : la commande réservée, recette S4 à S6, S9, S11, S12.
2. Parcours 3 (W5) : paiement factice et suivi, recette S7, S8, S10.
3. Parcours 5 (W2) : le site, recette S17, au rythme des contenus fournis par GLOMARI.
4. Phase 8 : mise en ligne commune avec SMARTE (P1), accessibilité, poids, documentation.

Chaque étape : sa branche dans `glomari-web`, sa demande de fusion, contrôles GitHub au vert, relecture par le responsable technique.

## Phase 9: Convergence

- [X] T079 Faire refuser le démarrage d'une configuration incomplète : `glomari-web/instrumentation.ts` (fonction `register`, exécution Node.js seulement, jamais pendant `next build`) appelle `configuration()` de `glomari-web/lib/config.ts` et arrête le serveur avec le message qui nomme la variable manquante ; test dans `glomari-web/tests/unitaires/config.test.ts` per plan: contracts/routesweb.md « Variables d'environnement » (partial)
- [X] T080 Signaler un panier gardé en mémoire faute de stockage local (navigation privée) : message traduit en français et en anglais (`glomari-web/messages/fr.json`, `glomari-web/messages/en.json`) affiché par `glomari-web/components/tiroirpanier.tsx` et `glomari-web/components/boutonajout.tsx` quand `stockageDisponible()` de `glomari-web/lib/panier.ts` est faux ; parcours dans `glomari-web/tests/parcours/catalogue.spec.ts` avec un stockage bloqué per plan: research.md D8 (partial)
- [X] T081 Faire trancher par Achille la langue d'arrivée : garder le choix selon la langue du navigateur et le consigner dans `glomari-web/specs/009-glomari-marketplace-web/research.md` (D3), ou imposer le français par `localeDetection: false` dans `glomari-web/i18n/routing.ts` et adapter `glomari-web/tests/parcours/fondations.spec.ts` per FR-013 (unrequested)
- [X] T082 Distinguer « Boutique momentanément fermée » et « Service momentanément indisponible » sur la page du panier : `chargerNavigation` de `glomari-web/lib/chargement.ts` rend l'état du service, utilisé par `glomari-web/app/[locale]/(boutique)/panier/page.tsx` per spec: Edge Cases « boutique fermée » (partial)
- [X] T083 Retirer `images.remotePatterns` de `glomari-web/next.config.ts`, inutile depuis que les photos s'affichent telles quelles, ou le justifier dans `glomari-web/specs/009-glomari-marketplace-web/research.md` (D12) per plan: research.md D12 (unrequested)
- [X] T084 Reporter dans `SMARTE/specs/009-glomari-marketplace-web/` la copie à jour de glomari-web (tâches cochées, vérifications de D6 et D12, route `/api/articles`, port 3103, Phase 9), par une demande de fusion dans SMARTE per plan: Documentation (this feature) (partial)
