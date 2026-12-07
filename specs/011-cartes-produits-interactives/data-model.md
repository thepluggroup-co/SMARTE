# Modèle de données : cartes produits interactives

Aucune table nouvelle. Les données viennent des tables existantes de SMARTE ; l'état d'une carte vit dans la page.

## Carte d'article

Présentation d'un produit publié de la branche GLOMARI dans la grille de la vitrine.

| Champ | Source | Règle |
| --- | --- | --- |
| `id` | premier SKU du produit (V3) ou article (catalogue classique) | identifiant ajouté au panier |
| `titre` | nom publié de la fiche, sinon nom de l'article | texte coupé proprement s'il est long |
| `prix` | prix TTC minimal calculé par SMARTE, FCFA entier | jamais calculé ni arrondi par la vitrine |
| `accroche` | description publiée de la fiche (V3), texte de vente publié ou accroche (classique) | absente : la ligne n'est pas affichée |
| `avis` | moyenne (un chiffre après la virgule) et nombre des avis publiés | `null` : aucune note ni étoile |
| `photo` | adresse de la première photo publiée | absente : vignette « Photo à venir » |
| `univers` | code de l'univers de premier niveau (V3) | absent ou inconnu : couleur par défaut |
| `multiple` | le produit a plusieurs SKU | le bouton d'ajout direct est remplacé par « Détails », comme aujourd'hui |

## Univers et couleur d'accent

- **Univers** : nœud de premier niveau de la taxonomie GLOMARI (`catalogue_taxonomie`, `parent` nul) : ELM, CUI, TEL, INF, AMB, DEC, HAB, ALI, AUT.
- **Couleur d'accent** : une par univers (research.md, R6), plus la couleur par défaut. Elle porte une couleur de texte lisible pour le bouton d'ajout.

## État d'une carte

```text
repos ──(toucher, Entrée ou Espace, focus sur un de ses boutons, survol à la souris)──► actif
actif ──(toucher ailleurs, Échap, toucher sur la carte, perte du focus et du survol)──► repos
```

- Une seule carte active à la fois par page.
- L'état n'est jamais enregistré ni envoyé.
- Mouvements réduits : l'état existe, sans mouvement (bordure et lumière seulement).

## Avis publiés d'un produit (lecture)

- Avis de `retours_clients` avec `statut = 'publie'` dont l'article est l'un des SKU du produit.
- Moyenne arrondie à un chiffre après la virgule, nombre entier ; aucun avis non publié, aucun nom de client.
