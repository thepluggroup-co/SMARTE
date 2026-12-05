# Tests du catalogue GLOMARI V3

## État de départ

Le 2 décembre 2026, la vérification TypeScript et 30 tests ciblés répartis dans sept fichiers ont réussi sur PostgreSQL 16.15. La base `erp_test` est créée sur une instance locale jetable. Le rôle `erp_proprio` prépare le schéma et les tests utilisent `erp_app` pour les opérations métier.

```powershell
npm.cmd run verifier-types
npm.cmd test -- tests/canalcatalogue.test.ts tests/canalcommandes.test.ts tests/commandesglomari.test.ts tests/canalevenements.test.ts tests/articles.test.ts tests/avisproduits.test.ts tests/pedagogie.test.ts
```

La suite couvre notamment l’affichage du prix TTC, le cloisonnement, les événements, l’idempotence de la commande, la concurrence sur la dernière unité et la boutique GTA. Le client PostgreSQL signale un avertissement de dépréciation sur une connexion utilisée pendant une requête.

## Régression V3

`npm.cmd run verifier-types` puis `npm.cmd test` ont réussi sur la version intégrant les migrations 0056 à 0066. La suite a exécuté 569 tests sur 88 fichiers. Le banc de charge isolé, ignoré par cette commande, a réussi séparément sur les quatre volumes. [Résultats de charge](<../Immersive commerce/Performance report.md>)

Le lot Samsung Galaxy A07 et le lot des huit autres univers ont été chargés et rejoués dans la base de l’aperçu local avec neuf parents et dix lignes de variante en brouillon. Le classeur a été téléchargé depuis l’administration et les exports JSON et CSV ont été produits par l’exécuteur. [Exports des lots](../../integrations/glomari/catalogue/exports/) · [Validation du catalogue](<Validation report.md>)

Le 3 décembre 2026, 19 tests ciblés ont réussi sur la migration 0067. Ils couvrent les mesures par mode et environnement, la confirmation de paiement rejouée, les remises validées, la confidentialité des preuves de dimensions et la séparation des points de fidélité par branche.

La recette de découverte a exécuté 31 tests de contrat et de régression. Elle contrôle l’unité et les valeurs manquantes du comparateur, la confidentialité des attributs des fiches qualifiées et l’absence de résultat pour une recherche sur un attribut ERP privé. Les tests des relations vérifient la preuve datée, les codes SKU, la disparition après retrait de la cible et le refus d’annuler un lot dont une autre fiche dépend. [Tests de découverte](../../tests/cataloguedecouverte.test.ts)
