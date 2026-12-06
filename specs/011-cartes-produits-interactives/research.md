# Recherche : cartes produits interactives

Décisions prises pour le plan. Aucun point « à clarifier » ne reste ouvert.

## R1 · Effet par mode d'expérience

- **Décision** : choix d'Achille du 5 décembre 2026.

  | Mode | Repos | Actif |
  | --- | --- | --- |
  | Essential (par défaut) | carte sobre, bordure fine à la couleur d'accent | bordure et lumière plus fortes, article soulevé (sans inclinaison, sans ondes ni indicateur animé) |
  | Enhanced et Immersive | idem, avec le halo visible | effet complet : inclinaison vers la souris, lumière qui suit le pointeur, article soulevé, halo agrandi, ondes, indicateur animé |
  | Mouvements réduits (réglage du système ou bouton « mouvement » de la vitrine) | idem Essential | bordure et lumière seulement, aucun mouvement |

- **Raison** : tout le monde voit un effet dès l'arrivée ; l'effet complet, plus coûteux, reste un choix du visiteur.
- **Écarté** : l'effet réservé à Enhanced et Immersive (presque personne ne le verrait), l'effet complet partout (plus lourd, Essential perd sa sobriété).

## R2 · Où vit l'effet

- **Décision** : les états repos et actif, les modes et la réduction des mouvements sont dans `public/marketplaces/marketplaces.css`, sélectionnés par les marques déjà posées par la vitrine (`body[data-experience]`, `html.still`, préférence système). Le comportement (toucher, clavier, souris, pause hors écran) est dans un nouveau `public/marketplaces/cartes.js`, chargé en `defer` par `glomari.html` seulement.
- **Raison** : la feuille de style suffit pour l'essentiel de l'effet et ne coûte rien au démarrage ; le script reste petit et mesurable ; GTA n'en hérite pas.
- **Écarté** : le module d'animations `dispatch/experience.js`, réservé aux fenêtres de fiche et bien plus lourd ; une bibliothèque d'animation (aucune n'est utilisée dans `public/`).

## R3 · Inclinaison et lumière qui suit la souris

- **Décision** : seulement en Enhanced et Immersive, pour un pointeur de type souris ou stylet, sans réduction des mouvements. Le script lit la position du pointeur, calcule l'angle (au plus 9 degrés sur chaque axe, comme la maquette) et la position de la lumière, et les écrit au plus une fois par image. Le toucher ne déclenche jamais l'inclinaison.
- **Raison** : sur un téléphone, l'inclinaison au doigt gêne le défilement ; une écriture par image évite les saccades.
- **Écarté** : l'inclinaison au gyroscope (demande une autorisation sur iPhone, coûte de la batterie).

## R4 · Toucher, clavier et carte active unique

- **Décision** : un toucher sur la carte, hors boutons, bascule son état actif et désactive les autres ; un toucher hors des cartes les désactive toutes. Un glissement (défilement) n'active rien. La carte reçoit le focus au clavier ; Entrée ou Espace basculent l'état actif, Échap le retire ; le focus sur un bouton de la carte rend aussi la carte active.
- **Raison** : comportement de la maquette, adapté à la vitrine (boutons « Détails » et « Ajouter » qui gardent leur rôle).

## R5 · Contenu de la carte, sans rien inventer

- **Décision** : la liste publique du catalogue V3 (`GET /marketplace/:org/catalogue/v3/produits`) ajoute à chaque produit `univers` (code de l'univers de premier niveau, par exemple `ELM`), `accroche` (description publiée de la fiche, déjà calculée par la recherche) et `avis` (moyenne arrondie à un chiffre et nombre des avis **publiés** de ses SKU, ou `null`). La carte V3 prend l'accroche au lieu de la marque, et n'affiche la note que si `avis` n'est pas nul. Le catalogue classique fournit déjà `vente` et `avis`.
- **Raison** : FR-008 interdit toute donnée fictive ; la carte V3 n'avait ni note ni description.
- **Écarté** : une seconde requête par carte (trop de requêtes sur une grille de 24 cartes en 3G).

## R6 · Couleurs d'accent des univers

- **Décision** : une couleur d'accent par code d'univers de la taxonomie GLOMARI, définie dans la feuille de style à partir de la charte (indigo `#2B0185`, violet `#6F2F9F`, orange `#F4A327`) et de leurs nuances. Proposition, à valider par Achille en recette :

  | Univers | Code | Accent proposé |
  | --- | --- | --- |
  | Électroménagers | ELM | orange `#F4A327` |
  | Cuisine | CUI | orange foncé `#D9831A` |
  | Téléphonie | TEL | violet `#6F2F9F` |
  | Informatique | INF | indigo clair `#5B3FD1` |
  | Ameublement | AMB | brun `#9A5418` (texte blanc) |
  | Accessoires et décoration | DEC | violet moyen `#8A4DBA` (texte blanc) |
  | Habillement et accessoires | HAB | prune `#8E3A86` |
  | Alimentation | ALI | orange doux `#E6A04A` |
  | Autres produits, univers inconnu, catalogue classique | AUT | orange `#F4A327` (défaut) |

- **Contraste** : `#B8661F` et `#9A5CC9`, proposés d'abord, n'atteignaient 4,5:1 ni avec le blanc ni avec l'indigo ; ils sont remplacés par `#9A5418` et `#8A4DBA`. Texte indigo sur ELM, CUI, ALI et l'orange par défaut ; texte blanc sur TEL, INF, AMB, DEC et HAB.
- **Règle** : l'accent colore la bordure, l'ombre, le halo et le fond du bouton d'ajout ; le texte du bouton prend l'indigo (accents clairs) ou le blanc (accents foncés), avec un rapport d'au moins 4,5:1 vérifié par le contrôle automatique d'accessibilité.
- **Écarté** : une couleur par article (aucune donnée fiable dans SMARTE).

## R7 · Photos

- **Décision** : la carte garde la photo de la vitrine actuelle (première photo publiée, chargement différé, vignette « Photo à venir » sinon). Le soulèvement s'applique au cadre de la photo ; une photo détourée rend mieux, sans être exigée.
- **Raison** : aucune donnée « photo détourée » n'existe dans SMARTE ; GLOMARI en fournira au fil de l'eau.

## R8 · Coût sur réseau mobile et appareils modestes

- **Décision** : aucun script ni style chargé avant le contenu ; les ondes et l'indicateur ne tournent que sur la carte active ; les cartes hors de l'écran ne sont pas animées (observation de visibilité dans `cartes.js`) ; propriétés animées limitées à la transformation et à l'opacité. Budget vérifié en recette : au plus 30 Ko compressés ajoutés.
- **Raison** : SC-002 et SC-003 ; le rapport de performance de la demande n° 22 relève déjà des dépassements à ne pas aggraver.
