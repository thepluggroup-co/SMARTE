# Recherche de conception GLOMARI V3

Observations du 2 décembre 2026. Les constats sur le code concernent l’arbre de travail local. Les décisions guident les lots de la [spécification 010](spec.md).

## R01 — Vitrine et responsabilités

**Décision.** Faire évoluer la vitrine HTML de SMARTE sur `/marketplaces/glomari.html` et les points d’entrée GTA de `/marketplaces/gta.html`. Conserver la redirection de `glomari-web`, les adresses UUID déjà partagées, les paramètres d’organisation et les fragments panier et suivi. Garder les parcours W1–W5 comme référence de non-régression.

**Motif.** Le README de SMARTE décrit les vitrines actives. Le README et `proxy.ts` du dépôt voisin confirment la redirection. Dans SMARTE, `scripts/apercu.ts` relaie le port 3103 vers la vitrine sur 3104. Les tests historiques Next couvrent la version précédente des écrans. [Vitrine et démarrage SMARTE](../../README.md) · [Spécification 009](../009-glomari-marketplace-web/spec.md)

**Alternatives examinées.** Porter V3 dans Next obligerait à modifier le routage choisi par le projet. Construire les parcours deux fois doublerait les vérifications de panier, de paiement et d’accessibilité.

## R02 — Identité du catalogue et adoption de l’existant

**Décision.** Qualifier des fiches parents et des SKU hors de la table de vente, puis les rattacher aux UUID de SMARTE à la publication. Réutiliser le code, le parent et les attributs de `produits`, les deux niveaux de `categories_articles`, les marques et les photos. Si nécessaire, compléter la classification commerciale par des sous-familles, types et rattachements secondaires propres au catalogue V3.

**Motif.** Les identifiants ERP servent aux mouvements, à la caisse et aux commandes. Les catégories ERP sont utilisées par d’autres écrans. La description et le prix du catalogue de qualification peuvent varier avant validation. Une fiche déjà visible reste sur sa dernière version approuvée pendant l’édition d’un brouillon.

**Alternatives examinées.** Redéfinir la table de stock ou appliquer une qualification rétroactive en bloc met en risque les liens, réservations et articles déjà vendus. Le rattachement par lots permet un contrôle article par article. [Produits et variantes](../../src/manifestations.ts) · [Catégories](../../src/entrepots.ts) · [Articles](../../src/articles.ts)

## R03 — Import et preuve de publication

**Décision.** Le lot normalisé a une empreinte, une version de schéma, un inventaire des erreurs, un état et un journal des versions touchées. L’aperçu valide sans modifier les fiches. L’application rejoue le même reçu ou écrit les brouillons dans une transaction. L’annulation compare les révisions et protège les actions postérieures. La publication est une action distincte, sur une révision approuvée et une version des conditions de vente vérifiée.

**Motif.** L’import ERP existant peut modifier le prix ou constater du stock. Le workflow V3 enregistre des dossiers provisoires et des preuves sans créer de mouvements. Les doublons sont traités à partir des identifiants source, du fabricant et du modèle. Un GTIN à somme de contrôle valide reste à authentifier. Le moteur traite le code-barres interne comme identifiant de caisse. [Import ERP](../../src/logistique.ts) · [GS1, validation des GTIN](https://support.gs1.org/support/solutions/articles/43000734070/)

**Alternatives examinées.** Étendre en place l’import ERP mêlerait les effets de stock et la collecte. L’import direct d’un tableur public ne répond pas aux règles de preuve ni de retour arrière.

## R04 — Exposition publique et compatibilité

**Décision.** Ajouter les lectures V3 à côté de `GET /marketplace/:org/catalogue`. Appliquer la même éligibilité aux lectures de détail, disponibilités, photos, avis et recommandations ainsi qu’aux nouveaux devis et commandes. En transition, inventorier les articles ERP déjà éligibles et conserver leur accès par une cohorte explicite. À la bascule de chaque boutique, une publication V3 ou cette exception limitée devient obligatoire pour un nouvel achat public.

**Motif.** Le prédicat actuel repose sur le type, l’activité de l’article et le suivi du stock. Il existe dans le catalogue, les photos, les disponibilités, les avis et le contexte public de Care. Le devis et la commande utilisent leur propre sélection d’article. Une garde partagée couvre les nouveaux actes, tandis que le rejeu d’un reçu et le suivi d’une commande ancienne demeurent possibles avec leurs autorisations actuelles. Vérifier aussi les critères distincts des nouvelles souscriptions de précommande et du portail B2B, tout en maintenant les engagements et soldes existants. [Canal en ligne](../../src/canalenligne.ts) · [Care](../../src/care.ts) · [Précommandes](../../src/precommandes.ts) · [Portail](../../src/mall.ts)

**Alternatives examinées.** Transformer la forme et l’étendue de la route historique créerait une rupture de contrat. Une exception implicite pour tout SKU sans métadonnées exposerait les nouveaux articles en dehors du circuit de qualification.

## R05 — Recherche, prix et disponibilité

**Décision.** Utiliser PostgreSQL 16. Filtrer par organisation, branche, statut et taxonomie. Classer d’abord les correspondances exactes, puis les alias et fautes simples sur des champs publics normalisés. Faire une lecture bornée des parents avec curseur stable, puis charger les données étendues de la page. Tester les index relationnels et textuels sur des jeux représentatifs. Retenir `pg_trgm` pour le rapprochement de fautes, après vérification du module dans le conteneur et sous le rôle de migration. Le contrôle de recette exige que la tolérance aux fautes fonctionne sur le jeu cible.

**Motif.** Le catalogue historique plafonne à 2 000 lignes et peut faire plusieurs requêtes par article à prix par tranches. Prévoir un calcul groupé de TTC à l’unité qui partage les primitives de prix ERP. Vérifier la parité sur plusieurs paliers fractionnaires dans une même unité, les demi-francs, diverses taxes, les promotions superposées et le changement de date à Douala. Le prix TTC exact des variantes admissibles alimente les bornes et le tri avant la pagination. L’état de disponibilité reste calculé au lieu choisi. Le devis puis la commande réappliquent les règles complètes de montant et de stock. [Catalogue](../../src/canalenligne.ts) · [Prix](../../src/commerce.ts) · [Tranches](../../src/finitions.ts) · [PostgreSQL 16, pg_trgm](https://www.postgresql.org/docs/16/pgtrgm.html)

**Alternatives examinées.** Trier les 24 articles déjà affichés donne un ordre global incorrect. Un service de recherche séparé demanderait une nouvelle synchronisation. Un prix de base mis en cache ne suffit pas pour trier des promotions et des taxes réelles. Examiner un index de lecture dérivé uniquement si les mesures justifient sa maintenance.

## R06 — Cache, adresses et médias

**Décision.** Vitrine native et prix dynamiques en même origine. Introduire le cache uniquement pour les projections autorisées, versionnées et cloisonnées. Exploiter `catalogue.article_modifie` et `stock.disponibilite_modifiee` dans les flux historiques qui les attendent. Compléter l’invalidation quand la visibilité, la taxonomie, les attributs, le texte, un média ou ses droits changent. Borner la durée de vie aux échéances des offres et droits. Servir une fiche HTML canonique pour les produits publiés de la vitrine configurée avec échappement des données et mention de l’organisation. Préparer le sitemap des seules fiches éligibles.

**Motif.** La vitrine native interroge les routes actives sans cache applicatif. La photo existante peut être servie avec ETag et une durée d’un jour. La publication et le retrait d’un média nécessitent une version et des contrôles de droits dédiés sur les nouvelles lectures. Les surfaces d’aperçu doivent porter `noindex`. Les paniers ont besoin d’une résolution par ID indépendante de la page courante.

**Alternatives examinées.** Un cache global de la boutique réutiliserait des données périmées à la commande. Une fiche seulement générée dans le navigateur laisserait le rendu indexable et les liens partagés incomplets. [Événements du canal](../../migrations/0046_canal_en_ligne.sql) · [Intégration HTTP 009](../009-glomari-marketplace-web/contracts/smarte.md)

## R07 — Paiement, reprise et Journey

**Décision.** Réutiliser le devis et la création idempotente, le verrouillage de stock, le paiement et le suivi de SMARTE. Lors d’une interruption, restaurer l’intention du panier et la référence de tentative. Rejouer la même confirmation seulement si la finalité et les données confirmées correspondent. Figure et animation de Journey utilisent les événements datés associés à la commande et au colis. Les anciennes commandes sans historique fiable affichent leur état courant et les étapes dont la preuve est disponible.

**Motif.** Le paiement de test est factice, et SMARTE porte la confirmation fiable. Les événements logistiques `colis.cree`, `colis.etape` et `colis.livre` constituent des points de raccordement. Vérifier la durabilité de l’historique avant de l’exposer. Un suivi par jeton et un compte client gardent leur périmètre de lecture. Les coordonnées ne vont pas dans le stockage local persistant.

**Alternatives examinées.** Une reprise à partir d’un statut client ou une timeline construite en interpolant les dates attribuerait des faits sans preuve. La visualisation de test reste séparée des commandes réelles. [Paiement](../../src/paiementenligne.ts) · [Colis](../../src/pilotage.ts) · [Comptes clients](../../src/comptesclients.ts)

## R08 — Sourcing des références et observation camerounaise

**Décision.** Commencer par un lot pilote vérifiable, échantillonner les neuf univers, puis sourcer et importer famille par famille. Les 300 parents par univers sont des identités distinctes et justifiées. Les variantes cosmétiques, lignes de pistes sans preuve et jeux synthétiques restent hors de ce compteur. Tenir séparément les compteurs chargés, vérifiés, approuvés, publiés et prêts à vendre. Enregistrer précisément quel fait chaque source appuie.

**Motif.** Données publiques consultées le 2 décembre 2026.

| Source primaire | Signal utile | Périmètre de la preuve |
| --- | --- | --- |
| [Catalogue Carrefour Cameroun, 19 novembre au 2 décembre 2026](https://carrefour.cm/wp-content/uploads/2026/11/CATALOGUE-PETIT-PRIX-EN-FETE-1-1.pdf#page=12) | Exemples d’offres datées sur un ventilateur rechargeable et un air fryer 6,5 L. | Prix promotionnels concurrents à la date indiquée et à vérifier au niveau du modèle. |
| [Boutique Glotelho](https://shop.glotelho.cm/) et [mobilier MDF](https://mdfgroup.africa/) | Familles commercialisées localement pour repérer des pistes. | Visibilité de l’offre, sans confirmation du stock ou des conditions de GLOMARI. |
| [LaKelle Studio](https://www.lakelle.com/lakelle-studio) | Offre camerounaise en prêt-à-porter. | Source de pistes pour l’habillement et pour l’identification des modèles décrits par la marque. |
| Samsung Afrique, [Galaxy A07 64 Go](https://www.samsung.com/africa_fr/smartphones/galaxy-a/galaxy-a07-green-64gb-sm-a075fzgdafb/) et [128 Go](https://www.samsung.com/africa_fr/smartphones/galaxy-a/galaxy-a07-black-128gb-sm-a075fzkhafb/) | Exemple de modèle parent et de deux configurations SKU, avec codes fabricant. | Identité de configuration. La preuve fournisseur, le prix et les droits média demandent leurs propres sources. |
| [Banque mondiale, enquête auprès des entreprises au Cameroun](https://data.worldbank.org/indicator/IC.ELC.OUTG.ZS?locations=CM) | Coupures électriques déclarées par les entreprises, observation 2024. | Indice de pertinence locale pour l’autonomie ou la protection électrique. |
| [INS Cameroun, prix à la consommation de juillet 2026](https://ins-cameroun.cm/statistique/inflation-les-prix-repartent-a-la-hausse-en-juillet-2026/) | Contexte général des prix au Cameroun. | Indicateurs agrégés, distincts des prix par SKU. |

Comparer les données de demande seulement avec un périmètre daté documenté. La consultation de Google Trends pour la comparaison Cameroun sur douze mois n’a pas fourni de série exploitable. Les indices de recherche normalisés se conservent avec la zone, la période et la requête. Un critère de tendance sans mesure garde la qualification « potentielle ». Les quatre niveaux de gamme du prompt, 30 % entrée, 45 % milieu, 20 % haut et 5 % premium, servent de repères à confronter à l’offre vérifiable de chaque famille. [Google Trends, méthode](https://support.google.com/trends/answer/4365533)

**Alternatives examinées.** Compter des déclinaisons ou des exemples générés augmenterait le volume sans justifier l’assortiment. Assimiler la présence en rayon, les coupures ou un indice normalisé à des ventes d’un SKU dépasserait le périmètre des preuves.

## R09 — Prix observés, plan d’affaires et droits

**Décision.** Enregistrer les prix XAF par unité, date, lieu et canal avec type observé, estimé ou validé. Attacher les justificatifs de marque, modèle, média, fournisseur et conformité à leur objet et à une période de validité. Prévoir un visuel de repli pour les médias sans droits ou indisponibles. L’écart financier est un résultat de rapprochement à faire valider par la direction.

**Motif.** Le prompt donne 8 098 584 000 FCFA en total affiché, avec 10 007 244 000 FCFA pour la somme des lignes visibles. L’écart de 1 908 660 000 FCFA se décompose en 30 420 000 FCFA pour le physique et 1 878 240 000 FCFA en ligne. Garder les hypothèses telles que fournies et vérifier séparément les écarts entre quantité × prix moyen et CA des lignes. [Annexe financière du prompt](<../../docs/GLOMARI Master prompt V3 integral.md>)

**Alternatives examinées.** Le prix public concurrent est un repère daté. Seule une validation métier alimente une offre de vente. Une photo visible en ligne ne constitue pas une autorisation de réutilisation.

## R10 — Choix, expériences et passerelles

**Décision.** Réserver le premier lot aux parcours commerciaux et catalogue qualifié, avec Essential par défaut. Ajouter ensuite comparaison, recommandations, Pack Builder, Smart Advisor déterministe, GTA Business Starter et Explore selon disponibilité des contenus. World et Studio commencent avec des scènes 2D. Les médias avancés se chargent sur action de l’utilisateur. Rewards réutilise les mouvements de fidélité SMARTE et des règles approuvées.

**Motif.** Les données catalogues, les droits média et la réutilisation du parcours d’achat sont des dépendances de ces fonctionnalités. Les passerelles GTA publient des références de formations et de produits. Les comptes, inscriptions, stocks et points restent gérés dans leur branche. Les contenus V3 reprennent l’identité et les contrôles de mouvement des vitrines.

**Alternatives examinées.** Un moteur d’IA payant ou une expérience 3D obligatoire ajouterait une dépendance aux fonctions de choix. La version 2D préserve l’accès sur les appareils modestes et pour les participants qui réduisent les mouvements. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## R11 — Recette et exploitation

**Décision.** Recette Fastify/PostgreSQL avec rôle applicatif et instance jetable, puis vraie navigation sur la vitrine SMARTE. Mesurer 2 700, 10 000, 50 000 et 100 000 fiches avec des jeux identifiés, froid/chaud et profils documentés. Séparer latence de recherche, volume transféré, accessibilité, mesures de laboratoire et métriques terrain. Lancer les essais d’intégration tiers dans leurs environnements de validation.

**Motif.** `tests/preparation.ts` recrée `erp_test`. Les tests historiques utilisent la vraie RLS. Le contrôle de conformité inclut clavier, focus, lecteur d’écran, alternatives, réseau lent et réduction de mouvement. Les objectifs terrain LCP, INP et CLS s’évaluent au 75ᵉ percentile d’un profil mobile défini. [Préparation des tests](../../tests/preparation.ts) · [Vérification GitHub](../../.github/workflows/verification.yml) · [Core Web Vitals](https://web.dev/articles/vitals)

**Alternatives examinées.** Une suite simulée seule ne prouve pas la concurrence des commandes ni le cloisonnement. Les chiffres produits avec les données de performance sont impropres aux rapports commerciaux.

## Points externes suivis

Les décisions de conception sont arrêtées. La livraison maintient une liste de preuves attendues par lot. Assortiments et droits, habilitation à vendre, prestataires de paiement et de remise, règles GTA et Rewards, géolocalisation autorisée, médias avancés et validation financière ont des responsables métier. La [recette](quickstart.md) prévoit un essai contrôlé et un statut distinct pour chaque intégration en attente.

