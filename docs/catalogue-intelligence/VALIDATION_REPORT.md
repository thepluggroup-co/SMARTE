# Validation initiale du catalogue GLOMARI

| Périmètre | Résultat vérifié à cette étape |
| --- | --- |
| Taxonomie | 9 univers et 129 familles. |
| Dossier sourcé | 1 parent Galaxy A07 et 2 configurations identifiées sur les fiches constructeur. Le lot a été appliqué en brouillon dans la base jetable et exporté par API. |
| Extension du sourçage | 8 parents supplémentaires et 8 lignes de variante dans les autres univers. Les deux lots sont importés et rejoués sans erreur. |
| Autorisation commerciale du dossier fabricant | Les preuves de fournisseur, de prix, de remise et de liaison ERP restent à obtenir. |
| Publication de recette | Une fiche liée à un SKU fictif avec preuves de recette a traversé les transitions jusqu’à la publication et au retrait. Une commande antérieure est restée consultable. |
| Concurrence et reprise | Le rejeu a rendu le même reçu d’import. L’annulation a restauré le lot sans conflit et a protégé une modification postérieure. |

La cible demeure 300 parents distincts dans chacun des neuf univers. Les identités de démonstration et les jeux de charge restent identifiés dans les rapports correspondants.

| Univers | Parents documentés | Écart au seuil de 300 | Prêts à vendre dans ce lot |
| --- | ---: | ---: | ---: |
| Électroménagers | 1 | 299 | 0 |
| Accessoires et décoration | 1 | 299 | 0 |
| Ameublement | 1 | 299 | 0 |
| Habillement et accessoires | 1 | 299 | 0 |
| Informatique | 1 | 299 | 0 |
| Cuisine | 1 | 299 | 0 |
| Téléphonie | 1 | 299 | 0 |
| Alimentation | 1 | 299 | 0 |
| Autres produits | 1 | 299 | 0 |
| Total | 9 | 2 691 | 0 |

Le rapprochement retrouve neuf parents en brouillon, dix lignes de variante et zéro offre autorisée à la vente. Les deux configurations Samsung appartiennent au même parent. Deux lignes de variante utilisent un code de travail et attendent la référence commerciale exacte. Les prix, stocks et données de demande attendent les observations et données approuvées. [Sources](DATA_SOURCES.md) · [Prix](PRICING_STRATEGY.md) · [Rapprochement exporté](../../integrations/glomari/catalogue/exports/catalogue-validation-report.json)

## Qualité et parcours

Le tableau de qualité peut être filtré par univers. Son score ventile l’identification, le classement, la présentation, les attributs, les preuves et les médias. La préparation tient compte des preuves manquantes et de la disponibilité. Un dossier sans données de tendance étayées conserve le statut « potentielle ». [Calcul des indicateurs](../../src/catalogueindicateurs.ts) · [Méthode de tendance](../../src/cataloguetendances.ts)

La recette AIDA-SF couvre la consultation autorisée et le refus par rôle, ainsi que la provenance des commandes, paiements confirmés et remises. Les achats répétés, avantages accordés et mesures d’audience terrain demandent encore une définition et des données approuvées. [Tableau des étapes](../immersive-commerce/AIDA_SF_ARCHITECTURE.md)
