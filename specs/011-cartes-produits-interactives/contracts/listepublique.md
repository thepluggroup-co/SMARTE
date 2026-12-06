# Contrat : liste publique du catalogue V3

`GET /marketplace/:org/catalogue/v3/produits` (src/cataloguepublic.ts, contrat de départ : `specs/010-glomari-catalogue-experience/contracts/cataloguepublic.md`). Filtres, pagination, débit et en-têtes inchangés ; boutique GLOMARI seulement (`parBoutique(..., "GLOMARI")`).

## Champs ajoutés à chaque produit

| Champ | Type | Contenu |
| --- | --- | --- |
| `univers` | chaîne ou `null` | code de l'univers de premier niveau de la taxonomie GLOMARI (`ELM`, `CUI`, `TEL`, `INF`, `AMB`, `DEC`, `HAB`, `ALI`, `AUT`) ; `null` si le produit n'est rattaché à aucun univers |
| `accroche` | chaîne ou `null` | description publiée de la fiche, sinon description de l'article ; jamais le coût, la marge ni le fournisseur |
| `avis` | objet ou `null` | `{ "moyenne": 4.3, "nombre": 12 }` sur les avis publiés des SKU du produit ; `null` sans avis publié |

## Exemple

```json
{
  "produits": [
    {
      "id": "…", "slug": "refrigerateur-combine-300l", "nom": "Réfrigérateur combiné 300 L", "marque": "…",
      "categorie": "ELM-FRO", "prixMinTtc": 245000, "devise": "XAF", "skuIds": ["…"], "photo": "/marketplace/…/photos/1?branche=GLOMARI&v=…",
      "univers": "ELM", "accroche": "Un espace réfrigéré et un compartiment surgelés.", "avis": null
    }
  ],
  "curseurSuivant": null
}
```

## Garanties

- Un avis non publié ne compte jamais.
- Aucun champ n'est inventé : sans donnée, le champ vaut `null`.
- Les champs existants gardent leur nom et leur sens ; les clients actuels de la liste n'ont rien à changer.
