# Dictionnaire du lot catalogue

| Objet | Champs utilisés |
| --- | --- |
| Manifeste | Version du schéma, origine et liste des fiches. |
| Parent | Clé stable, slug, nom, famille, marque, modèle, description, usages, relations et état de démonstration sur décision explicite. |
| SKU | Code, attributs, GTIN facultatif et identifiant de produit ERP facultatif à l’import. La publication relit l’identifiant dans la même branche et vérifie le code. |
| Preuve | Type, référence, date de constat et expiration facultative. La publication exige identité, prix, fournisseur et remise. Elle demande des attestations supplémentaires pour les données alimentaires et les GTIN applicables. |
| État | Démonstration, brouillon, non vérifié, vérifié, approuvé, publié ou archivé. |
| Reçu | Identifiant du lot, empreinte, diagnostics, révisions et compteurs de parents et variantes. |

Le [modèle détaillé](../../specs/010-glomari-catalogue-experience/data-model.md) présente les règles et objets de la version complète.

## Dimensions Studio

La colonne facultative `Dimensions JSON` et le champ `variante.dimensions` attendent trois entiers positifs `largeurMm`, `profondeurMm` et `hauteurMm`, ainsi que `preuve`, la référence d’une entrée `dimensions` du même dossier. La projection publique relit ces mesures dans la révision publiée avec sa preuve en cours de validité. La référence interne de cette preuve reste dans les exports habilités.

## Comparaison et relations produit

Une définition d’attribut peut désactiver `comparable` pour exclure du comparateur une caractéristique qui reste publique sur la fiche. L’unité, le type et la cardinalité d’une valeur déjà publiée doivent être préservés lors de la mise à jour de sa définition. Pour changer ces caractéristiques, republier les valeurs avec une nouvelle définition.

Une entrée structurée de `relations` contient `cible`, `type`, `justification` et `preuve`. Le type accepte `complement`, `alternative` ou `compatibilite`. Le champ `cible` contient la clé du parent. `skuSource` et `skuCible` désignent, si renseignés, les codes des variantes concernées. `preuve` reprend la référence d’une preuve de type `relation` du dossier source. La justification est visible sur la fiche et doit être rédigée pour le public. La preuve figure dans l’export de gestion.
