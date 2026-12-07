# Contrat de lecture du catalogue GLOMARI

Les routes V3 ci-dessous sont à créer. Les lectures et commandes historiques conservent leurs chemins et leurs schémas pendant la transition. Toutes les lectures V3 passent par le canal GLOMARI actif de l’organisation, avec limites de débit et validation d’entrée. Les prix sont TTC en XAF entiers.

## Lectures V3

Préfixe `/marketplace/:org/catalogue/v3`. `:org` est l’UUID canonique résolu par `GET /marketplaces/contexte`. Une boutique inconnue, non autorisée ou fermée retourne `404 introuvable`.

| Route | Entrée | Sortie |
| --- | --- | --- |
| `GET /taxonomie` | Facultatif `parent` pour limiter à un niveau | Nœuds navigables, avec `id`, `code`, `slug`, `nom`, `parentId`, libellés et filtres de famille affichables. |
| `GET /produits` | `q`, `categorie`, `marque`, `usage`, attributs autorisés, `prixMin`, `prixMax`, `lieu`, `disponible`, `tri`, `curseur`, `limite` | Liste paginée par parent, prix TTC de référence parmi les SKU correspondants, médias de carte autorisés et `curseurSuivant` nullable. |
| `GET /produits/:slug` | Slug publié et lieu facultatif | Fiche publique, fil d’Ariane, variantes achetables, attributs typés, médias, garanties et données publiques prouvées, compléments et alternatives avec motif. |
| `POST /references` | Corps `skuIds` contenant 1 à 50 UUID uniques | Résout les SKU éligibles pour liens UUID, paniers et favoris indépendamment de la page, avec liste des références indisponibles sans autre détail. Cette lecture ne réserve rien. |
| `GET /suggestions` | `q`, `limite` bornée à 10 | Suggestions déterministes et bornées par termes, catégories et produits visibles. |
| `GET /collections/:slug` | Slug publié | Contenu de la collection et lien vers la lecture paginée correspondante. |

### Recherche et projection

- Page de 24 parents par défaut, maximum 60. Requête de 160 caractères maximum. Les identifiants et le catalogue d’attributs disponibles bornent les filtres. `disponible=true` exige un lieu actif du canal.
- `tri` vaut `pertinence`, `prix_asc`, `prix_desc` ou `nom`. Comparer des SKU du même parent qui satisfont les filtres. Le prix affiché et le prix du tri sont le minimum TTC des mêmes variantes éligibles. Une borne exprimée dans la requête se combine avec les bornes explicites. Un plafond strict exclut sa valeur exacte.
- Curseur opaque, lié à l’organisation, au tri, aux filtres, au dernier critère de tri et à l’identifiant stable. Si le contexte tarifaire a changé et rend le curseur invalide, retourner `409 curseur_perime`. La vitrine reprend à la première page en conservant les filtres. Une page vide valide garde une réponse avec `produits: []`.
- La carte expose `id`, `slug`, `nom`, `categorie`, `marque` lorsqu’elle est publique, `prixMinTtc`, `devise`, `skuIds` utiles à la résolution et la vignette autorisée. Elle expose aussi `univers` (code de premier niveau de la taxonomie), `accroche` (description publiée) et `avis` (moyenne et nombre des avis publiés), `null` sans donnée : voir [specs/011, liste publique](<../../011-cartes-produits-interactives/contracts/listepublique.md>). Pour un parent à nombreuses variantes, renvoyer une sélection représentative et charger la liste dans le détail. Un prix « à partir de » indique qu’il existe plusieurs tarifs ; le panier se rapporte toujours à un SKU.
- Les projections sont des listes fermées de champs. Les données d’achat, marges, preuves internes, coordonnées et quantités détaillées restent hors de l’interface publique. Une référence retirée ou non publiée apparaît comme indisponible ou introuvable, y compris par média, avis, recherche, recommandation et détail. Les données de démonstration ne sont servies que dans leur mode dédié.
- Publicité et référencement utilisent une page HTML canonique `/marketplaces/glomari/produits/:slug` et un sitemap réservé aux fiches publiées de la boutique configurée. Les URL historiques `/marketplaces/glomari.html?produit=<uuid>` restent résolues. Une fiche retirée sort du sitemap et répond introuvable. Une redirection de slug ne doit jamais exposer le suivi ni l’identifiant de session.

## Routes et événements existants à préserver

| Interface | Engagement de la conception V3 |
| --- | --- |
| `GET /marketplace/:org/catalogue` | Conserver la réponse et le plafond historiques. Appliquer la garde de publication de la boutique lors de sa bascule vers V3. Les clients historiques sont testés avec la cohorte conservée. |
| `GET /marketplace/:org/disponibilite` et `/zones` | Réutiliser l’état par SKU et lieu et les règles de livraison existantes. Les consultations en lot restent bornées. |
| `GET /marketplace/:org/produits/:id/photos/:position` et `/avis` | Tester les contrôles de publication et de droits, avec révision et ETag pour les médias lorsque pertinent. |
| Événement `catalogue.article_modifie` | Conserver le type et l’identifiant existants. Émettre dans la transaction sur les mutations qui changent la projection, y compris retrait ou expiration gérée. Les consommateurs font un rejeu idempotent. |
| Événement `stock.disponibilite_modifiee` | Garder le mécanisme actuel. L’événement invalide un cache et la commande relit le stock. |

Suivre les codes JSON SMARTE. Les paramètres invalides renvoient `400`. Les curseurs périmés et changements concurrents renvoient `409`. Les lectures limitées renvoient `429`. Les projections de test et personnalisées demandent `no-store`. Chaque cache public autorisé est cloisonné par boutique et langue et exclut les tokens.

## Comparaison et recommandations

Le corps `comparaison: true` dans `POST /marketplace/:org/catalogue/v3/references` ajoute `comparaison.famille` et les `criteres` à chaque SKU disponible. Chaque critère porte le nom, l’unité et la valeur. Une valeur absente ou incompatible avec la définition est renvoyée à `null`. Les attributs privés et les critères explicitement exclus restent hors du comparateur. Le prix TTC garde l’unité de vente SMARTE.

Les recommandations d’une fiche portent le type, le motif et la référence active. Une relation structurée peut être liée à un SKU source et à un SKU cible. Le client sélectionne les relations correspondant à sa variante. La vitrine retire la relation à l’expiration de sa preuve ou au retrait de la cible. Les associations historiques restent consultables comme liens génériques.
