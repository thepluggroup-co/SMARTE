# Contrat d'écran : carte d'article de la vitrine GLOMARI

S'applique aux grilles de `public/marketplaces/glomari.html` (accueil, catalogue, résultats de recherche). La vitrine GTA n'est pas concernée.

## Structure

```text
article.card  (focus clavier possible, annoncé par le nom de l'article, couleur d'univers)
├── couche de lumière          (décorative, masquée aux lecteurs d'écran)
├── haut : catégorie · indicateur animé (décoratif)
├── scène : halo · ondes (décoratifs) · photo soulevable
├── nom · prix TTC en FCFA
├── courte description          (si présente)
└── bas : note et nombre d'avis (si présents) · Détails · Ajouter
```

## États et modes

| | Essential | Enhanced, Immersive | Mouvements réduits |
| --- | --- | --- | --- |
| Repos | carte sobre, bordure à l'accent | idem, halo visible | idem Essential |
| Actif | bordure et lumière fortes, photo soulevée | effet complet (inclinaison souris, lumière qui suit, photo soulevée, halo agrandi, ondes, indicateur) | bordure et lumière fortes, aucun mouvement |

## Interactions

| Geste | Effet |
| --- | --- |
| Souris sur la carte (Enhanced, Immersive) | inclinaison de 9 degrés au plus et lumière qui suit le pointeur ; retour en place à la sortie |
| Survol à la souris (tous modes) | carte active tant que le pointeur est dessus |
| Toucher sur la carte, hors boutons | bascule l'état actif ; les autres cartes reviennent au repos |
| Toucher hors des cartes | toutes les cartes au repos |
| Glissement (défilement) | rien |
| Tabulation | focus visible sur la carte puis sur ses boutons ; le focus sur un bouton rend la carte active |
| Entrée ou Espace sur la carte | bascule l'état actif |
| Échap | carte au repos |
| « Ajouter » | article ajouté au panier de la vitrine, compteur mis à jour, message « Produit ajouté au panier » annoncé ; aucune commande créée ; l'état de la carte ne change pas |
| « Détails » | fiche de l'article, comme aujourd'hui |

## Règles

- Une seule carte active par page.
- Les éléments décoratifs ne sont jamais annoncés.
- Aucune animation sur une carte hors de l'écran.
- Deux colonnes sur téléphone, une sous 340 pixels, davantage au-delà de 720 pixels.
