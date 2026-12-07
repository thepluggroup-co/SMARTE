# Implementation Plan: Boutique en ligne GLOMARI Marketplace dans glomari-web (W1 à W5)

**Branch**: `009-glomari-marketplace-web` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/009-glomari-marketplace-web/spec.md` ; besoin : `docs/Fiche technique globale GLOMARI.md`, sections 1.3, 2, 5, 6, 7 et 10 (W1 à W5).

---

## Summary

Créer le dépôt `glomari-web` : une boutique Next.js où SMARTE est le seul moteur.

1. **Fondations (W1)** : Next.js, TypeScript, Tailwind, français et anglais, application installable. Couche `lib/smarte` avec un client navigateur (lectures publiques) et un client serveur (seul détenteur de la clé de service). Cache invalidé par les webhooks signés de SMARTE. Intégration continue et test des secrets.
2. **Site (W2)** : pages institutionnelles rendues côté serveur, formulaires vers `/capture/:code` de SMARTE.
3. **Catalogue et fiche (W3)** : catégories sur deux niveaux, marques, recherche, tri, filtres, fiche avec photos, prix TTC de SMARTE, promotion, variantes et disponibilité par lieu.
4. **Panier et commande (W4)** : panier dans le navigateur (articles et quantités), commande en une page, devis puis commande par une route serveur, avec le mode serveur déjà présent dans SMARTE : référence rejouable sans doublon, refus d'un prix changé ou d'un stock insuffisant.
5. **Paiement et suivi (W5)** : lancement du paiement Mobile Money par une route serveur, attente qui lit le statut dans SMARTE, suivi par lien sécurisé ; paiement à la livraison.

La disposition et le parcours reprennent ceux de la vitrine `bagisto/nextjs-commerce`, avec du code écrit pour glomari-web : aucun fichier ni composant n'est copié, rien de Bagisto, Laravel, PHP ou GraphQL n'est installé.

La boutique est hébergée au même endroit que SMARTE (choix d'Achille du 29 novembre 2026) : même serveur, même Caddy, réseau interne entre les deux. Sur le domaine de la boutique, Caddy sert aussi les lectures publiques de SMARTE, si bien que le navigateur lit SMARTE à la même adresse que la boutique. Le code de SMARTE ne change pas : seule sa configuration de mise en ligne reçoit la boutique (P1).

---

## Technical Context

**Language/Version**: TypeScript 5.9, Node.js 22

**Primary Dependencies**: Next.js 16.4 (App Router), React 19, Tailwind CSS 4, next-intl 4, zod 4 (validation des réponses de SMARTE), `server-only`. Aucune bibliothèque de composants, aucune extension PWA (research.md, D1 à D3, D13).

**Storage**: aucune base de données. Cache des données de Next.js, étiqueté et invalidé par webhook. Dans le navigateur : panier (stockage local), référence de tentative (stockage de session), cookie fonctionnel du magasin choisi ([data-model.md](./data-model.md)).

**Testing**: Vitest (unités et routes serveur avec SMARTE simulé), Playwright (parcours sur téléphone contre un SMARTE de test lancé par `SMARTE_APERCU_GLOMARI=1 npm run apercu`), test des secrets sur la construction de production (research.md, D14).

**Target Platform**: image Docker Node.js 22 (`output: "standalone"`), service `boutique` sur le serveur de SMARTE, derrière le même Caddy et en HTTPS (D22) ; navigateurs Chrome Android et Safari iOS récents.

**Project Type**: application web Next.js dans un dépôt séparé `glomari-web`, qui tourne à côté du monolithe modulaire SMARTE ; configuration de mise en ligne de SMARTE (Docker Compose, Caddy) pour P1, sans changement de code.

**Performance Goals**: contenu principal en moins de 2,5 secondes sur le profil mobile de Lighthouse, 150 Ko de JavaScript compressé au plus au premier chargement (SC-002) : composants serveur par défaut, images de 256 et 600 pixels en AVIF ou WebP, aucun script tiers.

**Constraints**:

- SMARTE seule source de vérité : aucune table de prix, de stock ou de client ; disponibilité jamais servie d'un cache de plus de 30 secondes ;
- aucun secret dans le navigateur : `SMARTE_CLE_API` et `SMARTE_SECRET_WEBHOOK` lus seulement par le serveur, aucune variable `NEXT_PUBLIC_` (l'organisation est passée par les composants serveur), module `server-only` ; réglages de `next.config.ts` fixés à la construction de l'image ;
- paiement annoncé seulement sur un statut lu dans SMARTE ;
- seule la boutique de l'organisation configurée (branche GLOMARI), jamais GTA ;
- débits de SMARTE comptés par adresse IP : glomari-web transmet l'adresse du visiteur reçue de Caddy, et n'est joignable que par Caddy ; débit propre par visiteur dans glomari-web (D20) ;
- noms de fichiers créés sans tiret ni tiret bas, sauf ceux imposés par les outils (D19).

**Scale/Scope**: essai privé, données fictives ; catalogue de 2 000 articles au plus (plafond de SMARTE) ; deux lieux, quatre modes de livraison, trois moyens de paiement.

**Prerequisite**: SMARTE lots 1 et 2 livrés (prestataire de paiement factice) ; mode serveur de la route de commande fusionné (demande n° 13, `ff60277`). P1 n'est nécessaire qu'avant l'essai sur le serveur.

---

## Constitution Check

*`.specify/memory/constitution.md` est un modèle vide ; contrôle fait contre CLAUDE.md, les principes 1.3 et les règles R1 à R15 de la fiche.*

| Règle | Statut | Note |
| --- | --- | --- |
| Une seule vérité (1.3.1, R1) | ✅ | Aucune base dans glomari-web ; prix recalculés par SMARTE au devis et à la commande ; cache seulement |
| Aucun secret dans le navigateur (1.3.2) | ✅ | Client serveur `server-only` ; test des secrets dans l'intégration continue |
| Paiement confirmé par l'opérateur (1.3.3, R6) | ✅ | Statut lu dans SMARTE ; la route de lancement ne dit jamais « payé » |
| GLOMARI et GTA jamais mélangés (1.3.4) | ✅ | Organisation et boutique uniques par configuration ; SMARTE ne sert que la branche de la boutique ouverte |
| Tout est traçable (1.3.5) | ✅ | Commandes et paiements écrits par SMARTE, avec leurs événements ; glomari-web ne journalise aucune donnée personnelle |
| Modes de livraison (R7) | ✅ | Quatre modes lus dans SMARTE, frais par zone |
| Fichiers clients séparés par branche | ✅ | La fiche client est trouvée ou créée par SMARTE dans la branche ; glomari-web ne garde rien |
| Ne jamais demander de mot de passe | ✅ | Aucun mot de passe ; clés dans les variables d'environnement du serveur |
| Droits vérifiés côté serveur | ✅ | Routes publiques de SMARTE limitées à la boutique ; jeton de service limité à l'organisation ; contrôle d'origine et débit propre dans glomari-web |
| Codes d'erreur avec message | ✅ | Chaque code de SMARTE utilisé a un message en français et en anglais (contracts/smarte.md) ; SMARTE ne reçoit aucun code nouveau |
| Argent en FCFA entiers | ✅ | Montants entiers de bout en bout, formatés sans décimale |
| Migrations, RLS, `erp_app` | ✅ | Ni table ni migration : P1 ne touche que la configuration de mise en ligne |
| Sécurité de la mise en ligne | ✅ | Ports de SMARTE et de la boutique joignables seulement par Caddy ; écritures `/marketplace/*` refusées par Caddy sur le domaine de la boutique |
| Noms de fichiers sans tiret ni tiret bas | ✅ | Règle reprise dans glomari-web (D19) ; dossiers de `specs/` imposés par l'outil |
| Fournisseurs factices : essai privé seulement | ✅ | Paiement factice dans les tests et sur le poste ; jamais avec de vraies données |
| Changement par branche, demande de fusion, contrôles au vert | ✅ | Branche `009-glomari-marketplace-web` pour la documentation et P1 ; une branche par lot dans glomari-web |

**Résultat** : aucune violation.

**Après la conception (Phase 1)** : le contrôle reste sans violation. La conception a ajouté un contrôle d'origine et un débit par visiteur sur les routes serveur (contracts/routesweb.md). L'hébergement commun a remplacé la modification du code de SMARTE (en-têtes CORS) par une règle de Caddy limitée aux lectures publiques.

---

## Project Structure

### Documentation (this feature)

```text
specs/009-glomari-marketplace-web/
├── spec.md              # Spécification
├── plan.md              # Ce plan
├── research.md          # Décisions D1 à D23
├── data-model.md        # Formes de données, état du navigateur, cache, états
├── quickstart.md        # Scénarios S1 à S17 et vérifications
├── contracts/
│   ├── smarte.md        # Routes de SMARTE appelées, webhooks, prérequis P1
│   ├── routesweb.md     # Routes serveur de glomari-web, variables d'environnement
│   └── ecrans.md        # Pages, disposition et parcours
└── tasks.md             # Phase 2 (/speckit-tasks)
```

Cette documentation est recopiée dans `glomari-web/specs/` à sa création (W1).

### Source Code

**Dépôt glomari-web (nouveau)** :

```text
glomari-web/
├── app/
│   ├── [locale]/
│   │   ├── layout.tsx                 # en-tête, pied de page, tiroir du panier
│   │   ├── not-found.tsx · error.tsx
│   │   ├── horsligne/page.tsx
│   │   ├── (site)/                    # W2
│   │   │   ├── page.tsx               # accueil (blocs du catalogue ajoutés à W3)
│   │   │   ├── lemall/ · livraison/ · revendeur/ · entreprises/ · affiliation/
│   │   │   ├── franchise/ · formation/ · recrutement/ · care/ · contact/ · mentions/
│   │   │   └── (chaque dossier : page.tsx)
│   │   └── (boutique)/                # W3 à W5
│   │       ├── boutique/page.tsx
│   │       ├── boutique/[categorie]/page.tsx
│   │       ├── produits/[produit]/page.tsx
│   │       ├── panier/page.tsx
│   │       ├── commande/page.tsx
│   │       ├── commande/[reference]/page.tsx
│   │       └── suivi/[reference]/page.tsx
│   ├── api/
│   │   ├── commandes/devis/route.ts
│   │   ├── commandes/route.ts
│   │   ├── commandes/[reference]/payer/route.ts
│   │   └── webhooks/smarte/route.ts
│   ├── manifest.ts · sitemap.ts · robots.ts
├── components/
│   ├── entete.tsx · piedpage.tsx · menumobile.tsx · choixmagasin.tsx · choixlangue.tsx
│   ├── cartearticle.tsx · grillearticles.tsx · filtres.tsx · tri.tsx
│   ├── galerie.tsx · choixvariante.tsx · disponibilite.tsx · quantite.tsx · boutonajout.tsx
│   ├── tiroirpanier.tsx · lignepanier.tsx
│   ├── etapescommande.tsx · recapitulatif.tsx · attentepaiement.tsx · frisesuivi.tsx
│   ├── formulairesite.tsx · bandeau.tsx · icones.tsx
├── lib/
│   ├── smarte/
│   │   ├── types.ts                   # schémas zod des réponses
│   │   ├── navigateur.ts              # lectures publiques (disponibilité, suivi)
│   │   ├── serveur.ts                 # server-only : catalogue, zones, devis, commande, paiement
│   │   ├── erreurs.ts                 # codes de SMARTE → clés de message
│   │   └── webhooks.ts                # signature, date, dédoublonnage
│   ├── catalogue.ts                   # groupes de variantes, catégories, recherche, tri
│   ├── panier.ts                      # stockage local, règles du panier
│   ├── debit.ts                       # débit par visiteur des routes serveur
│   ├── config.ts                      # lecture et contrôle des variables d'environnement
│   └── format.ts                      # FCFA, dates à l'heure de Douala
├── i18n/routing.ts · i18n/request.ts
├── messages/fr.json · messages/en.json
├── contenus/                          # textes fixes du site, repères [À FOURNIR]
├── proxy.ts                           # aiguillage des langues (next-intl)
├── public/sw.js · public/icones/
├── scripts/configurerlocal.ts · scripts/verifiersecrets.ts · scripts/essaiavis.ts · scripts/essaiwebhook.ts
├── tests/
│   ├── unitaires/                     # Vitest
│   └── parcours/                      # Playwright
├── .github/workflows/verification.yml
├── next.config.ts · vitest.config.ts · playwright.config.ts · eslint.config.mjs · tsconfig.json
├── .env.example · Dockerfile · README.md
└── docs/Fiche technique globale GLOMARI.md   # copie, comme le demande la section 0 de la fiche
```

**Dépôt SMARTE (P1, mise en ligne commune, configuration seulement)** :

```text
docker-compose.production.yml   # service boutique, réseau interne, aucun port publié
Caddyfile                       # domaine de la boutique : GET /marketplace/* vers SMARTE, le reste vers la boutique
.env.production.exemple         # GLOMARI_DOMAINE, GLOMARI_WEB_DOSSIER, SMARTE_SECRET_WEBHOOK, codes des formulaires
docs/Guide de mise en ligne.md  # construction, webhook, contrôles de sécurité
```

**Structure Decision**: un dépôt `glomari-web` séparé, comme le prévoit la fiche (sections 0 et 1.1), avec `app/(site)` pour le site, `app/(boutique)` pour la Marketplace, `lib/smarte` pour l'accès à l'ERP et `components` pour l'interface (prompt W1), sous un segment de langue `[locale]`. Le monolithe modulaire décrit l'intérieur de SMARTE : la boutique tourne à côté de lui, sur le même serveur et derrière le même Caddy, pas dedans. Dans SMARTE, seule la configuration de mise en ligne change (P1).

---

## Ordre de livraison

| Étape | Prompt | Stories | Contenu | Condition de fin |
| --- | --- | --- | --- | --- |
| 1 | W1 | US4 | Dépôt, charte, langues, PWA, `lib/smarte`, relais local vers SMARTE, webhooks, intégration continue, test des secrets | S14, S15, S16 ; `verifier:secrets` vide |
| 2 | W2 | US5 | Pages du site et formulaires | S17 |
| 3 | W3 | US1 | Accueil, boutique, catégories, recherche, fiche | S1 à S3 ; S13 couvert par T015, T028, T045 et T050 |
| 4 | W4 | US2 | Panier, commande, confirmation | S4 à S6, S9, S11, S12 |
| 5 | W5 | US3 | Paiement, attente, suivi | S7, S8, S10 |
| 6 | — | US4 | P1 dans SMARTE : mise en ligne commune (branche dédiée, demande de fusion) | Configuration validée ; S1 à S10 sur le serveur d'essai |

Une branche et une demande de fusion par étape dans `glomari-web`. W2 peut se faire après W3 et W4 si la direction préfère vendre d'abord : rien dans W3 à W5 n'en dépend. Les contenus du site arrivent au fil de l'eau : chacun remplace un repère « [À FOURNIR] » par une petite demande de fusion.

---

## Hors périmètre

- Compte client (W6), précommandes avec inscription (W7), Care et dépôt d'avis (W8), affiliation (W9), applications mobiles (W10). Les routes de SMARTE pour W6 à W8 existent déjà.
- La boutique Bagisto locale (`integrations/glomari`) : elle reste en place et continue de tourner, cette fonctionnalité n'y touche pas (research.md, D21).
- Choix du prestataire de paiement réel.

## Décisions d'Achille du 29 novembre 2026

1. **Magasin qui sert la commande** : le Mall de Douala ou celui de Yaoundé, selon le magasin choisi par le client, pour tous les modes de livraison, agence de voyage comprise (D9).
2. **Contenus du site** : fournis progressivement par GLOMARI ; les repères « [À FOURNIR] » restent visibles jusque-là.
3. **Hébergement** : au même endroit que SMARTE, pour garder une connexion directe entre la boutique et l'ERP (D4, D20, D22, P1).
4. **Boutique Bagisto** : rien n'est arrêté ni retiré ; ses acquis côté SMARTE sont repris (D23).
5. **SMARTE arrêté** : la boutique refuse la commande avec un message clair et ne garde aucune commande pour plus tard (D23).

---

## Complexity Tracking

Aucune violation à justifier.
