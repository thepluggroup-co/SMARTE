# Tasks: Cartes produits interactives de la vitrine GLOMARI

**Input**: Design documents from `specs/011-cartes-produits-interactives/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: inclus. Le plan et la recette prévoient des contrôles automatiques (Vitest pour la liste publique, Playwright pour les cartes), et CLAUDE.md exige les contrôles GitHub au vert.

**Organization**: tâches groupées par histoire utilisateur de spec.md (US1 à US4), pour livrer et tester chacune à part.

## Format: `[ID] [P?] [Story] Description`

- **[P]** : peut se faire en parallèle (fichiers différents, aucune dépendance sur une tâche non terminée)
- **[Story]** : histoire servie (US1, US2, US3, US4)

## Path Conventions

Monolithe SMARTE : serveur dans `src/`, vitrine dans `public/marketplaces/`, tests dans `tests/` (Vitest) et `tests/parcours/` (Playwright). Ce travail part de la branche `010-glomari-catalogue-experience` (demande n° 22).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: base de travail et fichier du comportement des cartes.

- [X] T001 Remettre la branche `011-cartes-produits-interactives` sur l'état final de la demande n° 22 (fusionnée dans `main` ou dernière version de `010-glomari-catalogue-experience`), puis vérifier `npx tsc --noEmit` et le contrôle GitHub de départ ; noter dans `specs/011-cartes-produits-interactives/plan.md` la base retenue.
- [X] T002 Créer `public/marketplaces/cartes.js` (en-tête « use strict », fonction de démarrage vide qui ne fait rien hors de la vitrine GLOMARI) et le charger en `defer` dans `public/marketplaces/glomari.html` seulement, après `marketplaces.js` ; vérifier que `public/marketplaces/gta.html` ne le charge pas (research.md, R2).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: contenu des cartes lu dans SMARTE et structure commune de la carte, nécessaires à toutes les histoires.

**⚠️ CRITICAL**: aucune histoire ne commence avant la fin de cette phase.

- [X] T003 [P] Écrire dans `tests/cataloguerecherche.test.ts` les cas de [contracts/listepublique.md](contracts/listepublique.md) sur `GET /marketplace/:org/catalogue/v3/produits` : champ `univers` égal au code de premier niveau de la taxonomie (`data-model.md`, Univers et couleur d'accent, Univers), `null` sans rattachement ; `accroche` (`data-model.md`, Carte d'article.accroche) ; `avis` calculé sur les seuls avis publiés des SKU du produit, moyenne à un chiffre, `null` sans avis publié (`data-model.md`, Avis publiés d'un produit ; Carte d'article.avis) ; un avis non publié ne change rien ; aucun produit GTA ; champs existants inchangés. Les cas échouent avant T004 et T005.
- [X] T004 Dans `src/cataloguerecherche.ts`, faire rendre par `chercherParents` le code de l'univers de premier niveau (remontée des parents de `catalogue_taxonomie` de la branche depuis la famille du produit) et l'agrégat des avis publiés (`retours_clients`, `statut = 'publie'`, articles égaux aux SKU du parent) ; ajouter `univers` et `avis` au type du résultat, en gardant `accroche` déjà calculée (`data-model.md`, Carte d'article.univers, Carte d'article.avis, Carte d'article.accroche).
- [X] T005 Dans `src/cataloguepublic.ts`, ajouter `univers`, `accroche` et `avis` à chaque produit de la liste `${base}/produits`, `null` sans donnée, sans toucher aux autres champs ni au filtre `parBoutique(..., "GLOMARI")` ([contracts/listepublique.md](contracts/listepublique.md)) ; T003 passe.
- [X] T006 [P] Dans `public/marketplaces/recherche.js` (`rendrePageCatalogueV3`), reprendre `univers`, `avis` et `accroche` dans l'objet de carte : `accroche` remplace la marque quand elle existe (`data-model.md`, Carte d'article.accroche), `avis` tel quel ou `null` (`data-model.md`, Carte d'article.avis), `univers` tel quel (`data-model.md`, Carte d'article.univers).
- [X] T007 [P] Dans `public/marketplaces/marketplaces.js`, à la conversion des articles du catalogue classique en cartes (lignes de `article.vente`), reprendre `article.avis` (`data-model.md`, Carte d'article.avis) ; `univers` reste absent pour ce catalogue (couleur par défaut).
- [X] T008 Dans `public/marketplaces/marketplaces.js`, refaire `carte(offre)` selon [contracts/carte.md](contracts/carte.md) (Structure) : couche de lumière, haut avec catégorie et indicateur, scène avec halo, ondes et photo, nom et prix, courte description si présente, bas avec note si présente, « Détails » et « Ajouter » ; éléments décoratifs en `aria-hidden` ; carte annoncée par le nom de l'article ; attribut d'univers posé sur la carte (`data-model.md`, Carte d'article.titre, Carte d'article.prix, Carte d'article.accroche, Carte d'article.avis, Carte d'article.photo, Carte d'article.univers, Carte d'article.multiple). Le prix reste formaté par la fonction existante, jamais recalculé ; la note s'écrit « 4,3 ★ (12 avis) » ; la vitrine GTA (`formation`) et l'aperçu gardent la carte actuelle.
- [X] T009 Dans `public/marketplaces/marketplaces.css`, styler l'état de repos de la nouvelle carte (fond, bordure fine à la couleur d'accent par défaut, halo discret, textes coupés proprement, photo et vignette « Photo à venir ») et la grille : deux colonnes sur téléphone, une sous 340 pixels, davantage au-delà de 720 pixels (FR-013).

**Checkpoint**: la liste publique fournit tout le contenu, la carte de repos s'affiche avec les bonnes données ; les histoires peuvent commencer.

---

## Phase 3: User Story 1 - Découvrir un article sur une carte vivante (Priority: P1) 🎯 MVP

**Goal**: état actif au toucher et à la souris, effet discret en Essential et complet en Enhanced et Immersive, contenu exact de SMARTE.

**Independent Test**: sur un téléphone, toucher une carte, puis une autre, puis le vide ; à la souris en Immersive, survoler une carte ; comparer nom, prix et note avec SMARTE (quickstart.md, C1 à C3).

### Tests for User Story 1

- [ ] T010 [P] [US1] Créer `tests/parcours/cartes.spec.ts` (Playwright, `test.use({ reducedMotion: "no-preference" })`) avec C1 (toucher une carte, une autre, le vide : une seule carte active, retour au repos) et C3 (nom, prix TTC et note de trois cartes égaux à ceux lus dans SMARTE ; un article sans avis publié n'affiche aucune note), d'après [quickstart.md](quickstart.md).

### Implementation for User Story 1

- [ ] T011 [US1] Dans `public/marketplaces/cartes.js`, gérer l'état actif au toucher ([contracts/carte.md](contracts/carte.md), Interactions ; `data-model.md`, État d'une carte) : un toucher sur la carte hors boutons bascule l'état, désactive les autres ; un toucher hors des cartes les désactive toutes ; un glissement de défilement n'active rien ; le toucher n'incline jamais. Écoute déléguée sur la grille, qui survit au remplacement des cartes par la recherche.
- [ ] T012 [US1] Dans `public/marketplaces/cartes.js`, en modes Enhanced et Immersive seulement (`body[data-experience]`), pour un pointeur souris ou stylet et sans réduction des mouvements : inclinaison de 9 degrés au plus vers le pointeur et lumière qui suit, écrites au plus une fois par image, remises à zéro à la sortie et à l'annulation du pointeur (research.md, R3).
- [ ] T013 [US1] Dans `public/marketplaces/marketplaces.css`, styler l'état actif (survol, focus dans la carte, carte active) par mode ([contracts/carte.md](contracts/carte.md), États et modes ; research.md, R1) : Essential = bordure et lumière fortes, photo soulevée, sans inclinaison ni ondes ni indicateur animé ; Enhanced et Immersive = effet complet (inclinaison et lumière lues des valeurs écrites par T012, halo agrandi, ondes, indicateur animé) ; seules la transformation et l'opacité sont animées.
- [ ] T014 [US1] Vérifier dans `public/marketplaces/marketplaces.css` et `public/marketplaces/marketplaces.js` les cas limites de US1 : vignette « Photo à venir » avec halo, photo à fond plein soulevée sans déformation, nom ou description très longs coupés sans chevauchement, changement de mode pendant la visite appliqué sans recharger (spec.md, Edge Cases) ; T010 passe.

**Checkpoint**: US1 complète et testable seule.

---

## Phase 4: User Story 2 - Ajouter au panier depuis la carte (Priority: P1)

**Goal**: « Ajouter » met l'article dans le vrai panier, sans commande, sans changer l'état de la carte.

**Independent Test**: ajouter depuis une carte au repos puis active ; ouvrir le panier ; vérifier dans SMARTE qu'aucune commande n'existe (quickstart.md, C4).

### Tests for User Story 2

- [ ] T015 [P] [US2] Ajouter à `tests/parcours/cartes.spec.ts` le scénario C4 : ajout depuis une carte au repos puis depuis une carte active, compteur du panier et message « Produit ajouté au panier » annoncé, aucune commande en ligne créée dans SMARTE, état de la carte inchangé ; article à plusieurs SKU : « Détails » à la place de l'ajout direct.

### Implementation for User Story 2

- [ ] T016 [US2] Dans `public/marketplaces/cartes.js`, ignorer pour la bascule d'état tout toucher ou clic parti d'un bouton de la carte, pour que « Ajouter » et « Détails » gardent leur seul rôle ([contracts/carte.md](contracts/carte.md), Interactions).
- [ ] T017 [US2] Dans `public/marketplaces/marketplaces.js` (`carte`, `boutonSelectionOffre`), garder l'ajout par `choisir(offre)` et ses limites de panier, l'annonce existante et les règles actuelles de disponibilité (bouton désactivé ou remplacé, raison en clair) ; donner au bouton d'ajout la couleur d'accent de la carte (`data-model.md`, Carte d'article.id, Carte d'article.multiple) ; T015 passe.

**Checkpoint**: US1 et US2 fonctionnent chacune.

---

## Phase 5: User Story 3 - Utiliser les cartes sans souris ni animation (Priority: P2)

**Goal**: clavier, lecteurs d'écran, mouvements réduits et réseau lent.

**Independent Test**: parcours au seul clavier, puis avec « réduire les animations » dans chaque mode, puis sur un réseau lent (quickstart.md, C5, C6, C9).

### Tests for User Story 3

- [ ] T018 [P] [US3] Ajouter à `tests/parcours/cartes.spec.ts` : C5 (Tab jusqu'à une carte, focus visible, Entrée l'active, Tab atteint « Ajouter », Échap la referme) ; C6 avec `reducedMotion: "reduce"` puis avec le bouton « mouvement » de la vitrine, dans chaque mode (aucune transformation calculée sur la carte active, bordure renforcée) ; C9 (écran de 320 pixels : une colonne) ; contrôle d'accessibilité automatique sans violation grave sur la grille.

### Implementation for User Story 3

- [ ] T019 [US3] Dans `public/marketplaces/marketplaces.js` et `public/marketplaces/cartes.js`, rendre la carte focalisable avec un repère visible ; Entrée ou Espace sur la carte basculent l'état actif, Échap le retire ; le focus sur un bouton de la carte la rend active ([contracts/carte.md](contracts/carte.md), Interactions ; `data-model.md`, État d'une carte).
- [ ] T020 [US3] Dans `public/marketplaces/marketplaces.css`, faire primer la réduction des mouvements sur tous les modes (préférence du système et classe `still` posée par le bouton « mouvement ») : ni inclinaison, ni soulèvement animé, ni ondes, ni indicateur ; état actif visible par la bordure et la lumière (FR-006).
- [ ] T021 [US3] Dans `public/marketplaces/cartes.js`, ne pas animer les cartes hors de l'écran (observation de visibilité) et n'activer ondes et indicateur que sur la carte active ; vérifier que le texte et le prix s'affichent avant la photo (chargement différé gardé) et que le défilement n'est pas gêné (research.md, R8) ; T018 passe.

**Checkpoint**: US1 à US3 fonctionnent chacune.

---

## Phase 6: User Story 4 - Une couleur par univers (Priority: P3)

**Goal**: chaque univers porte sa couleur d'accent, lisible.

**Independent Test**: deux articles d'univers différents portent deux accents différents, textes lisibles (quickstart.md, C7).

### Tests for User Story 4

- [ ] T022 [P] [US4] Ajouter à `tests/parcours/cartes.spec.ts` le scénario C7 : deux articles de démonstration d'univers différents (par exemple ELM et TEL) ont des couleurs de bordure différentes ; un article sans univers prend l'orange `#F4A327` ; aucune violation de contraste sur le bouton d'ajout.

### Implementation for User Story 4

- [ ] T023 [US4] Dans `public/marketplaces/marketplaces.css`, définir la couleur d'accent et la couleur du texte du bouton pour chaque code d'univers de research.md, R6 (`data-model.md`, Univers et couleur d'accent, Couleur d'accent), appliquées à la bordure, à l'ombre, au halo et au bouton d'ajout, avec l'orange par défaut ; rapport de contraste d'au moins 4,5:1 sur le bouton.
- [ ] T024 [US4] Dans les données de la vitrine de démonstration (`npm run apercu:vitrines`, `scripts/apercu.ts` ou ses lots fictifs), s'assurer qu'au moins deux univers et un article avec avis publiés existent, pour C3 et C7 ; T022 passe.

**Checkpoint**: toutes les histoires fonctionnent chacune.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T025 [P] Mesurer C11 (profil mobile, 4G lente) sur la liste du catalogue avant et après : contenu principal en moins de 2,5 s, au plus 30 Ko compressés ajoutés par `cartes.js` et les styles des cartes ; consigner les chiffres dans `docs/Immersive commerce/Performance report.md`.
- [ ] T026 [P] Vérifier C10 : la vitrine GTA (`public/marketplaces/gta.html`) garde ses cartes de cours et ne charge pas `cartes.js` ; ajouter ce contrôle à `tests/parcours/cartes.spec.ts`.
- [ ] T027 [P] Mettre à jour `specs/010-glomari-catalogue-experience/contracts/cataloguepublic.md` avec les champs `univers`, `accroche` et `avis` (renvoi à [contracts/listepublique.md](contracts/listepublique.md)).
- [ ] T028 Lancer les vérifications de CLAUDE.md (`npx tsc --noEmit`, `npm test` avec le rôle restreint, `npm run test:parcours`), cocher les tâches dans `specs/011-cartes-produits-interactives/tasks.md`, ouvrir la demande de fusion de `011-cartes-produits-interactives` après la n° 22, contrôles GitHub au vert.
- [ ] T029 Dérouler avec Achille les scénarios C1 à C11 de [quickstart.md](quickstart.md) sur un téléphone Android et un iPhone, données fictives ; faire valider la table des couleurs d'univers (research.md, R6) et reporter ses choix dans `public/marketplaces/marketplaces.css`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** : dépend de la demande n° 22 (T001).
- **Foundational (Phase 2)** : après la phase 1 ; bloque toutes les histoires.
- **US1 (Phase 3)** puis **US2 (Phase 4)** : US2 réutilise le script de US1 (T016 complète T011) ; elles se testent séparément.
- **US3 (Phase 5)** : après US1 (clavier et réduction des mouvements portent sur l'état actif).
- **US4 (Phase 6)** : après la phase 2 seulement ; peut avancer en parallèle de US1 à US3.
- **Polish (Phase 7)** : après les histoires retenues.

### Within Each Phase

- Les tests (T003, T010, T015, T018, T022) s'écrivent d'abord et échouent avant leur implémentation.
- T004 avant T005 ; T005 avant T006 ; T008 avant T009 et avant toute histoire.
- `cartes.js` est modifié par T011, T012, T016, T019 et T021 : à faire dans cet ordre.
- `marketplaces.css` est modifié par T009, T013, T020 et T023 : à faire dans cet ordre.

### Parallel Opportunities

- Phase 2 : T003 en parallèle de T006 et T007 (fichiers différents) ; T006 et T007 ensemble.
- Tests des histoires (T010, T015, T018, T022) : même fichier, donc à la suite, mais chacun en parallèle de l'implémentation des autres histoires.
- US4 (T022 à T024) en parallèle de US2 et US3.
- Phase 7 : T025, T026 et T027 ensemble.

## Parallel Example: Phase 2

```text
T003 Tests de la liste publique dans tests/cataloguerecherche.test.ts
T006 Reprise des champs dans public/marketplaces/recherche.js
T007 Reprise de la note dans public/marketplaces/marketplaces.js (conversion du catalogue classique)
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 puis phase 2 (contenu exact et carte de repos).
2. Phase 3 (US1) : carte vivante au toucher et à la souris.
3. **Arrêt et vérification** : C1 à C3 ; démonstration à Achille sur téléphone.

### Incremental Delivery

1. US1 : la carte attire et informe (MVP).
2. US2 : l'ajout au panier depuis la carte, sans gêne de l'effet.
3. US3 : clavier, mouvements réduits, réseaux lents.
4. US4 : couleurs d'univers, après validation de la table par Achille.

Chaque étape se livre par une demande de fusion, contrôles GitHub au vert.
