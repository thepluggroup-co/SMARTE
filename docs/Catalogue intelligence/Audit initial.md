# Audit initial du catalogue GLOMARI V3

État observé le 2 décembre 2026 sur la branche `009-glomari-marketplace-web`, à partir de `1bb8fff`. L’arbre de travail contient des changements locaux, dont la migration `0055_commandes_vitrine.sql`, les écrans et API du canal et les vitrines récemment ajoutées. Ce point de départ inclut ces fichiers.

| Périmètre | État observé | Point d’intégration |
| --- | --- | --- |
| Produit, prix et stock | Les UUID et codes de `produits` relient mouvements, prix de vente, paliers et promotions. | Adopter les SKU existants. Qualifier avant d’attacher une publication. |
| Catalogue public | `GET /marketplace/:org/catalogue` expose jusqu’à 2 000 SKU. Il charge certains prix par article. | Ajouter des lectures V3 bornées et garder les clients historiques. |
| Données et contrôle | Catégories, marques, variantes, photos et textes de vente existent. L’import ERP peut modifier le prix et le stock compté. | Stocker les preuves, révisions et lots de qualification à part. |
| Publication et accès | Les routes historiques sélectionnent les articles actifs suivis en stock. Care, avis, photos et lecture des disponibilités requièrent aussi un contrôle de publication. Les commandes et précommandes ont des gardes propres. | Appliquer la visibilité V3 à l’adoption d’une boutique, avec une cohorte explicite de ses articles déjà éligibles. |
| Vente | SMARTE recalcule les montants, réserve après verrouillage des SKU et rejoue les reçus identiques. Le paiement vient d’un prestataire configuré. | Partager la garde entre les nouvelles lectures, le nouveau devis et la confirmation. Garder la lecture des commandes historiques. |
| Base | PostgreSQL 16, migrations additives, rôle applicatif `erp_app`, RLS par organisation et vérification de branche. | Utiliser une instance jetable pour les tests, une migration numérotée par lot et des clés composites pour les nouvelles tables. |

Avant une bascule commerciale, exporter les UUID éligibles, vérifier l’état et les révisions des publications, puis comparer les lectures V3 et historiques sur un pilote. Le retour à l’adaptateur historique garde les contrôles d’éligibilité. L’annulation d’un lot de brouillons vérifie ses dépendances et révisions. Pour les commandes et réservations déjà opérées, conserver les écritures et corriger par migration additive ou correction d’interface.

Les décisions et références locales sont détaillées dans la [recherche GLOMARI 010](../../specs/010-glomari-catalogue-experience/research.md).
