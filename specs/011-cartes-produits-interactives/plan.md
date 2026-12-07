# Implementation Plan: Cartes produits interactives de la vitrine GLOMARI

**Branch**: `011-cartes-produits-interactives` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/011-cartes-produits-interactives/spec.md`

**Base** : branche `010-glomari-catalogue-experience` au commit `07af8c9` (demande n° 22, contrôle GitHub au vert le 5 décembre 2026, après correction de deux tests).

## Summary

Les cartes d'articles de la vitrine GLOMARI servie par SMARTE (`public/marketplaces/glomari.html`, demande n° 22) prennent l'effet de la maquette HALO fournie par Achille : état actif avec lumière, article soulevé, halo, ondes et indicateur, inclinaison qui suit la souris. Effet discret en mode Essential (par défaut), complet en Enhanced et Immersive, aucun mouvement quand les animations sont réduites (choix d'Achille du 5 décembre 2026).

Approche : l'effet tient dans la feuille de style de la vitrine et dans un petit script dédié, chargé par la seule vitrine GLOMARI. Le contenu des cartes reste celui de SMARTE. La liste publique du catalogue V3 gagne trois champs qu'elle ne donnait pas (univers, courte description, note des avis publiés), pour que la carte n'invente rien. Aucune table, aucun droit ni aucun code d'erreur nouveaux.

## Technical Context

**Language/Version**: TypeScript 5 sur Node 22 (serveur SMARTE) ; JavaScript sans framework dans le navigateur, comme le reste de `public/` (CLAUDE.md).

**Primary Dependencies**: Fastify 5 et PostgreSQL 16 côté serveur, déjà en place. Aucune bibliothèque ajoutée dans le navigateur.

**Storage**: aucune nouvelle donnée. Lecture des tables existantes : fiches et taxonomie du catalogue V3 (migrations 0056 à 0070), photos des articles, avis publiés (`retours_clients`). L'état actif d'une carte vit dans la page, jamais enregistré.

**Testing**: Vitest sur une base de test avec le rôle restreint (`npm test`, CLAUDE.md) pour la liste publique ; Playwright (`npm run test:parcours`, configuration de la demande n° 22) pour les cartes sur l'écran d'un Pixel 7, avec et sans réduction des animations.

**Target Platform**: navigateurs des téléphones (Chrome Android d'abord, Safari iPhone) et des ordinateurs ; vitrine servie par SMARTE derrière Caddy.

**Project Type**: monolithe modulaire existant (serveur SMARTE et pages publiques de `public/`).

**Performance Goals**: contenu principal de la liste en moins de 2,5 s sur le profil mobile ; au plus 30 Ko compressés ajoutés à la page (styles et script des cartes) ; activation d'une carte et défilement de 24 cartes sans saccade sur un Android d'entrée de gamme (SC-002, SC-003).

**Constraints**: GLOMARI seulement (la vitrine GTA ne charge pas le script) ; données lues dans SMARTE uniquement (FR-008) ; réduction des animations prioritaire sur tous les modes (FR-006) ; accessibilité au clavier et aux lecteurs d'écran (FR-005, FR-014) ; noms de fichiers sans tiret ni tiret bas.

**Scale/Scope**: une grille de 24 cartes par page (taille de page actuelle du catalogue V3), jusqu'à quelques milliers d'articles publiés au total ; une carte active à la fois.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` n'est pas rempli : les règles de `CLAUDE.md` tiennent lieu de constitution.

| Règle de CLAUDE.md | Application | État |
| --- | --- | --- |
| GTA et GLOMARI ne se mélangent jamais | Seule la vitrine GLOMARI charge le script des cartes ; la liste publique garde son filtre `branche=GLOMARI` côté serveur | OK |
| Toute nouvelle table : RLS forcée, politique `cloison`, droits `erp_app` | Aucune table nouvelle ; lectures par les fonctions publiques existantes, dans `parBoutique` | OK |
| Tout droit se vérifie côté serveur | Lecture publique de données publiées seulement (pas de droit nouveau) ; aucun avis non publié, aucun coût exposé | OK |
| Tout code d'erreur a son message dans `MESSAGES` | Aucun code d'erreur nouveau | OK |
| Argent en FCFA entiers | Prix TTC entiers lus dans SMARTE, affichés par le format existant de la vitrine | OK |
| Noms de fichiers sans tiret ni tiret bas | `cartes.js`, `cartes.spec.ts` | OK |
| Ne jamais demander de mot de passe | Sans objet | OK |
| Branche, demande de fusion, contrôles au vert | Branche `011-cartes-produits-interactives` sur `010-glomari-catalogue-experience` ; demande de fusion après la n° 22 | OK |

Re-vérification après la phase 1 : aucun écart introduit par la conception (voir data-model.md et contracts/).

## Project Structure

### Documentation (this feature)

```text
specs/011-cartes-produits-interactives/
├── spec.md
├── plan.md              # ce fichier
├── research.md          # décisions R1 à R8
├── data-model.md        # carte, univers, couleur d'accent, état
├── quickstart.md        # scénarios de recette
├── contracts/
│   ├── listepublique.md # champs ajoutés à GET /marketplace/:org/catalogue/v3/produits
│   └── carte.md         # contrat d'écran : structure, états, interactions
├── checklists/requirements.md
└── tasks.md             # créé par /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── cataloguerecherche.ts   # chercherParents : univers, accroche et avis publiés de chaque parent
└── cataloguepublic.ts      # liste publique : champs univers, accroche, avis

public/marketplaces/
├── glomari.html            # charge cartes.js (pas gta.html)
├── marketplaces.js         # carte(offre) : couches décoratives, univers, note, focus
├── recherche.js            # rendrePageCatalogueV3 : reprend univers, accroche, avis
├── cartes.js               # nouveau : toucher, clavier, inclinaison, pause hors écran
└── marketplaces.css        # états repos et actif, modes, couleurs d'univers, mouvements réduits

tests/
├── cataloguerecherche.test.ts   # champs de la liste publique : avis publiés seulement, univers, rien d'inventé
└── parcours/cartes.spec.ts      # nouveau : toucher, clavier, modes, mouvements réduits, ajout au panier
```

**Structure Decision**: tout reste dans le monolithe SMARTE, à côté du code de la vitrine livré par la demande n° 22. Le comportement des cartes vit dans un fichier à part (`cartes.js`), chargé par la seule vitrine GLOMARI, pour que GTA et l'aperçu hors connexion n'en héritent pas et que son poids reste mesurable.

## Complexity Tracking

Aucun écart à justifier.
