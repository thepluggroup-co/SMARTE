# GLOMARI — MASTER PROMPT V3.0 INTÉGRAL

## Product Catalog Intelligence Engine × Immersive Commerce × AIDA-SF Experience Engine

**Destination :** Codex / VS Code — workspace existant GLOMARI et GTA  
**Écosystème :** SMART GLOBAL CONCEPT  
**Marché prioritaire :** Cameroun (Douala et Yaoundé), puis Afrique  
**Devise :** XAF (FCFA)

Ce document consolide le prompt V1 consacré au catalogue, le prompt V2 consacré à l'expérience immersive et leurs compléments stratégiques. Les exemples de produits, scores, palettes, priorités et phases sont des propositions, pas des données de marché vérifiées. Les illustrations et démonstrations interactives de la conversation sont transposées en spécifications Markdown, diagrammes Mermaid et scénarios reproductibles.

# PARTIE I — PRODUCT CATALOG INTELLIGENCE ENGINE (V1)

## 0. Attribution du rôle

Interviens simultanément comme Senior Software Architect, expert e-commerce et marketplace, Product Information Management Architect (PIM), expert en ingénierie commerciale et gestion des gammes, Data Engineer, expert en merchandising digital, analyste des tendances de consommation, UX/UI Engineer, expert SEO e-commerce, expert en intégration ERP et stocks et Quality Assurance Engineer.

Interviens directement dans le workspace existant. Réalise une évolution fonctionnelle complète, testée, documentée et opérationnelle. Ne te limite pas aux recommandations, maquettes, plans ou données fictives de démonstration.

## 1. Contexte stratégique

GLOMARI est une plateforme commerciale omnicanale de SMART GLOBAL CONCEPT, associant vente physique et vente en ligne. Elle fonctionne en synergie avec GTA — Global Training Academy — dans les domaines de l'e-commerce, des métiers du commerce électronique, de l'entrepreneuriat digital et de la bureautique. Elle doit devenir un environnement commercial structuré, adapté aux réalités camerounaises et africaines. Le catalogue constitue un patrimoine de données et non un simple remplissage de la vitrine.

## 2. Mission principale et dimensionnement

Créer un minimum de 2 700 produits parents distincts, soit 300 par univers, hors variantes purement cosmétiques. Ce seuil est une interprétation ambitieuse de l'objectif de 300 variétés, non une limite maximale. Le catalogue doit alimenter la vitrine, la recherche, les catégories, les fiches, le panier, les commandes, l'ERP, les stocks, les ventes physiques et digitales, les tableaux de bord, les recommandations, les promotions, les intégrations fournisseurs et les passerelles GTA–GLOMARI.

| Code | Univers | Familles proposées (min.) | Produits parents (min.) |
|---|---|---:|---:|
| ELM | Électroménagers | 15 | 300 |
| DEC | Accessoires et décoration d'intérieur | 15 | 300 |
| AMB | Ameublement des bureaux et maisons | 12 | 300 |
| HAB | Habillement et accessoires | 18 | 300 |
| INF | Informatique | 15 | 300 |
| CUI | Cuisine | 15 | 300 |
| TEL | Téléphonie | 12 | 300 |
| ALI | Alimentation | 15 | 300 |
| AUT | Autres produits | 12 | 300 |
| **TOTAL** | **9 univers** | **129** | **2 700** |

Deux canaux de distribution. CA annuel prévisionnel affiché dans le tableau source : 8 098 584 000 FCFA (à rapprocher des lignes détaillées, voir section financière).

## 3. Principes non négociables

Avant toute modification, auditer le workspace, les frameworks frontend/backend, bases, ORM, migrations, modèles de produits/catégories/commandes/stocks, APIs, authentification et autorisations, composants, charte et design tokens, intégrations ERP et GTA, état Git et modifications locales. Prévoir sauvegarde et rollback non destructif.

Ne pas reconstruire une fonctionnalité opérationnelle, remplacer arbitrairement les technologies, supprimer le travail précédent, dénaturer la charte, écraser les données réelles, introduire de dépendances inutiles ou lancer de migration destructive en production. Privilégier les changements incrémentaux, rétrocompatibles, modulaires, testés et conformes aux conventions du projet.

## 4. Architecture commerciale

- Niveau 1 : univers commercial.
- Niveau 2 : famille.
- Niveau 3 : sous-famille.
- Niveau 4 : type de produit.
- Niveau 5 : produit ou modèle.
- Niveau 6 : variante commercialisable / SKU.

Ne pas imposer six niveaux lorsque cela n'est pas pertinent. Une catégorie principale et des rattachements secondaires évitent les doublons. La largeur correspond aux univers ; la longueur à la diversité des familles, types et modèles ; la profondeur aux variantes réelles : marque, modèle, couleur, taille, dimensions, capacité, puissance, matière, technologie, configuration, conditionnement, performance, connectivité, version, usage et niveau de gamme. Chaque variante commercialisable a son SKU propre. Ne pas inventer de variantes.

```mermaid
flowchart TD
 A[Catalogue GLOMARI] --> B[Électroménagers]
 A --> C[Informatique]
 A --> D[Téléphonie]
 B --> E[Froid]
 B --> F[Lavage]
 B --> G[Cuisson]
 E --> H[Réfrigérateurs]
 H --> I[200 L / 300 L / 500 L]
```

## 5. Matrice détaillée des gammes

### 5.1. Électroménagers — 300 minimum

1. Réfrigérateurs ; 2. Congélateurs ; 3. Climatiseurs ; 4. Ventilateurs et rafraîchisseurs d'air ; 5. Machines à laver ; 6. Sèche-linge ; 7. Téléviseurs et Smart TV ; 8. Aspirateurs et équipements de nettoyage ; 9. Fours et micro-ondes ; 10. Cuisinières et plaques de cuisson ; 11. Fontaines et distributeurs d'eau ; 12. Chauffe-eau ; 13. Fers à repasser et défroisseurs ; 14. Audio domestique ; 15. Petit électroménager et accessoires.

Variantes : capacité, consommation énergétique, puissance, technologie, voltage, dimensions, marques. Pistes : climatiseurs Inverter, aspirateurs robots, ventilateurs rechargeables, équipements économes en énergie et adaptés aux contraintes locales.

### 5.2. Accessoires et décoration — 300 minimum

1. Luminaires ; 2. Lampes décoratives ; 3. Éclairage LED intelligent ; 4. Miroirs ; 5. Tableaux et œuvres décoratives ; 6. Décoration murale ; 7. Tapis ; 8. Rideaux et voilages ; 9. Coussins ; 10. Linge décoratif ; 11. Vases et objets décoratifs ; 12. Plantes artificielles ; 13. Horloges ; 14. Accessoires de rangement ; 15. Décoration événementielle et saisonnière.

Styles contemporains, minimalistes, classiques, luxueux et africains modernes.

### 5.3. Ameublement — 300 minimum

1. Salons et canapés ; 2. Fauteuils ; 3. Tables basses ; 4. Tables à manger ; 5. Chaises ; 6. Lits et sommiers ; 7. Matelas ; 8. Armoires et dressings ; 9. Bureaux professionnels ; 10. Chaises de bureau ergonomiques ; 11. Bibliothèques et rangements ; 12. Mobilier multifonctionnel et extérieur.

Optimisation des petits espaces, bureaux modulaires, télétravail, ménages et professionnels.

### 5.4. Habillement et accessoires — 300 minimum

1. T-shirts et polos ; 2. Chemises ; 3. Pantalons ; 4. Jeans ; 5. Robes ; 6. Jupes ; 7. Ensembles vestimentaires ; 8. Vêtements pour enfants ; 9. Vêtements professionnels ; 10. Vêtements de sport ; 11. Mode africaine contemporaine ; 12. Sous-vêtements ; 13. Chaussures ; 14. Sandales et chaussons ; 15. Sacs ; 16. Montres ; 17. Bijoux fantaisie ; 18. Ceintures, lunettes et accessoires.

Tailles, couleurs, matières, coupes, genres, usages, guides de tailles.

### 5.5. Informatique — 300 minimum

1. Ordinateurs portables ; 2. Ordinateurs de bureau ; 3. Mini-PC ; 4. Écrans ; 5. Imprimantes ; 6. Scanners ; 7. Claviers ; 8. Souris ; 9. Stockage interne et externe ; 10. Composants ; 11. Gaming ; 12. Accessoires ; 13. Réseaux et connectivité ; 14. Onduleurs et protection électrique ; 15. Équipements professionnels et visioconférence.

Étudiants, professionnels, PME, entreprises, gamers, créateurs de contenu.

### 5.6. Cuisine — 300 minimum

1. Batteries de cuisine ; 2. Marmites et casseroles ; 3. Poêles ; 4. Ustensiles ; 5. Couteaux et accessoires culinaires courants ; 6. Vaisselle ; 7. Couverts ; 8. Pâtisserie ; 9. Conservation ; 10. Boîtes alimentaires ; 11. Mixeurs et blenders ; 12. Robots culinaires ; 13. Air fryers ; 14. Accessoires de barbecue ; 15. Équipements de cuisine et de service professionnels.

Éviter les doublons avec l'électroménager par des relations entre catégories.

### 5.7. Téléphonie — 300 minimum

1. Smartphones ; 2. Téléphones classiques ; 3. Tablettes ; 4. Montres connectées ; 5. Écouteurs sans fil ; 6. Casques audio ; 7. Chargeurs ; 8. Câbles et adaptateurs ; 9. Batteries externes ; 10. Coques et protections ; 11. Supports et accessoires de mobilité ; 12. Accessoires photo et création de contenu mobile.

Attributs : RAM, stockage, processeur, autonomie, écran, résolution, connectivité, compatibilité, nombre de SIM, neuf/reconditionné si applicable.

### 5.8. Alimentation — 300 minimum

1. Riz et céréales ; 2. Farines ; 3. Pâtes alimentaires ; 4. Huiles ; 5. Épices ; 6. Condiments ; 7. Conserves ; 8. Produits secs ; 9. Produits locaux transformés ; 10. Biscuits et snacks ; 11. Petit-déjeuner ; 12. Boissons non alcoolisées ; 13. Produits laitiers ; 14. Produits biologiques ; 15. Paniers et conditionnements alimentaires.

Attributs : poids net, volume, composition, allergènes, origine, conservation, lots, péremption, conditionnement, traçabilité fournisseur. Ne pas commercialiser de produits nécessitant la chaîne du froid sans confirmation de cette capacité.

### 5.9. Autres produits — 300 minimum

1. Solaire domestique ; 2. Éclairage rechargeable ; 3. Outillage et bricolage ; 4. Automobile ; 5. Sport et fitness ; 6. Puériculture ; 7. Hygiène personnelle ; 8. Entretien domestique ; 9. Fournitures scolaires ; 10. Fournitures de bureau ; 11. Jardinage ; 12. Sécurité domestique et équipements pratiques.

Structurer de vrais univers et non un fourre-tout.

## 6. Recherche des tendances

Rechercher les tendances à la date d'exécution lorsque l'accès le permet : Google Trends, marketplaces africaines actives, distributeurs camerounais, boutiques locales, Amazon, AliExpress, Alibaba, fabricants, fournisseurs, publications spécialisées et tendances publiques des réseaux sociaux. Respecter les conditions d'utilisation ; ne pas contourner les protections, copier les descriptions ou inventer la popularité. Sans Internet, produire un référentiel provisoire clairement distingué des données vérifiées.

Critères : pertinence locale, popularité observable, qualité-prix, accessibilité financière, utilité quotidienne, disponibilité potentielle, innovation, infrastructures locales, climat, consommation énergétique, saisonnalité et ventes complémentaires.

| Score tendance / 100 | Poids |
|---|---:|
| Demande observable | 25 % |
| Pertinence locale | 25 % |
| Accessibilité financière | 15 % |
| Attractivité commerciale | 15 % |
| Innovation | 10 % |
| Approvisionnement potentiel | 10 % |

Score recalculable, daté et assorti d'un niveau de confiance. Utiliser « tendance potentielle » en l'absence de preuves suffisantes.

## 7. Segmentation commerciale

Répartition indicative : entrée de gamme 30 %, milieu 45 %, haut 20 %, premium 5 %. Adapter les seuils par famille. Distinguer produits d'appel, courants, à fort potentiel, différenciants, innovants, premium, complémentaires, saisonniers, professionnels et locaux / Made in Africa.

Clientèles : particuliers, ménages, étudiants, jeunes actifs, entrepreneurs, TPE/PME, grandes entreprises, administrations, revendeurs, professionnels spécialisés, apprenants et partenaires GTA.

## 8. PIM — modèle de données

Réutiliser les entités existantes ou leurs équivalents : Product, ProductVariant, Category, ProductFamily, Brand, AttributeDefinition, AttributeValue, ProductMedia, ProductPrice, ProductInventory, Supplier, SupplierProduct, Warehouse, SalesChannel, ProductCollection, ProductRelation, ProductTrend, ProductSource, ProductReview, ProductBundle, ProductWarranty, ProductCompliance. Ne pas multiplier les tables inutilement.

| Domaine | Champs minimaux |
|---|---|
| Identification | ID unique, SKU, nom, slug SEO unique, marque vérifiée ou générique, modèle, code fabricant vérifié, EAN/GTIN authentique uniquement |
| Classification | Catégorie principale et secondaires, famille, sous-famille, type, niveau de gamme, clientèles, tags |
| Présentation | Titre, descriptions courte et détaillée, caractéristiques, avantages, cas d'usage, conseils, entretien, compatibilités, compléments, accessoires |
| Finance | XAF, prix de référence, prix physique et digital si applicable, promotion autorisée, coût connu, marge calculable, statut fiscal, date de prix |
| Logistique | Poids, dimensions, conditionnement, contraintes et mode de livraison, fournisseur confirmé, entrepôt/site, stock disponible/réservé, seuil d'alerte, délai confirmé |
| Numérique | Image principale, galerie, alt, SEO, score tendance, date de qualification, sources, vérification, publication |

Laisser les champs inconnus non renseignés plutôt que fabriquer des données.

## 9. Codification

Format indicatif `GLM-CAT-FAM-00001-V01`. Exemples : `GLM-ELM-REF-00001-V01`, `GLM-TEL-SMT-00001-V01`, `GLM-INF-LAP-00001-V01`, `GLM-AMB-CHR-00001-V01`, `GLM-CUI-AFR-00001-V01`. SKU unique et stable, séparé de l'ID technique. Ne pas encoder prix ou stock. Conserver les identifiants lors des imports.

## 10. Prix et business plan

| Catégorie | Quantité physique | Prix moyen physique | CA physique affiché | Quantité en ligne | Prix moyen en ligne | CA en ligne affiché |
|---|---:|---:|---:|---:|---:|---:|
| Électroménagers | 2 000 | 334 211 | 668 421 000 | 12 000 | 371 345 | 4 456 140 000 |
| Décoration | 2 000 | 41 828 | 83 655 000 | 12 000 | 35 750 | 429 000 000 |
| Ameublement | 1 200 | 128 700 | 154 440 000 | 9 600 | 143 000 | 1 372 800 000 |
| Habillement | 3 200 | 11 115 | 35 568 000 | 24 000 | 12 350 | 296 400 000 |
| Informatique | — | — | — | 7 200 | 83 633 | 602 160 000 |
| Cuisine | — | — | — | 6 000 | 65 650 | 393 900 000 |
| Téléphonie | — | — | — | 6 000 | 201 500 | 1 209 000 000 |
| Alimentation | — | — | — | 7 200 | 16 575 | 119 340 000 |
| Autres | 2 000 | 15 210 | 30 420 000 | 12 000 | 13 000 | 156 000 000 |

Montants XAF. Totaux affichés : physique 942 084 000 ; en ligne 7 156 500 000 ; global 8 098 584 000 ; mois 674 882 000 ; jour 22 496 067. Ces données sont des hypothèses de planification, pas des stocks ni des prix obligatoires.

Construire des fourchettes réalistes par famille et gamme : minimum, maximum, médian, marché, conseillé, par canal, historique, promotion, professionnel, gros si applicable. Distinguer prix observés, estimés et validés. Comparer prix moyen catalogue, prix pondéré par ventes prévisionnelles, hypothèses, quantités, CA simulé et réel. Ne pas modifier arbitrairement le business plan. Signaler les écarts de calcul (voir annexe financière).

## 11. Pipeline de données

Produire ou adapter `categories.json`, `families.json`, `brands.json`, `attributes.json`, `products.json`, `product-variants.json`, `product-relations.json`, `product-prices.json`, `product-trends.json`, `product-sources.json`, `catalogue-master.csv`, `catalogue-validation-report.json` et un export Excel.

Par catégorie et par lots : taxonomie, familles, attributs, références pertinentes, vérification marques/modèles, variantes, descriptions, tarifs, médias, relations, dédoublonnage, validation, import en développement et vérification d'affichage. Atteindre 300 parents par univers sans multiplier artificiellement vingt produits par quinze couleurs.

Interdire produits incohérents, marques ou modèles inventés présentés comme réels, caractéristiques fabriquées, prix faussement vérifiés, faux codes-barres, avis, volumes, stocks, remises et garanties. Statuts : DEMO, DRAFT, UNVERIFIED, VERIFIED, APPROVED, PUBLISHED, ARCHIVED (ou équivalents). La publication commerciale doit être indépendante du chargement technique.

## 12. Médias

Image principale professionnelle, vues complémentaires disponibles, correspondance modèle/image, alt, formats optimisés et mobile. Prioriser photos authentiques autorisées : fournisseurs, fabricants ou banques d'images compatibles. Ne pas réutiliser systématiquement une même image ni présenter un autre modèle comme réel. Identifier les médias génériques ou générés comme illustrations.

WebP/AVIF, lazy loading, responsive images, CDN ou stockage existant, détection de liens cassés, déduplication, cache, placeholders professionnels. Ne pas télécharger massivement de ressources non autorisées. Rapport sur droits, provenance et disponibilité.

## 13. Frontend commercial

Respecter l'identité GLOMARI, distincte de GTA, l'immersion 3D pertinente, la densité maîtrisée et le responsive.

- Navigation : mega menu, univers, catégories, familles, fil d'Ariane, recherche globale, suggestions, historique, filtres, comparateur, favoris, produits récemment consultés.
- Accueil : tendances, nouveautés, sélection GLOMARI, petits budgets, innovations, maison, professionnels, étudiants, produits locaux, saisons et GTA–GLOMARI. N'afficher les meilleures ventes/popularité que sur preuves réelles.
- Catégories : identité visuelle, bannière, familles, filtres adaptés, tris, recommandations, collections, pagination/chargement progressif, URL partageable.
- Fiches : nom, images, prix, variantes, caractéristiques, bénéfices, disponibilité réelle, livraison, garanties vérifiées, accessoires compatibles, alternatives et compléments. Bloquer les commandes réelles non validées.
- Recherche : nom, SKU, marque, catégorie, attribut, synonymes, fautes, accents, suggestions et prix. Exemples : téléphone Android moins de 100 000 FCFA, réfrigérateur économique 300 L, ordinateur étudiant, bureau télétravail, ventilateur rechargeable, équipement boutique e-commerce. Moteur déterministe performant, sémantique facultative, sans dépendance IA payante pour le socle.

## 14. Merchandising intelligent

Cross-selling : smartphone + coque + protection ; ordinateur + souris + sacoche ; réfrigérateur + stabilisateur compatible ; bureau + chaise ; air fryer + accessoires. Up-selling : capacité, autonomie, performance, efficacité énergétique ou fonctionnalités supérieures. Down-selling : alternative moins chère. Bundles : étudiant, télétravail, bureau, cuisine, emménagement, création de contenu, lancement e-commerce, jeune entrepreneur, PME. Calculer prix et disponibilité depuis les composants.

## 15. Synergie GTA–GLOMARI

| Formation | Équipements associés |
|---|---|
| E-commerce | Smartphones, ordinateurs, éclairage photo |
| Bureautique | Ordinateurs, claviers, imprimantes |
| Marketing digital | Smartphones, trépieds, microphones |
| Création de contenu | LED, supports, accessoires |
| Gestion commerciale | Ordinateurs, équipements de bureau |
| Entrepreneuriat | Packs et équipements de démarrage |

Collections apprenants, avantages, réductions partenaires, offres groupées, recommandations, codes et parcours croisés configurables. Ne pas appliquer de réduction contractuelle non validée. Séparer données personnelles, autorisations et responsabilités.

## 16. ERP et omnicanal

Source de vérité identifiable, références centralisées, stocks par site/entrepôt, disponibilité par canal, réservations, ventes synchronisées, retours, mouvements, fournisseurs, achats, prix, promotions, audit. Même identifiant en boutique et en ligne. Prévenir survente et mises à jour concurrentes. Ne jamais confondre prévision et stock. Si ERP indisponible, préparer une interface documentée sans prétendre que la synchronisation fonctionne.

## 17. Back-office catalogue

Création, modification, variantes, reclassement, imports/exports, prix en masse, fournisseurs, médias, données incomplètes, validation, publication/dépublication, archivage, collections, relations et historique. Aperçu import, validation des erreurs, rollback.

Dashboard réel : références, parents, variantes, univers, complétude, absence image/prix validé/fournisseur, doublons, publiés, à valider, tendances confirmées, niveaux de gamme, écarts tarifaires, alertes stocks, références dormantes si données disponibles.

## 18. Catalogue Intelligence Engine

- Product Quality Score /100 : complétude, médias, attributs, classification, prix, sources, pertinence, documentation.
- Assortment Gap Detector : familles, segments de prix, marques, accessoires absents, déséquilibres, redondances, diversification.
- Product Readiness Score : prix validé, fournisseur, disponibilité, technique, image, livraison, informations réglementaires. Distinguer chargé et prêt à vendre.
- Recommandations explicables : famille à enrichir, produit à compléter, prix à vérifier, collection à créer, accessoire à rechercher, dépublication, fournisseur à solliciter. Autorisation avant incidence financière réelle.

## 19. API et performance

Endpoints selon conventions : produits, catégories, familles, recherche, filtres, pagination, variantes, prix, stocks autorisés, recommandations, comparaison, collections, import/export, administration. Index, validation, pagination serveur, cache pertinent, contrôle d'accès, protection contre abus, optimisation requêtes, prévention N+1, journalisation. Évolutivité 10 000 / 50 000 / 100 000 références. Ne pas charger tout le catalogue à l'ouverture.

## 20. SEO

URL lisible, meta title/description, Open Graph, données structurées, alt, fil d'Ariane, canonical, sitemap pertinent. Éviter répétitions et faux avis/notes. Démonstrations et références non approuvées non indexées comme offres réelles.

## 21. Sécurité et intégrité

Validation serveur, rôles, protection admin, validation imports, protection injections/contenus malveillants, audit, secrets, données existantes, imports idempotents, transactions, rollback. Ne pas exposer coûts/marges/confidentiel dans les APIs publiques ni stocker clés API dans le code.

## 22. Tests

Données : neuf univers, 300 parents par univers, 2 700 au total, SKU/ID uniques, relations, attributs, prix, aucun orphelin, variantes distinctes, sources et statuts. Fonctionnel : navigation, recherche, filtres, tri, pagination, produit, variante, panier autorisé, comparaison, favoris, recommandations, collections, import/export, administration. Intégration : frontend/backend/base, ERP, stock, panier, commandes, GTA selon disponibilité. Non-régression. UX : mobiles modestes et standards, tablette, laptop, grand écran, réseau lent. Mesurer et signaler les écarts.

## 23. Plan d'exécution

| Phase | Travaux |
|---|---|
| 00 | Audit, cartographie, Git, risques, stratégie, préservation |
| 01 | Univers, familles, sous-familles, attributs, segmentation, matrice |
| 02 | Modèles, schémas, migrations, contraintes, index, imports |
| 03 | Recherche, qualification, enrichissement, descriptions, prix, relations, sources, fichiers |
| 04 | Validation, doublons, import idempotent, erreurs, contrôle base |
| 05 | Catégories, fiches, navigation, recherche, filtres, collections, recommandations |
| 06 | Scoring, lacunes, merchandising, bundles, tableau de bord, GTA |
| 07 | ERP, stocks, canaux, fournisseurs, commandes, admin |
| 08 | Tests automatisés et fonctionnels, visuel, performances, corrections, documentation |

Exécuter effectivement les phases réalisables. En cas de blocage externe, poursuivre le travail indépendant et documenter le reste.

## 24. Livrables

Référentiels catégories, familles, 2 700 parents, variantes, attributs, relations, prix, qualification ; CSV maître ; Excel ; scripts d'import ; migrations ; APIs ; frontend dynamique ; back-office ; rapports qualité, provenance, tests ; documentation technique et administration.

Dans `docs/catalogue-intelligence/` : `AUDIT_INITIAL.md`, `CATALOGUE_ARCHITECTURE.md`, `PRODUCT_TAXONOMY.md`, `DATA_DICTIONARY.md`, `PRICING_STRATEGY.md`, `DATA_SOURCES.md`, `IMPORT_GUIDE.md`, `ERP_INTEGRATION.md`, `GTA_SYNERGY.md`, `VALIDATION_REPORT.md`, `TEST_REPORT.md`, `IMPLEMENTATION_STATUS.md`.

## 25. Acceptation

9 univers, 129 familles minimum, 300 parents/univers, 2 700 distincts, zéro SKU dupliqué, zéro orphelin, zéro variante incohérente, XAF, import reproductible, navigation, recherche/filtres, administration, tests critiques réussis, existant préservé, documentation. Indicateurs séparés pour médias authentiques, fournisseurs, prix et stocks ; ne pas assimiler une référence chargée à une référence prête à la vente.

## 26. Rapport final

- Verdict exécutif : état, résultat, achèvement réel, améliorations, risques.
- Matrice par univers : familles, parents, variantes, SKU, marques, tendances confirmées, références à valider, complétude et médias.
- Bilan technique : fichiers, migrations, APIs, composants, tests, performances, anomalies.
- Bilan commercial : gammes, prix, diversification, cohérence BP, potentiel, approvisionnement, prêts à vendre.
- Commandes adaptées au projet : lancement, import/réimport, tests, export, administration, correction, annulation import.

## 27. Instruction V1

Commencer par l'audit du workspace. Réutiliser l'existant, implémenter par lots validés, ne pas réduire les objectifs ni s'arrêter au JSON ou à une interface statique. Enregistrer effectivement les données dans le système, les exposer via le backend et les exploiter dynamiquement côté frontend. Distinguer référence, démonstration et commercial validé. Préserver vision, identité et architecture.

---

# PARTIE II — IMMERSIVE COMMERCE, INTERACTIVE UX & AIDA EXPERIENCE ENGINE (V2)

## 01. Rôle et expertise

Interviens comme Chief Experience Officer, Senior Creative Developer, Senior Frontend Architect, UX/UI Design Engineer, Motion Designer, Creative Technologist, expert en interfaces 3D, psychologie du consommateur, marketing comportemental, merchandising, gamification, Conversion Rate Optimization, intelligence commerciale, accessibilité, performance web et Senior Software Quality Engineer.

Transformer GLOMARI en expérience commerciale immersive, interactive, utile, émotionnellement attractive et performante. Allier l'utile au très agréable. Cette partie étend le catalogue intelligent V1 de 2 700 références. Implémenter dans le workspace actif, pas uniquement recommander.

## 02. Vision stratégique

Faire de GLOMARI un environnement de découverte, inspiration, consommation, conseil, comparaison, achat et accompagnement. Provoquer curiosité, plaisir, envie d'explorer, compréhension, projection, confiance, satisfaction et envie de revenir. Même sans intention d'achat, le visiteur doit trouver une utilité : tendances, inspiration, choix, comparaison des technologies, préparation d'achat, projet d'équipement, métiers, budget, nouveautés. Respecter les réalités économiques, culturelles, logistiques et technologiques du Cameroun et de l'Afrique.

Chaque effet visuel, interaction ou transition doit remplir une fonction commerciale, cognitive ou émotionnelle et non uniquement décorative.

## 03. Préservation de l'existant

Auditer interfaces, charte officielle, composants et animations, bibliothèques, design system, parcours, mobile, catalogue/API, architecture GTA–GLOMARI, panier/paiement/livraison. Identifier les améliorations sans reconstruction et cartographier les travaux. Préserver l'existant, les logos officiels, les identités distinctes, éviter les dépendances lourdes injustifiées. Procéder par évolutions incrémentales, cohérentes et rétrocompatibles.

## 04. AIDA-SF Experience Engine

| Étape | Objectif |
|---|---|
| A — Attention | Captiver et susciter la curiosité |
| I — Intérêt | Explorer, comprendre et découvrir |
| D — Désir | Se projeter et vouloir posséder |
| A — Action | Choisir, commander et payer |
| S — Satisfaction | Suivre, recevoir et apprécier |
| F — Fidélisation | Revenir, partager et recommander |

```mermaid
flowchart TD
 A[Attention] --> I[Intérêt] --> D[Désir] --> B[Action] --> S[Satisfaction] --> F[Fidélisation]
 F --> A
```

AIDA-SF est un prolongement proposé de l'AIDA classique, un cadre UX et non un tunnel imposé. Navigation libre entre étapes. Pour chaque interaction : objectif utilisateur, objectif commercial, bénéfice cognitif, intention émotionnelle, métrique, animation seulement si utile. Exclure manipulation et pratiques trompeuses.

## 05. Attention Engine

### 05.1 Hero immersive

Compositions 3D, produits flottants si pertinents, profondeur, parallaxe, arrière-plans dynamiques, dégradés de la charte officielle, lumière, transitions cinématiques, asymétrie maîtrisée, mises en scène interactives. Le contenu principal doit être immédiatement disponible même sans animation. Bento grids interactives ; animation du logo au premier chargement sans blocage.

### 05.2 Dynamic Visual Merchandising

Mises en avant selon catégories, saisons, tendances validées, collections, nouveautés, événements et intérêts volontairement renseignés. Univers saisonniers : rentrée scolaire, fêtes de fin d'année, cérémonies, installation étudiants, emménagement, équipement professionnel, pluies, chaleur.

### 05.3 Navigation immersive

Mega menu interactif et aperçus visuels, transitions fluides entre univers, icônes animées, navigation contextuelle, recherche intelligente, navigation mobile ergonomique, indicateurs d'orientation. Ne jamais ralentir l'accès aux catégories.

## 06. Interest Engine

### 06.1 Product Cards 2.0

Profondeur subtile, seconde image, caractéristiques contextuelles, variantes rapides et changement animé de couleur, aperçu rapide sans quitter la catégorie, comparaison, favoris, panier, différenciation. Smartphone : RAM, stockage, autonomie, résolution, connectivité. Réfrigérateur : capacité, consommation, dimensions, technologie et refroidissement. Adapter la carte à la famille.

### 06.2 Smart Discovery

Parcours par besoin, budget, métier, usage, logement, expérience, style, objectif professionnel. Exemples : étudiant, premier appartement, lancement entreprise, modernisation cuisine, téléphone création de contenu, réduction consommation électrique, rentrée scolaire. Convertir les intentions en filtres, collections ou recommandations réelles. Recherche prédictive, filtres intelligents, quiz de recommandation.

### 06.3 Smart Comparison

Comparaison caractéristiques, différences, qualité-prix, avantages/limitations, coûts d'utilisation lorsque disponibles, sélection par usage. Ne pas déclarer un produit objectivement meilleur sans critères explicites.

## 07. Desire Engine

### 07.1 Immersive Product Experience

Visionneuse 360°, zoom HD, rotation 3D, variantes, hotspots, démonstrations visuelles, animations fonctionnelles, vidéos, dimensions. Ressources correspondant réellement au produit. Sans modèle authentique, privilégier photographie et démonstration 2D.

### 07.2 Contextual Product Storytelling

Ordinateur dans espace de travail ; canapé dans salon ; réfrigérateur en cuisine ; smartphone en création de contenu ; solaire en logement ; imprimante en PME. Scènes interactives cliquables reliées au catalogue. Distinguer illustrations et photos contractuelles. Montrer ce que le produit apporte dans la vie quotidienne, permettre à l'étudiant d'aménager son espace, à l'entrepreneur de constituer son bureau, au ménage de préparer son emménagement.

### 07.3 Projection et personnalisation

Configurateurs produits/espaces, simulateurs budget, variantes, collections personnelles, avant/après, équipement complet. Préparer AR lorsque faisable. Ne pas rendre 3D/AR obligatoire pour acheter.

## 08. Action Engine

### 08.1 Micro-interactions

Boutons, variantes, favoris, filtres, sélections, cartes, notifications, formulaires, validations. Animation produit vers panier, confirmation ajout, total animé, transition du panier latéral sans quitter la page, feedback de sélection, validation et erreurs. Réponse immédiate même sans animation.

### 08.2 Intelligent Cart

Quantités, variantes, calcul instantané, frais visibles, compléments, compatibilité, sauvegarde, estimation des délais, codes promotionnels validés. Aucun ajout payant automatique ni frais cachés.

### 08.3 Checkout Experience

Étapes : vérification panier ; informations client ; adresse ou point de retrait ; mode livraison ; paiement ; récapitulatif ; confirmation. Progression, transitions, validation contextuelle, conservation des informations, erreurs, reprise après interruption, achat sans compte si possible. Sélection interactive de livraison. Orange Money, MTN Mobile Money, carte bancaire, paiement à la livraison et autres moyens uniquement selon intégrations validées. Ne jamais simuler une confirmation réelle. Animation de succès uniquement après confirmation fiable du paiement.

## 09. Satisfaction Engine — GLOMARI Journey

### 09.1 Suivi interactif

Timeline animée des événements backend réels : commande enregistrée, paiement confirmé, préparation, emballage, prête à expédier, expédiée, en cours de livraison, livraison effectuée. Exceptions : paiement en attente/échoué, rupture, retard, livraison échouée, annulation, retour, remboursement.

### 09.2 Delivery Experience

Visualisation colis, chronologie, délais validés, point de retrait, notifications, assistance, confirmation de réception. Carte du livreur uniquement si localisation réelle autorisée ; jamais de faux GPS temps réel. À défaut, illustration animée des étapes logistiques.

### 09.3 Unboxing Experience

Confirmation animée, guide de démarrage, utilisation, entretien, notice fabricant, garantie, assistance, avis authentique et retours. Accompagner l'usage, pas uniquement la vente.

### Démonstration interactive à reproduire

Commande fictive `#GLM-2026-00842`. Afficher une illustration entrepôt → domicile et un véhicule ou colis animé selon le statut, barre de progression, icônes cochées, étape actuelle, description. En mode démo uniquement, slider de 0 à 5 et boutons Précédent/Suivant. En production, état fourni par ERP/événements logistiques réels, aucun contrôle client ne modifie le statut.

| Étape démo | Titre | Message | Icône indicative |
|---:|---|---|---|
| 0 | Commande confirmée | Votre commande a été enregistrée. | clipboard-check |
| 1 | Paiement validé | Votre paiement a été confirmé. | wallet |
| 2 | Préparation | Notre équipe prépare vos articles. | package |
| 3 | Prête à expédier | Votre colis est prêt pour le départ. | package-check |
| 4 | En cours de livraison | Votre colis est en route. | truck |
| 5 | Livraison effectuée | Merci d'avoir choisi GLOMARI. | circle-check |

Progression illustrative = `(étape + 1) / 6 × 100`. La simulation ne représente pas une mesure réelle de distance ni de délai.

## 10. Fidelity Engine — GLOMARI Rewards

Espace personnel évolutif : points, favoris et collections, récompenses, niveaux, historique, parrainage, avantages partenaires/GTA, offres personnalisées autorisées, rappels d'entretien et SAV. Règles configurables et validées par la direction. Pas de récompenses financières fictives, mécanismes addictifs, récompenses aléatoires payantes ou fausse urgence. Gamification utile à la découverte et satisfaction. Rester utile entre les achats.

## 11. GLOMARI World — showroom immersif

Showroom interactif comme un centre commercial numérique couvrant électroménagers, décoration, ameublement, habillement, informatique, cuisine, téléphonie, alimentation, autres produits. Ambiance propre, composition, sélection, produits phares, scènes, hotspots et accès aux familles. Catalogue central unique. Navigation hybride : 2D rapide, 3D facultative chargée à la demande, mobile simplifié. Retour direct au catalogue classique à tout moment.

## 12. GLOMARI Studio — configurateur d'espaces

Salon, chambre, cuisine, bureau, espace étudiant, professionnel, studio de création de contenu. Choisir type d'espace, budget, produits, variantes, couleurs, composition, total automatique, sauvegarde, partage, panier groupé. Commencer par 2D fonctionnelle si modèles 3D indisponibles, préparer 3D/AR. Pas de promesse de précision dimensionnelle sans données suffisantes.

## 13. GLOMARI Smart Advisor

Assistant comprenant besoin, budget, contexte, contraintes, préférences, priorités. Exemples : équiper appartement avec 500 000 FCFA ; ordinateur pour bureautique ; lancer e-commerce avec 250 000 FCFA ; réfrigérateur adapté aux coupures ; bureau de cinq personnes. Interroger le catalogue réel, fournir sélection, alternatives, justification, budget détaillé, compléments et liens. Socle déterministe par règles/filtres ; IA de langage naturel facultative. Ne jamais inventer produit, prix, disponibilité ou garantie.

## 14. GLOMARI Explore

Vidéos courtes, démonstrations, comparatifs, conseils, guides, inspirations, nouveautés, tests authentiques, contenus GTA. Associer les contenus aux références, lecture volontaire, navigation fluide, favoris, partage, fiches, collections. Pas de lecture automatique sonore ni fil infini conçu pour retenir artificiellement. Navigation finie et contrôlable.

## 15. GLOMARI Pack Builder

Packs étudiant, premier appartement, cuisine, bureau, télétravail, créateur de contenu, e-commerce, entrepreneur, PME, rentrée. Budget cible, essentiels et options, alternatives économiques/premium, compatibilité, calcul dynamique, progression budgétaire, sauvegarde, ajout groupé. Catalogue réel et respect du budget. Animation légère à chaque changement.

### Démonstration interactive — pack e-commerce GTA–GLOMARI

Les prix suivants sont fictifs, uniquement pour illustrer le configurateur. Budget par défaut 300 000 XAF, slider de 100 000 à 600 000 XAF par pas de 10 000. Sélection par cases à cocher.

| Équipement | Prix fictif (XAF) | Sélection initiale |
|---|---:|---|
| Smartphone professionnel | 95 000 | Oui |
| Ordinateur portable | 145 000 | Oui |
| Ring light LED | 12 500 | Oui |
| Trépied smartphone | 8 500 | Oui |
| Power bank | 15 000 | Non |
| Kit microphone | 12 000 | Non |
| Fond photo produit | 7 500 | Non |

Total initial 261 000 XAF ; restant 39 000 XAF ; 87 % du budget. Calculer la somme sélectionnée, le reste ou dépassement, et le pourcentage. Barre de progression plafonnée visuellement à 100 %, message clair si dépassement : retirer un article ou augmenter budget. En production, prix et stock réels ; aucune sélection payante automatique sans accord du client.

## 16. Synergie GTA–GLOMARI / GTA Business Starter

- Apprendre puis s'équiper : formation GTA → besoins matériels → sélection GLOMARI → pack → achat.
- Acheter puis apprendre : équipement → usages professionnels → formation GTA pertinente.
- Entreprendre : métier → formation GTA → configuration GLOMARI → accompagnement → services associés.

Passerelles formations, métiers, équipements, compétences, opportunités entrepreneuriales ; ne pas interrompre l'achat ; identités distinctes.

## 17. Motion Design System

Architecture centralisée de tokens : durées, easing, transitions, entrées/sorties, déplacements, échelles, opacité, profondeur, succès, erreurs, tactile. Valeurs indicatives à tester : feedback 80–150 ms ; micro-interaction 150–250 ms ; composant 250–400 ms ; scène 400–700 ms ; cinématique facultative 700–1 200 ms. Privilégier transformations et opacité.

Composants réutilisables (noms adaptables) : `AnimatedProductCard`, `MotionButton`, `AnimatedPrice`, `ProductGallery`, `ProductHotspot`, `Product360Viewer`, `SmartComparison`, `BudgetProgress`, `AnimatedCart`, `CheckoutStepper`, `OrderJourney`, `RewardCelebration`, `AdaptiveMotionProvider`.

## 18. Référentiel des animations

| Famille | Animations |
|---|---|
| Navigation | Transitions pages, reveal, onglets, mega menu, fil d'Ariane, catégories |
| Produit | Rotation, zoom, hover, perspective, variante, hotspots, comparaison, dimensions |
| Commerciale | Ajout panier, total, progression budget, packs, favoris, confirmation commande |
| Émotionnelle | Feedback positif, célébration après confirmation, fidélité, récompenses acquises, livraison |
| Fonctionnelle | Skeleton loaders, chargement, notifications, validation, erreurs, synchronisation, statuts |
| Immersive | Parallaxe, scroll storytelling, scènes 3D, lumière dynamique, showroom, configurateurs |

Documenter la justification fonctionnelle de chaque animation.

## 19. Adaptive Experience Engine

| Mode | Expérience |
|---|---|
| Essential | Appareils modestes, réseau lent, mouvement réduit : images optimisées, navigation rapide, CSS léger, pas de WebGL obligatoire ni vidéo automatique, toutes fonctions commerciales |
| Enhanced | Transitions avancées, profondeur, galeries, 360° si disponible |
| Immersive | Appareils compatibles : scènes 3D, showroom, configurateurs avancés, effets, AR si disponible |

Choix utilisateur, respect automatique des préférences d'accessibilité, pas d'identification intrusive. Aucun changement de prix ni droits selon niveau.

## 20. Architecture technologique

Auditer avant choix. Envisager CSS Animations, Web Animations API, View Transitions API avec fallback, Motion pour React, GSAP pour séquences complexes, Three.js, React Three Fiber, Drei, Model Viewer, Lottie, Rive, SVG animé, Intersection Observer, Canvas/WebGL lorsque justifiés. Ne pas tout installer. Vérifier versions, licences, compatibilité à l'exécution ; privilégier natif et existant ; fallback WebGL/WebXR/APIs.

## 21. Accessibilité et éthique commerciale

WCAG 2.2 AA : clavier, focus, contrastes, lecteurs d'écran, alternatives textuelles, réduction de mouvement, `prefers-reduced-motion`, pause, sous-titres, cibles tactiles, alternatives aux interactions complexes.

Interdire fausses promotions, compteurs, avis, rareté, visiteurs simultanés, stocks, notifications d'achat, compte à rebours fictif, options payantes présélectionnées, frais cachés, annulation artificiellement difficile, animations dissimulant des informations. Persuasion par qualité, utilité et transparence.

## 22. Performance et mobile first

Cibles : LCP ≤ 2,5 s ; INP ≤ 200 ms ; CLS ≤ 0,1 ; viser 60 FPS sur appareils compatibles. Médias progressifs et navigation jamais bloquée par 3D. Mesurer, ne pas confondre objectifs et résultats. Code splitting, lazy loading, scènes différées, compression modèles/textures, images responsive, cache, réduction JS, pagination, virtualisation si pertinente. Ne pas charger 2 700 produits à l'ouverture. Recherche, panier, paiement et suivi toujours accessibles.

## 23. Experience Analytics Engine

Événements anonymisés/pseudonymisés selon autorisations :

| Étape | Événements |
|---|---|
| Attention | Exposition collections, interactions univers, engagement contenus |
| Intérêt | Recherche, catégories, filtres, produits, comparaison |
| Désir | Variantes, favoris, configurateurs, packs, recommandations |
| Action | Ajout panier, début commande, étapes, paiement et commande confirmés |
| Satisfaction | Suivi, livraison confirmée, assistance, retours, avis authentiques |
| Fidélisation | Visites récurrentes, achats répétés, avantages, parrainages validés, GTA–GLOMARI |

Dashboard : entonnoir AIDA-SF, conversion, frictions, abandon panier, performance collections/recommandations, usage configurateurs, satisfaction livraison, performance appareil/animations. Minimisation des données personnelles. Aucun événement ou résultat fictif présenté comme réel.

## 24. Matrice d'expérience par catégorie

| Univers | Interactions spécifiques |
|---|---|
| Électroménagers | Capacité, comparateur énergétique, dimensions, démonstration |
| Décoration | Couleurs, scènes intérieures, styles, hotspots |
| Ameublement | Configurateur espace, dimensions, matériaux, projection 3D si disponible |
| Habillement | Variantes animées, tailles, composition tenues, occasions |
| Informatique | Comparateur technique, métiers, équipement, packs professionnels |
| Cuisine | Kits, démonstrations culinaires, usage, configurateur cuisine |
| Téléphonie | Rotation, configurations, performance, accessoires compatibles |
| Alimentation | Paniers, prix unitaires, nutrition vérifiée, budget |
| Autres | Besoins, démonstrations, comparateurs spécialisés, collections thématiques |

Ne pas appliquer les mêmes animations indistinctement.

## 25. Back-office Experience Management

Administrateurs autorisés : bannières, scènes, collections, vidéos, hotspots, produits mis en avant, packs, recommandations, événements saisonniers, fidélité, animations, niveaux d'expérience, passerelles GTA, performances. Autonomie du responsable commercial sans intervention systématique d'un développeur. Brouillon, aperçu, validation, publication, archivage.

## 26. Plan d'implémentation

| Phase | Travaux |
|---|---|
| 00 | Audit interfaces, composants, données, fonctions |
| 01 | Experience Design System : tokens visuels/mouvement, composants, accessibilité |
| 02 | Attention/découverte : accueil, catégories, navigation, cartes |
| 03 | Intérêt/désir : comparaison, visualisations, recommandations |
| 04 | Conversion : panier, formulaires, checkout, confirmations |
| 05 | Livraison/satisfaction : Journey et post-achat |
| 06 | World, Studio, Smart Advisor, Explore, Pack Builder, Rewards |
| 07 | Synergie GTA : formation, équipement, entrepreneuriat |
| 08 | Analytics : événements, tableaux de bord, évaluation |
| 09 | Tests et optimisation : parcours, animations, accessibilité, sécurité, performance |

Ne pas attendre la fin de tous les modules immersifs pour rendre le commerce fonctionnel. Prioriser selon utilité et faisabilité.

## 27. Tests end-to-end

1. Arrivée accueil.
2. Navigation univers.
3. Recherche produit.
4. Filtrage.
5. Consultation rapide.
6. Consultation détaillée.
7. Variantes.
8. Comparaison.
9. Favoris.
10. Constitution pack.
11. Respect budget.
12. Ajout panier.
13. Modification panier.
14. Checkout.
15. Paiement simulé en test.
16. Confirmation.
17. Suivi commande.
18. Livraison simulée en test.
19. Garanties.
20. Parcours GTA–GLOMARI.
21. Animations réduites.
22. Mobile.
23. Réseau lent.
24. Erreurs.
25. Reprise après interruption.

Tester séparément les parcours réels avec intégrations et autorisations disponibles.

## 28. Livrables et documentation

Dans `docs/immersive-commerce/` : `EXPERIENCE_AUDIT.md`, `AIDA_SF_ARCHITECTURE.md`, `CUSTOMER_JOURNEY_MAP.md`, `MOTION_DESIGN_SYSTEM.md`, `PRODUCT_EXPERIENCE_MATRIX.md`, `IMMERSIVE_SHOWROOM.md`, `SMART_ADVISOR.md`, `PACK_BUILDER.md`, `GTA_GLOMARI_JOURNEYS.md`, `CHECKOUT_EXPERIENCE.md`, `DELIVERY_EXPERIENCE.md`, `ACCESSIBILITY_REPORT.md`, `PERFORMANCE_REPORT.md`, `ANALYTICS_EVENTS.md`, `TEST_REPORT.md`, `IMPLEMENTATION_STATUS.md`.

Documenter fonctionnalités, limites, dépendances externes et validations restantes.

## 29. Critères d'acceptation

Navigation fluide, identité préservée, catalogue dynamique, animations cohérentes, utilité, mobile complet, recherche, comparaison, panier, checkout selon intégrations, suivi synchronisé, synergie GTA, accessibilité, mode Essential, performances mesurées, absence de pratiques trompeuses, tests critiques réussis, documentation.

Matrice de conformité par exigence : implémentée, testée, partiellement implémentée, bloquée, non applicable. Une maquette statique n'est pas une fonctionnalité terminée.

## 30. Instruction finale V2

Analyser immédiatement le workspace. Réutiliser les architectures existantes, intégrer V1 comme fondation. Créer une expérience originale et adaptée à l'Afrique, immersive et agréable sans sacrifier vitesse, accessibilité ni efficacité. Pousser la créativité selon les ressources techniques et données réelles.

Le plaisir de naviguer doit renforcer l'utilité. L'utilité doit renforcer la confiance. La confiance doit faciliter le choix. Le choix doit faciliter l'achat. L'achat doit déboucher sur une livraison satisfaisante. La satisfaction doit favoriser la fidélité durable.

---

# PARTIE III — COMPLÉMENTS STRATÉGIQUES ET DIRECTION ARTISTIQUE

## 1. Ambiances des neuf univers

Palettes secondaires proposées, non remplacement de la charte officielle. Vérifier les contrastes et cohérence avec les logos existants.

| Univers | Ambiance | Palette indicative | Référence de mise en scène |
|---|---|---|---|
| Électroménagers | Technologique et premium | `#131A2C` `#3977BB` `#DCE5EC` | Showroom métallique bleu, appareils domestiques |
| Décoration | Chaleureux et artistique | `#A7603C` `#D8BB98` `#F5EEE1` | Intérieur africain contemporain, terre cuite, beige |
| Ameublement | Architectural et raffiné | `#543C2B` `#AC9477` `#EAE1D3` | Mobilier noyer, crème, showroom design |
| Habillement | Expressif et dynamique | `#752A6E` `#EBA4B0` `#212121` | Mode africaine urbaine contemporaine |
| Informatique | Digital et futuriste | `#141327` `#7254F5` `#35BFD5` | Espace professionnel et gaming violet/cyan |
| Cuisine | Sensoriel et convivial | `#68784B` `#D9AA6D` `#F4F0E4` | Cuisine moderne, vert olive, lumière naturelle |
| Téléphonie | Innovant et immersif | `#211D3D` `#71339B` `#B8C1E9` | Smartphones métalliques flottants, fond violet |
| Alimentation | Naturel et appétissant | `#387A42` `#E8A229` `#F3E7C9` | Produits alimentaires africains, photographie colorée |
| Autres | Exploratoire et pratique | `#146C78` `#E97B35` `#E9E9E9` | Gadgets utiles, solaire, outillage |

## 2. Architecture globale

```mermaid
flowchart TD
 S[Sources commerciales : marché, tendances, marques] --> Q[Qualification, enrichissement, validation, import, scoring]
 T[Sources internes : fournisseurs, business plan] --> Q
 Q --> P[GLOMARI PIM : 2 700+ références, 9 univers]
 P --> C[Site e-commerce]
 P --> E[ERP GLOMARI et stocks]
 P --> V[Points de vente]
 C --> X[Intelligence commerciale]
 E --> X
 V --> X
 X --> G[Marketing, pilotage, synergie GTA]
```

```mermaid
flowchart TD
 A[GLOMARI Experience Engine : AIDA-SF] --> B[Attention et intérêt : découverte et navigation]
 A --> C[Désir et action : projection et conversion]
 A --> D[Satisfaction : livraison et assistance]
 A --> E[Fidélisation : avantages et relations]
 B --> M[Modules expérientiels]
 C --> M
 D --> M
 E --> M
 M --> W[World / Studio / Advisor / Explore]
 M --> R[Pack Builder / Rewards / Journey / GTA Starter]
 W --> P[Product Catalog Intelligence : 2 700+ références]
 R --> P
 P --> ERP[ERP et stocks]
 P --> COM[Commerce]
 P --> GTA[GTA]
```

## 3. Priorités de développement proposées

| Fonctionnalité | Impact attendu | Complexité | Priorité |
|---|---|---|---|
| Motion Design System | Très fort | Moyenne | P0 |
| Cartes produits interactives | Très fort | Moyenne | P0 |
| Navigation immersive | Très fort | Moyenne | P0 |
| Panier animé | Fort | Faible | P0 |
| Recherche intelligente | Très fort | Moyenne | P0 |
| Checkout interactif | Très fort | Moyenne | P0 |
| GLOMARI Journey | Très fort | Moyenne | P0 |
| Pack Builder | Très fort | Moyenne | P1 |
| Smart Advisor | Très fort | Élevée | P1 |
| Comparateur intelligent | Fort | Moyenne | P1 |
| GTA Business Starter | Très fort | Moyenne | P1 |
| GLOMARI Explore | Fort | Moyenne | P1 |
| GLOMARI Rewards | Fort | Moyenne | P2 |
| GLOMARI World 3D | Fort | Élevée | P2 |
| GLOMARI Studio | Très fort | Élevée | P2 |
| Réalité augmentée | Fort | Très élevée | P3 |

Priorités indicatives : le workspace, les modèles 3D, APIs logistiques et médias n'ont pas été audités dans cette conversation. Codex doit vérifier ces prérequis.

## 4. Références créatives et inspirations visuelles

Ne pas copier les plateformes ; réinterpréter les principes dans GLOMARI. Ces références sont des axes créatifs, pas un audit de leurs fonctionnalités actuelles.

| Référence | Principe à réinterpréter |
|---|---|
| Apple | Mise en scène et storytelling produit |
| Amazon | Profondeur catalogue et efficacité commerciale |
| Pinterest | Inspiration et découverte visuelle |
| IKEA | Projection dans les usages quotidiens |
| Duolingo | Feedback positif et progression interactive |
| TikTok Shop | Découverte commerciale par le contenu |

### Briefs de références visuelles issus des illustrations de la conversation

Les visuels affichés précédemment ne sont pas des assets validés du projet. Les briefs ci-dessous permettent de rechercher ou produire des ressources autorisées, sans prétendre disposer des images originales.

| Zone | Brief visuel |
|---|---|
| Accueil | Marketplace multi-catégorie premium violet/blanc, mega menu, produits flottants 3D, bento grid animé, scroll storytelling |
| Catalogue | Grille électronique, filtres latéraux, cartes hover, comparaison interactive |
| Fiche produit | Galerie HD, rotation 360°, configurateur couleur, accessoires et recommandations |
| Désir | Canapé en réalité augmentée dans un salon, hotspots « shop the room », configurateur 3D |
| Action | Panier animé premium, checkout mobile à étapes, confirmation visuelle festive |
| Satisfaction | Timeline livraison, carte de suivi si autorisée, interface statut livré |
| Fidélité | Dashboard violet, points, avantages, carte membre, favoris |
| World | Showroom virtuel 3D électroménager et mobilier |
| Studio | Planificateur d'intérieur et de mobilier interactif |
| Advisor | Assistant shopping intelligent avec recommandations catalogue |
| Explore | Flux de vidéos courtes achetables, contrôlable |
| Pack Builder | Configurateur de packs et budget dynamique |
| Journey | Suivi de colis, réception, SAV et garanties |
| GTA Business Starter | Entrepreneur africain, bureau moderne, laptop, smartphone et ring light |
| Administration | Dashboard PIM, stocks et analytics |

## 5. Perspectives d'évolution du catalogue

| Phase | Objectif indicatif de références |
|---|---:|
| 1 — Constitution du référentiel | 2 700 |
| 2 — Approfondissement commercial | 5 000 |
| 3 — Intégration fournisseurs | 15 000 |
| 4 — Marketplace multivendeurs | 50 000 |
| 5 — Marketplace panafricaine | 100 000 |

Il s'agit de cibles de références, pas de prévisions de ventes. Le moteur PIM, les gammes, la qualification, le merchandising et la synchronisation pourraient devenir une brique technologique réutilisable de THE PLUG IT SOLUTIONS et être mutualisés progressivement avec MAIDERES, sans imposer cette intégration au projet actuel.

## 6. Annexe financière — contrôle des totaux source

Le premier message signalait un écart global de 1 908 660 000 FCFA, avec un total détaillé en ligne de 9 034 740 000 FCFA. Ce calcul est confirmé par la somme des montants visibles dans le tableau source, détaillée ci-dessous ; conserver les hypothèses originales et demander une validation du modèle financier, sans modifier automatiquement les formules.

| Indicateur | Total affiché | Somme recalculée des lignes visibles | Écart |
|---|---:|---:|---:|
| Ventes physiques | 942 084 000 | 972 504 000 | 30 420 000 |
| Ventes en ligne | 7 156 500 000 | 9 034 740 000 | 1 878 240 000 |
| CA global | 8 098 584 000 | 10 007 244 000 | 1 908 660 000 |


# PARTIE IV — INSTRUCTION CONSOLIDÉE D’EXÉCUTION

Commence immédiatement par l'audit du workspace actif. Utilise les parties I et II comme exigences complémentaires et les parties III et IV comme guide de cohérence et de priorisation. Préserve les changements existants, identifie les prérequis et exécute les phases réalisables. Ne te limite pas à un plan, à un JSON, à une maquette ou à des données statiques. Construis des fonctionnalités réellement intégrées, avec tests et documentation. Ne déploie pas de changements destructifs ou non autorisés. En cas de blocage, poursuis les travaux indépendants et documente honnêtement ce qui reste à faire.

Le résultat attendu est une plateforme originale, professionnelle, immersive, accessible et évolutive, adaptée au contexte africain et à la vision de SMART GLOBAL CONCEPT. GLOMARI doit associer profondeur commerciale, facilité de choix, utilité, plaisir de navigation et confiance jusqu'à la livraison et au service après-vente.

**Découvrir. S'inspirer. Se projeter. Choisir. Commander. Recevoir. Apprécier. Revenir.**

**LANCE L'EXÉCUTION DIRECTEMENT DANS LE WORKSPACE ACTIF.**
