# Performances GLOMARI V3

## Catalogue sous charge en local

Recette du 2 décembre 2026 sur Windows, Node.js 24.19 et PostgreSQL 16.15 sur la même machine. Le banc crée des parents et des SKU fictifs dans une base jetable. Il mesure cinq premières pages par palier avec injection HTTP Fastify. Chaque page contient au plus 24 parents. Les pages suivantes sont exercées séparément et contrôlées contre les doublons.

| Parents fictifs | Première requête (ms) | p50 (ms) | p95 (ms) | Plus grande réponse JSON (octets) |
| ---: | ---: | ---: | ---: | ---: |
| 2 700 | 324 | 280 | 364 | 6 366 |
| 10 000 | 1 095 | 1 081 | 1 682 | 6 382 |
| 50 000 | 2 783 | 2 481 | 4 793 | 6 405 |
| 100 000 | 3 950 | 3 950 | 6 558 | 6 406 |

Le palier précédent à 100 000 atteignait 38 839 ms au p95. La requête compare désormais les prix TTC avec les promotions et les paliers à l’unité en SQL, avant d’hydrater la page. Les cinq observations par volume donnent un premier ordre de grandeur. Le p95 correspond à la plus grande observation. La première requête est relevée après insertion de chaque palier, avec PostgreSQL déjà ouvert. Les requêtes suivantes bénéficient de ce premier passage. Les octets correspondent au JSON avant compression. Le banc relève les lignes renvoyées à chaque page, tandis que les lignes parcourues par l’exécuteur PostgreSQL restent à profiler séparément.

```powershell
$env:TEST_ADMIN_URL = 'postgres://erp_proprio@127.0.0.1:55469/postgres'
$env:SMARTE_SUITE_TEST = 'chargev3'
$env:SMARTE_CATALOGUE_CHARGE = '1'
npm.cmd test -- tests/cataloguecharge.test.ts
```

## Premier relevé mobile en laboratoire

Chrome, fenêtre 390 × 844, mouvement réduit, CPU ralenti quatre fois, latence simulée 150 ms et débit descendant 1,6 Mbit/s. Sur deux essais de l’accueil avec audit automatique, le LCP a atteint 2 732 puis 2 520 ms et le CLS 0,0035 dans les deux cas.

Quatre passages distincts avec émulation tactile mobile et cache navigateur désactivé ont exercé la recherche, l’ouverture de la fiche, l’ajout au panier et la consultation du panier. Dix interactions ont été mesurées dans chaque passage avec l’API Event Timing. La valeur INP de laboratoire correspond à l’interaction la plus lente de chaque passage court.

| Mesure | Passage 1 | Passage 2 | Passage 3 | Passage 4 | p75 de ce banc |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| LCP (ms) | 1 944 | 1 912 | 1 888 | 1 908 | 1 912 |
| INP de laboratoire (ms) | 360 | 160 | 160 | 168 | 168 |
| CLS | 0 | 0 | 0 | 0,0182 | 0 |

Un passage dépasse 200 ms pour l’interaction et le premier audit dépasse 2,5 s pour le LCP. Le p75 sur quatre passages décrit ce banc local. Les mesures terrain au 75e percentile, la couverture des autres pages critiques et les contrôles sur appareils réels restent ouverts.


## Cartes produits interactives (specs/011, 6 décembre 2026)

Poids ajouté à la vitrine GLOMARI, compressé (gzip) : `cartes.js` 1,7 Ko, styles des cartes 2,6 Ko, carte de `marketplaces.js` 0,6 Ko, soit environ 5 Ko pour un budget de 30 Ko (SC-002). Aucun script ni style n'est chargé avant le contenu : `cartes.js` est en `defer`, après `marketplaces.js`. Seules la transformation et l'opacité sont animées, sur la seule carte active ; une carte qui sort de l'écran revient au repos.

Mesure Lighthouse du contenu principal (profil mobile) : non refaite sur le poste le 6 décembre, le réseau ne permettant pas de télécharger l'outil. À relever en recette avec les scénarios C11 et SC-003 sur un Android d'entrée de gamme.

Correction relevée au passage : la liste « Univers ou famille » des filtres V3 élargissait la page d'un téléphone (459 pixels pour un écran de 412) ; elle est désormais bornée à la largeur de l'écran.
