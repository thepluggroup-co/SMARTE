---

description: "Tâches de mise en œuvre du catalogue et de l’expérience GLOMARI V3"
---

# Tâches GLOMARI V3

**Entrées** [Spécification](spec.md) · [Plan](plan.md) · [Recherche](research.md) · [Modèle de données](data-model.md) · [Recette](quickstart.md) · Contrats [catalogue](contracts/cataloguepublic.md), [administration](contracts/administration.md) et [parcours](contracts/experience.md).

**Périmètre** Fonctionnalité `010-glomari-catalogue-experience` dans SMARTE. Les chemins de tâches partent de la racine de SMARTE, sauf mention explicite du dépôt voisin. Les nouveaux noms de code et numéros de migration sont des points de départ. Confirmer la numérotation après vérification de l’état du dépôt.

**Tests** La spécification demande des tests métier, de contrat et de parcours. Pour chaque scénario, écrire les cas ciblés avant l’implémentation correspondante et constater l’échec pour l’écart attendu. Les données d’essai utilisent un PostgreSQL dédié. Les suites qui recréent `erp_test` utilisent des instances distinctes si elles tournent ensemble.

## Format et chemins

`[P]` désigne un travail parallélisable après satisfaction des dépendances indiquées. `[US1]` à `[US6]` identifient les scénarios de la spécification. Les citations `Entité.champ` renvoient aux champs et règles du modèle. Le catalogue de sourcing et les rapports conservent les statuts provisoires, approuvés, publiés et prêts à la vente.

## Phase 1 — Préparation

**But** Figer le point de départ et reproduire les parcours existants en recette.

- [X] T001 Relever état Git, migration 0055, modifications locales, surfaces GLOMARI/GTA, redirection et stratégie de reprise de l’existant dans `docs/Catalogue intelligence/Audit initial.md` et `docs/Immersive commerce/Experience audit.md`.
- [X] T002 [P] Vérifier `npm.cmd run verifier-types`, le PostgreSQL de recette et les tests de base avec `tests/preparation.ts` et `.github/workflows/verification.yml`. Consigner scripts, versions et résultats dans `docs/Catalogue intelligence/Test report.md`.
- [X] T003 [P] Rejouer les parcours existants directement sur la vitrine SMARTE et via le relais historique, avec `scripts/apercu.ts`, puis relever les liens profonds, paiements factices, accès GTA et limites d’interface dans `docs/Immersive commerce/Test report.md`.

## Phase 2 — Fondations communes

**But** Mettre à disposition les accès, la configuration d’adoption et les bancs de test partagés.

- [X] T004 [P] Préparer les fabriques d’organisations et branches de test, le lieu et les identités habilitées et non habilitées dans `tests/catalogueoutils.ts`, à partir de `tests/outils.ts` et `tests/canaloutils.ts`.
- [X] T005 [P] Configurer l’automatisation navigateur sur les vitrines natives avec `playwright.config.ts`, `package.json` et `tests/parcours/catalogueoutils.ts`. Prévoir une base dédiée et un arrêt propre du service de recette.
- [X] T006 [P] Préparer le contrôle d’accès réutilisant `protege()`, `exigerSurEntite()`, les droits catalogue et marketing et le périmètre de la boutique dans `src/catalogueacces.ts`. Appliquer `organisation_id`, RLS forcée, clés composites et `erp_app` à chaque nouvelle table selon [data-model.md, cloisonnement et liens de branche](data-model.md#catalogue-preuves-et-qualification).
- [X] T007 Après T001 et T006, définir la configuration de recette et la bascule de lecture par boutique dans `src/serveur.ts` et `scripts/apercu.ts`. Prévoir une preuve de cohorte, l’adaptateur historique et l’isolement des commandes de démonstration.

**Point de contrôle** Les tests existants sont reproductibles ou leur écart est documenté. Les données et ouvertures d’essai sont isolées.

## Phase 3 — US1 · Qualifier et publier le catalogue (P1)

**But** Importer et qualifier des dossiers de manière reproductible, contrôler leur publication et préserver les SKU existants.

**Test indépendant** Préparer un lot avec deux variantes, un doublon, une relation orpheline et une fiche sans prix validé. Corriger, réimporter, publier une fiche autorisée, annuler un lot puis provoquer un conflit de révision.

### Tests

- [X] T008 [P] [US1] Écrire les tests de contrat de gestion, de diagnostic par ligne, d’annulation et d’export dans `tests/catalogueimport.test.ts`, avec le [contrat d’administration](contracts/administration.md) comme référence.
- [X] T009 [P] [US1] Écrire les tests d’intégrité de taxonomie, de parent et SKU, d’attributs typés et de cloisonnement dans `tests/cataloguemodele.test.ts`.
- [X] T010 [P] [US1] Écrire les tests de cohorte, de révision, de droits médias, de preuve alimentaire et de publication sur les lectures et les nouveaux achats dans `tests/cataloguepublication.test.ts`.
- [X] T011 [P] [US1] Préparer un registre de sources par famille et un lot candidat avec preuves d’identité, champs inconnus et écarts de provenance dans `docs/Catalogue intelligence/Data sources.md` et `integrations/glomari/catalogue/lotpilote.json`. Distinguer prix concurrents, demande, fournisseur et droits médias. Tracer les validations disponibles et à obtenir.

### Mise en œuvre

- [X] T012 [US1] Ajouter la taxonomie et le rattachement ERP dans `migrations/0056_cataloguetaxonomie.sql` et `src/cataloguetaxonomie.ts`, avec [data-model.md](data-model.md#catalogue-preuves-et-qualification) `Nœud de taxonomie.organisation`, `Nœud de taxonomie.branche`, `Nœud de taxonomie.code stable`, `Nœud de taxonomie.libellé`, `Nœud de taxonomie.parent`, `Nœud de taxonomie.rang`, `Nœud de taxonomie.état` et `Nœud de taxonomie.rattachement principal`.
- [ ] T013 [US1] Persister parents, SKU et définitions d’attribut dans `migrations/0057_catalogueintelligence.sql` et `src/cataloguefiches.ts`, avec contrôle des types, de la cardinalité et des collisions décrit dans [data-model.md](data-model.md#catalogue-preuves-et-qualification) pour `Fiche parent.UUID V3 stable`, `Fiche parent.clé canonique`, `Fiche parent.code univers/famille`, `Fiche parent.slug`, `Fiche parent.titre`, `Fiche parent.usages`, `Fiche parent.descriptions`, `Fiche parent.marque`, `Fiche parent.modèle`, `Fiche parent.gamme`, `Fiche parent.révision de travail`, `Fiche parent.révision publiée`, `SKU qualifié.UUID V3`, `SKU qualifié.code SKU stable`, `SKU qualifié.parent`, `SKU qualifié.modèle ou configuration`, `SKU qualifié.attributs contrôlés`, `SKU qualifié.identifiant fabricant`, `SKU qualifié.GTIN optionnel`, `SKU qualifié.version`, `SKU qualifié.lien nullable au SKU ERP`, `Définition d’attribut.clé`, `Définition d’attribut.famille`, `Définition d’attribut.type`, `Définition d’attribut.unité`, `Définition d’attribut.cardinalité`, `Définition d’attribut.caractère obligatoire`, `Définition d’attribut.possibilité de filtrer ou comparer` et `Définition d’attribut.exposition publique`.
- [ ] T014 [US1] Relier preuves, médias, prix observés et conditions de vente à une révision dans `migrations/0057_catalogueintelligence.sql` et `src/cataloguepreuves.ts`. Implémenter les règles [data-model.md](data-model.md#catalogue-preuves-et-qualification) de `Source et preuve.type`, `Source et preuve.URL ou référence interne`, `Source et preuve.partenaire`, `Source et preuve.provenance`, `Source et preuve.observation`, `Source et preuve.période`, `Source et preuve.lieu`, `Source et preuve.canal`, `Source et preuve.assertion`, `Source et preuve.objet`, `Source et preuve.révision`, `Source et preuve.auteur de revue`, `Source et preuve.confiance`, `Média.parent ou SKU`, `Média.position`, `Média.nature`, `Média.source`, `Média.droit`, `Média.expiration`, `Média.alt`, `Média.dimensions`, `Média.illustrations`, `Média.empreinte`, `Média.version`, `Observation de prix.objet`, `Observation de prix.montant entier`, `Observation de prix.devise XAF`, `Observation de prix.unité`, `Observation de prix.canal`, `Observation de prix.zone`, `Observation de prix.dates`, `Observation de prix.source`, `Observation de prix.nature observée/estimée/validée`, `Observation de prix.contexte promotion/conditionnement`, `Autorisation de vente.révision approuvée`, `Autorisation de vente.canal`, `Autorisation de vente.SKU`, `Autorisation de vente.preuve fournisseur`, `Autorisation de vente.prix et unité validés`, `Autorisation de vente.conditions de remise`, `Autorisation de vente.conformité pertinente` et `Autorisation de vente.validité`. Valider aussi `Autorisation de vente.composition`, `Autorisation de vente.allergènes`, `Autorisation de vente.origine`, `Autorisation de vente.conservation`, `Autorisation de vente.lots`, `Autorisation de vente.règles de péremption` et `Autorisation de vente.chaîne du froid` selon le même modèle.
- [X] T015 [P] [US1] Renseigner les neuf univers, les familles minimales et leurs clés stables dans `integrations/glomari/catalogue/categories.json`, `integrations/glomari/catalogue/families.json` et `docs/Catalogue intelligence/Product taxonomy.md`. Compter chaque parent dans son univers principal.
- [X] T016 [US1] Valider et normaliser les manifestes, identités, doublons, GTIN, attributs, liens et diagnostics ligne/champ, puis persister les relations et les observations de tendance importables pour T038 et T058 dans `migrations/0058_catalogueimports.sql` et `src/catalogueimport.ts`. Citer [data-model.md](data-model.md#catalogue-preuves-et-qualification) pour `Lot d’import.organisation`, `Lot d’import.branche`, `Lot d’import.UUID`, `Lot d’import.version`, `Lot d’import.empreinte du contenu canonique`, `Lot d’import.auteur`, `Lot d’import.état`, `Lot d’import.compteurs`, `Lot d’import.diagnostics par feuille/ligne/champ` et `Lot d’import.révisions appliquées`.
- [X] T017 [US1] Mettre en œuvre l’aperçu, l’application en une transaction, le reçu rejouable et le retour inverse conditionnel dans `src/catalogueimport.ts`. Vérifier les versions et dépendances aval à partir de [data-model.md](data-model.md#catalogue-preuves-et-qualification) `Lot d’import.état` et `Lot d’import.révisions appliquées` puis appliquer les [gardes d’annulation](data-model.md#%C3%A9tats-et-transactions).
- [X] T018 [US1] Implémenter la revue, l’adoption des UUID ERP, la publication de révision et son retrait dans `src/cataloguepublication.ts`. Conserver la dernière version publiée en édition selon [data-model.md](data-model.md#catalogue-preuves-et-qualification) `Fiche parent.révision de travail` et `Fiche parent.révision publiée`. Capturer avant bascule [data-model.md](data-model.md#%C3%A9tats-et-transactions) `Héritage.cohorte`. Appliquer les états de qualification, le mode `demo` et les gardes de retrait.
- [X] T019 [US1] Brancher la garde d’éligibilité et les événements de changement dans `src/canalenligne.ts`, `src/care.ts`, `src/precommandes.ts`, `src/mall.ts` et les migrations concernées. Couvrir médias, avis, stock public et nouveaux devis ou offres. Recontrôler au verrou posé sur le SKU et préserver les reçus, souscriptions et commandes historiques.
- [X] T020 [US1] Exposer fiches, transitions, imports et exports protégés dans `src/catalogueintelligence.ts` et enregistrer le module dans `src/serveur.ts`. Appliquer pagination des diagnostics, schémas de requête et erreurs du contrat d’administration.
- [X] T021 [US1] Livrer l’administration de qualification avec aperçu CSV/XLSX, erreurs, révisions, transitions et annulation dans `public/catalogueintelligence.js`, `public/fichiers.js`, `public/entrepots.js`, `public/index.html` et `public/app.js`. Réutiliser la lecture de tableur et les messages de l’ERP.
- [X] T022 [US1] Produire les exports JSON par objet, CSV maître et Excel protégés des formules dans `src/catalogueexports.ts` et un exécuteur reproductible dans `scripts/catalogueimport.ts`. Relier les fichiers, reçus et commandes de correction et d’annulation à `docs/Catalogue intelligence/Import guide.md` et `docs/Catalogue intelligence/Data dictionary.md`.
- [X] T023 [US1] Importer en recette un lot pilote vérifiable selon T011 et T022, publier les références éligibles, rejouer le lot et éprouver l’annulation de brouillons avec et sans conflit. Publier les mesures dans `docs/Catalogue intelligence/Validation report.md` et les vues d’architecture dans `docs/Catalogue intelligence/Catalogue architecture.md` et `docs/Catalogue intelligence/Erp integration.md`.
- [ ] T024 [US1] Constituer des lots successifs à partir de preuves par modèle puis les intégrer selon T023. Mettre à jour `integrations/glomari/catalogue/products.json`, `integrations/glomari/catalogue/productvariants.json` et les exports `brands.json`, `attributes.json`, `productrelations.json`, `productprices.json`, `producttrends.json`, `productsources.json`, `cataloguemaster.csv`, `cataloguemaster.xlsx` et `cataloguevalidation.json` dans `integrations/glomari/catalogue/exports/`. Mesurer par univers l’avancement vers les 300 parents vérifiés et dresser les écarts dans `docs/Catalogue intelligence/Validation report.md`. Lancer cette collecte dès le jalon pilote, en parallèle des travaux logiciels indépendants sur une autre base de recette.
- [X] T025 [P] [US1] Calculer le rapprochement du plan d’affaires et les règles de qualification des fourchettes, médianes et historiques par canal dans `docs/Catalogue intelligence/Pricing strategy.md`. Conserver l’écart de 1 908 660 000 FCFA à valider et les hypothèses sources.

**Point de contrôle** Les testeurs peuvent qualifier un lot, le rejouer et bloquer une offre inéligible. L’achèvement du référentiel complet exige les volumes et preuves de SC-001.

## Phase 4 — US2 · Découvrir, rechercher et comparer (P1)

**But** Trouver des fiches publiées sans charger tout le catalogue, consulter une variante et comparer des offres pertinentes.

**Test indépendant** Charger deux pages de produits de recette, exercer les six recherches et une correction de faute, filtrer par plafond réel, ouvrir une fiche par lien direct et comparer deux fiches au clavier.

### Tests

- [X] T026 [P] [US2] Écrire les tests du contrat public, des six requêtes, de la stabilité du curseur, du TTC et des projections fermées dans `tests/cataloguerecherche.test.ts`. Couvrir paliers fractionnaires multiples, changement de date à Douala, promotions, égalité de tri, lieu et variantes hors budget. Complété le 9 décembre 2026 : lieu servi et stock vendable, promotions au jour de Douala et curseur périmé, variante hors budget.
- [X] T027 [P] [US2] Écrire les tests navigateur d’univers, filtre, pagination, lien UUID hors page, suggestions accessibles, comparaison, favoris et restauration de recherche dans `tests/parcours/catalogue.spec.ts`.
- [X] T028 [P] [US2] Écrire les tests des fiches canoniques, du sitemap et du retrait d’un média ou d’une fiche dans `tests/catalogueseo.test.ts`, y compris l’aperçu exclu de l’indexation. Complété le 9 décembre 2026 : retrait d’une photo de la fiche et indexation réservée à l’organisation par défaut.

### Mise en œuvre

- [X] T029 [US2] Vérifier la disponibilité de `pg_trgm` et ajouter les index et la recherche déterministe dans `migrations/0059_cataloguerecherche.sql` et `src/cataloguerecherche.ts`. Normaliser le texte, traiter les alias et fautes simples, distinguer SKU exact et mots clés, et choisir les candidats en restant dans la branche.
- [X] T030 [US2] Calculer le TTC groupé avec les règles SMARTE dans `src/commerce.ts` et `src/cataloguerecherche.ts`. Filtrer et trier les parents d’après le prix minimum des SKU correspondants avant la pagination. Hydrater seulement la page et vérifier la parité avec le devis.
- [X] T031 [US2] Servir taxonomie, produits, fiche, références et suggestions V3 dans `src/cataloguepublic.ts` et `src/serveur.ts`. Borner listes et requêtes, valider le lieu, restituer le curseur périmé et charger les disponibilités via SMARTE. Conserver les champs publics de [data-model.md](data-model.md#r%C3%A9f%C3%A9rentiel-pr%C3%A9serv%C3%A9) `Quantité vendable et livraison.quantité par lieu`.
- [X] T032 [US2] Persister le socle des collections et exposer les lectures publiées dans `migrations/0059_cataloguerecherche.sql` et `src/cataloguecollections.ts`. Appliquer [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) `Collection et expérience.identifiant`, `Collection et expérience.révision`, `Collection et expérience.contenu`, `Collection et expérience.univers`, `Collection et expérience.placement`, `Collection et expérience.dates`, `Collection et expérience.statut` et `Collection et expérience.références de médias et d’offres`. Alimenter les sélections autorisées et les entrées saisonnières depuis les données publiées.
- [X] T033 [US2] Servir la fiche HTML indexable, les redirections de slug et le sitemap dans `src/catalogueseo.ts` et `src/serveur.ts`. Générer titres, descriptions et données structurées uniquement pour les fiches publiques et empêcher leur indexation en aperçu. Appliquer la révocation des médias et le visuel de repli.
- [X] T034 [US2] Introduire les états et commandes de recherche dans `public/marketplaces/recherche.js` et `public/marketplaces/glomari.html`. Afficher page initiale, filtres par usage, famille, prix et lieu, suggestions, états vide/erreur et historique local facultatif. Synchroniser l’URL, gérer les requêtes concurrentes et les curseurs périmés.
- [X] T035 [US2] Adapter `public/marketplaces/marketplaces.js`, `public/marketplaces/marketplaces.css` et `public/marketplaces/glomari.html` aux neuf univers, aux fiches, aux sélections publiées et aux variantes. Charger les médias sur demande, montrer la disponibilité et l’information justifiée et conserver les liens UUID et panier hors page.
- [X] T036 [US2] Intégrer la consultation d’une page V3 et le contrôle d’adoption dans `public/marketplaces/marketplaces.js` et `src/serveur.ts`. Vérifier la compatibilité avec l’ancien catalogue, les contextes d’organisation, la redirection et le GTA natif. Consigner la comparaison dans `docs/Catalogue intelligence/Validation report.md`.
- [X] T037 [US2] Construire le comparateur de famille, les favoris et les articles récents dans `public/marketplaces/comparaison.js` et `public/marketplaces/glomari.html`. Afficher les unités compatibles et les attributs manquants. Appliquer [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) `Préférence et favori.SKU ou parent favori` et `Préférence et favori.récents`.
- [X] T038 [US2] Lire les compléments et alternatives importés et gérer leurs motifs vérifiables dans `src/cataloguerelations.ts` et les relier à `src/cataloguepublic.ts`. Mettre en œuvre [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) `Relation produit.parent ou SKU source`, `Relation produit.cible`, `Relation produit.type complément/alternative/compatibilité`, `Relation produit.preuve` et `Relation produit.justification`. Retirer les cibles périmées.
- [ ] T039 [US2] Valider le jalon de navigation et le test mobile avec dix participants. Reporter les six recherches, résultats accessibles et écarts observés dans `docs/Immersive commerce/Accessibility report.md` et `docs/Immersive commerce/Customer journey map.md`.

**Point de contrôle** T031–T036 forment le socle B du catalogue. Livrer la comparaison enrichie et les recommandations avec le lot C sans retarder US3.

## Phase 5 — US3 · Commander et suivre la remise (P1)

**But** Commander un SKU au prix et au stock SMARTE puis suivre ses étapes, avec reprise et états d’erreur.

**Test indépendant** Faire deux demandes concurrentes sur le dernier SKU, rejouer la confirmation gagnante, vérifier l’attente d’un avis de paiement, puis suivre un colis de recette jusqu’à remise ou échec.

### Tests

- [X] T040 [P] [US3] Étendre les tests du devis, de la concurrence, du rejeu, des transactions et du suivi par jeton dans `tests/commandesglomari.test.ts`, `tests/canalcommandes.test.ts` et `tests/cataloguejourney.test.ts`. Vérifier le montant, l’autorisation et la lecture des commandes antérieures.
- [ ] T041 [P] [US3] Écrire les parcours navigateur commande, erreurs, retour de paiement, reprise de session, mouvement réduit et démonstration six étapes dans `tests/parcours/commande.spec.ts`.

### Mise en œuvre

- [X] T042 [US3] Vérifier et compléter le raccordement devis et réservation de `src/canalenligne.ts` avec les prix, frais, stock et éligibilité après verrouillage, selon [data-model.md](data-model.md#%C3%A9tats-et-transactions) `Vente.TTC`, `Vente.frais`, `Vente.quantité` et `Vente.reçu`. Préserver la compatibilité de la confirmation 0055 et le refus d’une tentative dont le contenu a changé.
- [X] T043 [US3] Adapter panier, quantités, variantes, progression des étapes et reprise dans `public/marketplaces/commande.js` et `public/marketplaces/glomari.html`. Afficher les frais puis le total réel, les modes actifs et les erreurs. Stocker les références selon le contrat de parcours et conserver l’action explicite de confirmation.
- [X] T044 [US3] Exposer les phases de Journey dans `src/cataloguejourney.ts`, `src/pilotage.ts`, `src/paiementenligne.ts` et `src/canalenligne.ts`. Réutiliser les faits durables et autorisés ou prévoir `migrations/0060_cataloguejourney.sql` si leur conservation est insuffisante. Appliquer [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) `Étape de Journey.référence de commande`, `Étape de Journey.fait métier`, `Étape de Journey.date`, `Étape de Journey.source identifiée`, `Étape de Journey.ordre`, `Étape de Journey.statut` et `Étape de Journey.identifiant d’événement`.
- [X] T045 [US3] Suivre commande, paiement, préparation, remise et exceptions réelles dans `public/marketplaces/journey.js`, `public/marketplaces/commande.js` et `public/marketplaces/marketplaces.css`. En historique incomplet, afficher les faits disponibles et l’état courant. Donner accès aux notices, garanties et Care selon les informations autorisées. Complété le 9 décembre 2026 : étape « Remboursement effectué » après la sortie d’argent du trésorier.
- [X] T046 [US3] Ajouter à `public/marketplaces/journey.js` la démonstration distincte à six étapes, avec commande simulée, contrôles de progression et mouvement réduit. Conditionner notifications et géolocalisation à leurs preuves et autorisations. Documenter prestataires, règles de suivi et limites dans `docs/Immersive commerce/Delivery experience.md`.
- [X] T047 [US3] Rejouer les tests de paiement confirmé et en attente, modification de prix, dernière unité, reprise et historique. Documenter le parcours, les erreurs et l’état des intégrations dans `docs/Immersive commerce/Checkout experience.md` et `docs/Immersive commerce/Test report.md`.

**Point de contrôle** Le même achat produit un reçu unique. Le paiement confirmé et les faits de Journey viennent de SMARTE. Les commandes antérieures se suivent encore.


## Phase 6 — US4 · Composer un équipement et passer de GTA à GLOMARI (P2)

**But** Composer et ajuster un pack compatible, puis passer d’une formation à son équipement et inversement.

**Test indépendant** Depuis une formation publiée de recette, modifier le budget d’un pack, remplacer un SKU devenu indisponible, ajouter les choix confirmés au panier et ouvrir le lien inverse vers la formation.

### Tests

- [X] T048 [P] [US4] Écrire les tests de contrat pour les packs, l’éligibilité des offres, les règles du conseiller et les passerelles GTA dans `tests/cataloguepacks.test.ts`. Vérifier le remplacement, le recalcul du budget et l’absence de bonus sans règle validée.
- [X] T049 [P] [US4] Écrire le parcours de budget, reprise, dépassement, ajout groupé et navigation croisée dans `tests/parcours/packs.spec.ts`. Contrôler le total de 261 000 XAF de la démonstration et son isolement commercial.

### Mise en œuvre

- [X] T050 [US4] Relier packs publiés, composants et passerelles au socle des collections dans `migrations/0061_cataloguepacks.sql` et `src/cataloguepacks.ts`, en citant [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) `Pack et composition.définition métier`, `Pack et composition.budget indicatif`, `Pack et composition.composants essentiels ou facultatifs`, `Pack et composition.alternatives compatibles`, `Pack et composition.contraintes`, `Pack et composition.SKU`, `Pack et composition.quantités`, `Passerelle GTA.référence publique du cours`, `Passerelle GTA.formation/usage/compétence associé`, `Passerelle GTA.référence publique d’une collection, d’un pack ou d’un produit GLOMARI`, `Passerelle GTA.états`, `Passerelle GTA.dates` et `Passerelle GTA.règle d’éligibilité approuvée`. Complété le 9 décembre 2026 : contraintes du pack, compétence et pack visé par une passerelle (`cible`, pack publié seulement) dans `src/cataloguecollections.ts`, sans nouvelle migration (champs du contenu JSON).
- [X] T051 [P] [US4] Construire le conseiller déterministe dans `src/catalogueconseil.ts`. Exploiter budget, usage, besoin et contraintes confirmées. Rechercher les alternatives et justifier la sélection avec les champs publics. Utiliser les fixtures de contrat pour le développement indépendant du configurateur.
- [X] T052 [US4] Mettre en place Pack Builder dans `public/marketplaces/packs.js` et `public/marketplaces/glomari.html`, avec budget, quantités, compatibilité, reste, dépassement, sauvegarde et sélection explicite. Ajouter les SKU confirmés par le panier habituel dans `public/marketplaces/commande.js` pour reprendre le devis SMARTE.
- [X] T053 [US4] Brancher Smart Advisor, recommandations et GTA Business Starter dans `src/cataloguepublic.ts`, `src/pedagogie.ts`, `public/marketplaces/gta.html` et `public/marketplaces/marketplaces.js`. Relier uniquement des références publiques actives. Couvrir les liens indisponibles et les avantages arrivés à échéance.
- [X] T054 [US4] Livrer la simulation de budget avec les valeurs du prompt dans `public/marketplaces/packs.js` et `public/marketplaces/catalogues.js`. Documenter les cas de choix et le mode de calcul dans `docs/Immersive commerce/Smart advisor.md` et `docs/Immersive commerce/Pack builder.md`.
- [X] T055 [US4] Exercer SC-006 avec une formation et un pack en recette. Relever les preuves d’éligibilité, les cas directs et inverses et les dépendances externes dans `docs/Catalogue intelligence/Gta synergy.md` et `docs/Immersive commerce/Gta glomari journeys.md`.

**Point de contrôle** Un produit retiré entraîne une alternative ou un nouveau devis. L’utilisateur confirme chaque ajout groupé. L’inscription reste dans GTA.

## Phase 7 — US5 · Piloter la qualité et l’expérience (P2)

**But** Montrer les lacunes du catalogue, administrer les versions des contenus et mesurer le parcours AIDA-SF dans le bon périmètre.

**Test indépendant** Injecter quelques fiches incomplètes et un parcours identifié. Vérifier les preuves des scores, les états, la publication d’une sélection et le refus pour un rôle sans habilitation.

### Tests

- [X] T056 [P] [US5] Écrire les tests du contrat d’indicateurs, des transitions des contenus, du calcul de score et du cloisonnement des événements dans `tests/catalogueindicateurs.test.ts` et `tests/experienceevenements.test.ts`.
- [X] T057 [P] [US5] Écrire le parcours navigateur de publication, aperçu et lecture du tableau de bord dans `tests/parcours/pilotage.spec.ts`. Inclure un rôle sans habilitation et des données de parcours de recette.

### Mise en œuvre

- [X] T058 [P] [US5] Implémenter dans `src/cataloguetendances.ts` les six dimensions datées, les pondérations de FR-007, la confiance et les preuves disponibles. Appliquer [data-model.md](data-model.md#catalogue-preuves-et-qualification) `Qualification de tendance.objet`, `Qualification de tendance.périmètre`, `Qualification de tendance.date`, `Qualification de tendance.méthode versionnée`, `Qualification de tendance.six notes de 0 à 100`, `Qualification de tendance.preuves` et `Qualification de tendance.confiance`.
- [X] T059 [US5] Calculer lacunes de gamme, qualité, préparation par lieu et canal, prix observés et couverture sourcing dans `src/catalogueindicateurs.ts`. Exposer la ventilation, les justifications et les fiches concernées. Suivre [data-model.md](data-model.md#catalogue-preuves-et-qualification) `Score et lacune.version de la règle`, `Score et lacune.composantes`, `Score et lacune.preuves`, `Score et lacune.date`, `Score et lacune.liste des manquants` et `Score et lacune.suggestions`. Complété le 9 décembre 2026 : ventilation par famille, préparation par lieu servi et en ligne, prix observés par nature, couverture des preuves fournisseur et preuves manquantes par dossier, affichés dans « Qualité du catalogue ».
- [X] T060 [US5] Ajouter les transitions d’administration pour bannières, sélections, collections, scènes, vidéos, points d’intérêt, packs, passerelles et avantages dans `src/cataloguecollections.ts`, `src/cataloguepacks.ts` et `src/catalogueintelligence.ts`. Valider les dates, les références et les permissions avant publication selon [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) `Collection et expérience.statut` et `Collection et expérience.révision`.
- [X] T061 [US5] Relier aperçu, brouillon, revue, publication et archivage à l’administration dans `public/catalogueexperience.js`, `public/index.html` et `public/app.js`. Donner accès aux anomalies et preuves via `public/catalogueintelligence.js`.
- [X] T062 [US5] Persister et agréger le vocabulaire fermé d’événements AIDA-SF dans `migrations/0062_experienceevenements.sql` et `src/experienceevenements.ts`. Filtrer le contenu et conserver selon la politique définie dans [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) pour `Événement d’expérience.version`, `Événement d’expérience.moment AIDA-SF`, `Événement d’expérience.type appartenant à une liste fermée`, `Événement d’expérience.contexte de vitrine`, `Événement d’expérience.identifiants publics autorisés` et `Événement d’expérience.provenance test ou réelle`.
- [X] T063 [US5] Raccorder les signaux autorisés de navigation dans `public/marketplaces/experienceevenements.js` et les faits métier dans `src/canalenligne.ts`, `src/paiementenligne.ts` et `src/pilotage.ts`. Écarter jetons, coordonnées, recherches brutes et doublons de confirmation. Appliquer les autorisations et les paramètres de recette.
- [X] T064 [US5] Afficher le pilotage par lot, univers, étape et mode dans `public/catalogueexperience.js` et `public/catalogueintelligence.js`. Documenter les définitions et les données autorisées dans `docs/Immersive commerce/Analytics events.md` et `docs/Immersive commerce/Aida sf architecture.md`.
- [ ] T065 [US5] Vérifier SC-007 avec parcours de recette et lecture par un rôle habilité et un rôle refusé dans `tests/parcours/pilotage.spec.ts`. Relever la qualification de tendance, les règles des scores, le résultat et les dépendances dans `docs/Catalogue intelligence/Validation report.md`.

**Point de contrôle** Le responsable voit les problèmes à traiter et les preuves des indicateurs. Les contenus publics sont lus dans leur version publiée. Les chiffres d’essai correspondent uniquement au périmètre d’essai.

## Phase 8 — US6 · Explorer, visualiser et retrouver ses avantages (P3)

**But** Proposer une découverte interactive qui reste utilisable en 2D et retrouver les points et avantages autorisés.

**Test indépendant** Ouvrir un contenu Explore, passer d’une scène World à une fiche, partager une composition Studio 2D et vérifier le solde d’un compte de recette sur un appareil avec mouvement réduit.

### Tests

- [X] T066 [P] [US6] Écrire les tests du contrat de contenu, des droits de média, de la composition et de la fidélité dans `tests/experiencepublique.test.ts` et `tests/comptesfidelite.test.ts`.
- [X] T067 [P] [US6] Écrire les parcours des modes, des médias accessibles, de l’espace 2D et de Rewards dans `tests/parcours/experience.spec.ts`. Couvrir appareil sans 3D, absence de média et partenaire non autorisé.

### Mise en œuvre

- [X] T068 [US6] Uniformiser Essential, Enhanced, Immersive et les transitions progressives dans `public/marketplaces/mouvement.js` et `public/marketplaces/marketplaces.css`. Appliquer [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) `Préférence et favori.mode visuel` et `Préférence et favori.mouvement`. Respecter pause, mouvement réduit, clavier et modes de repli. Décrire les usages dans `docs/Immersive commerce/Motion design system.md`.
- [X] T069 [US6] Afficher Explore avec une liste finie de contenus autorisés, lecteur contrôlable, liens sûrs et sous-titres dans `public/marketplaces/explore.js`, `public/marketplaces/glomari.html` et `src/cataloguecollections.ts`. Activer selon les contenus de chaque univers.
- [X] T070 [US6] Relier les scènes World 2D, les points d’intérêt et la navigation des neuf univers aux fiches publiées dans `public/marketplaces/world.js`, `public/marketplaces/glomari.html` et `src/cataloguecollections.ts`.
- [X] T071 [US6] Construire Studio 2D et son partage dans `public/marketplaces/studio.js`, `public/marketplaces/glomari.html` et `src/cataloguepacks.ts`. Réutiliser budget, SKU, prix, unités et branche. Valider [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) `Pack et composition.SKU`, `Pack et composition.quantités` et `Pack et composition.dimensions attestées`.
- [X] T072 [US6] Afficher Rewards, les règles et leurs événements dans `public/marketplaces/rewards.js` et `src/comptesclients.ts`. Réutiliser mouvements et solde. Appliquer validation et retrait des offres et contrôler l’accès selon [data-model.md](data-model.md#choix-exp%C3%A9rience-et-suivi) `Avantage et fidélité.compte dans sa branche`, `Avantage et fidélité.règle validée`, `Avantage et fidélité.événement déclencheur`, `Avantage et fidélité.mouvement` et `Avantage et fidélité.solde existant`.
- [ ] T073 [US6] Raccorder les galeries avancées, le 360°, la 3D et la réalité augmentée dans `public/marketplaces/mediasproduits.js` pour les modèles, droits et appareils vérifiés. Charger sur demande, mesurer le coût et garder la vue 2D. Relever le résultat des fonctions sous dépendance dans `docs/Immersive commerce/Immersive showroom.md`.
- [ ] T074 [US6] Exercer Explore, World, Studio, Rewards et les modes de repli sur l’ensemble des écrans recensés. Documenter les comportements par famille et les capacités confirmées dans `docs/Immersive commerce/Product experience matrix.md` et `docs/Immersive commerce/Immersive showroom.md`.

**Point de contrôle** La vue 2D, la navigation et le parcours d’achat restent praticables. Le client retrouve son historique de fidélité autorisé.

## Phase 9 — Recette transversale et livraison

**But** Prouver les résultats, contrôler la bascule et documenter les points externes.

- [X] T075 [P] Préparer les jeux de charge isolés de 2 700, 10 000, 50 000 et 100 000 parents dans `scripts/cataloguecharge.ts`. Rechercher et paginer sur toutes les échelles. Consigner p50/p95, données transférées, lignes chargées, environnement et mesures à froid/chaud dans `docs/Immersive commerce/Performance report.md`.
- [ ] T076 [P] Vérifier WCAG 2.2 AA et la recette mobile, tablette, desktop et réseau lent, y compris clavier, focus, lecteur d’écran et mouvement réduit. Renseigner les résultats et écarts dans `docs/Immersive commerce/Accessibility report.md` selon `specs/010-glomari-catalogue-experience/quickstart.md`.
- [ ] T077 Après T075, mesurer la performance des vitrines sur le profil mobile retenu. Consigner LCP, INP et CLS dans `docs/Immersive commerce/Performance report.md` en distinguant laboratoire et terrain selon SC-005.
- [ ] T078 Rejouer les 25 parcours du prompt, les régressions SMARTE et GTA, les tests d’autorisation, les retraits et les vérifications aux limites. Rapporter l’exécution, les intégrations réelles et factices et les écarts dans `docs/Catalogue intelligence/Test report.md` et `docs/Immersive commerce/Test report.md`.
- [ ] T079 Répéter en recette l’export de cohorte, la bascule et le retour vers la lecture historique avec garde V3. Annuler un import indépendant, tester les reçus et réservations des commandes historiques puis documenter les résultats dans `docs/Catalogue intelligence/Erp integration.md` et `docs/Catalogue intelligence/Import guide.md`.
- [X] T080 Vérifier preuves de données, approbations de prix, droits, prestataires, accès et consentements nécessaires. Renseigner chacun des statuts FR/SC, les dépendances externes, les commandes de validation et la décision de mise en service lorsqu’elle est disponible dans `docs/Catalogue intelligence/Implementation status.md` et `docs/Immersive commerce/Implementation status.md`.
- [ ] T081 Produire le bilan par univers et le rapprochement final des exports avec SMARTE. Contrôler les 2 700 parents et le seuil par univers, les SKU, les orphelins, les publications, la couverture des médias et les écarts financiers à valider dans `docs/Catalogue intelligence/Validation report.md` et `docs/Catalogue intelligence/Pricing strategy.md`.

## Dépendances et ordre d’exécution

Le [programme des prochaines étapes](plan.md#programme-des-prochaines-étapes) ordonne les tâches encore ouvertes selon le prompt maître. La prochaine séquence engage T041 et T079 sur la base de recette et T024 pour la qualification de la cohorte pilote.

### Graphe des scénarios

```text
T001–T003 → T004–T007 → US1 pilote (T008–T023)
                          ├─→ Qualification du corpus (T024)
                          └─→ US2 découverte (T026–T036)
                              ├─→ US3 achat et suivi (T040–T047)
                              └─→ US2 comparaison (T037–T039)
                                      ↓ avec US3 pour l’ajout groupé
                                     US4 budget et GTA (T048–T055)
                                      ↓
                                     US5 pilotage (T056–T065)
                                      ↓
                                     US6 expériences (T066–T074)
Qualification du corpus + essais et preuves disponibles des six scénarios → T075–T081
```

- T025 peut commencer pendant US1. T024 se déroule par lots et peut se poursuivre pendant les autres scénarios. Les documents modifiés par plusieurs tâches sont enrichis à des points de contrôle distincts.
- T008–T010 et les groupes de tests de chaque scénario dépendent des fondations de recette. Les tests sont préparés par fichier. Toute exécution simultanée qui initialise la base utilise des instances distinctes.
- US2 utilise des produits qualifiés par US1 et un jeu maîtrisé pour le budget et le tri. US3 peut tester son contrat sur des SKU éligibles dès T019. Sa validation dans la vitrine dépend de T035–T036. Le comparateur et les recommandations enrichies suivent selon le plan C.
- US4 utilise les lectures V3 et le panier, avec des références de GTA déjà publiées. US5 peut préparer le scoring sans attendre le reste de la vitrine. Ses transitions et mesures s’intègrent aux contenus déjà versionnés et aux événements des parcours disponibles. US6 réutilise ces contenus et les comptes existants.
- T073 dépend de médias effectivement autorisés et compatibles. La réalisation du dossier et de la vue 2D avance pendant la collecte. Les mêmes règles s’appliquent à la recette des paiements, de la livraison, des avantages et de la démo par rapport à leur activation réelle.

### Exemples de parallélisation

| Scénario | Travaux indépendants |
| --- | --- |
| US1 | T008, T009 et T010 sur trois fichiers de test. T011 peut documenter les sources pendant ces tests. T015 peut préparer la taxonomie depuis la matrice du prompt. |
| US2 | T026 sur les requêtes publiques, T027 sur le navigateur et T028 sur le référencement. |
| US3 | T040 sur les routes et la concurrence, T041 sur le parcours navigateur. |
| US4 | T048 prépare les tests métier et T049 les parcours. T051 peut avancer après T050 pendant la préparation des écrans de T052. |
| US5 | T056 vérifie les contrats et T057 le parcours d’administration. T058 calcule les tendances en parallèle des essais. |
| US6 | T066 vérifie les règles d’accès et T067 les modes et parcours client. |

## Stratégie de mise en œuvre

1. **MVP de qualification** — Terminer les fondations puis démontrer US1 avec un lot pilote reproductible. Garder le suivi des preuves, données manquantes et écarts par univers.
2. **Premier lot utilisable dans la vitrine** — Livrer US2 découverte puis US3 sur le pilote. Le parcours contrôle recherche, résultat, variante, panier, devis, paiement de recette et suivi. Éprouver le maintien des lectures et commandes existantes.
3. **Lots progressifs** — Compléter comparaison, recommandations et US4. Déployer en recette US5 puis les parcours US6 sur les contenus et règles validés. Tenir à jour les tâches dépendantes des partenaires ou médias.
4. **Clôture** — Exécuter la recette transversale et tenir les rapports de couverture avec preuve, environnement, statut et dépendances. L’ouverture réelle suit la décision de mise en service prévue au plan.

## Traçabilité de recette

| Exigences | Tâches de mise en œuvre et de vérification | Critères |
| --- | --- | --- |
| FR-001, FR-002, FR-003, FR-004, FR-005 | T008–T024, T079, T081 | SC-001, SC-002 |
| FR-006, FR-007, FR-008 | T014, T025, T030, T058–T059, T065, T081 | SC-002, SC-004, SC-007, SC-009 |
| FR-009, FR-010, FR-011, FR-012 | T026–T039, T051, T075–T076 | SC-003, SC-005, SC-008 |
| FR-013, FR-014, FR-015 | T010, T018–T019, T030, T040–T047, T079 | SC-002, SC-004, SC-005 |
| FR-016, FR-017 | T048–T055, T071–T072 | SC-006 |
| FR-018, FR-019, FR-020 | T026–T028, T041, T066–T078 | SC-005, SC-007, SC-009 |
| FR-021, FR-022 | T001–T007, T020–T025, T056–T065, T075–T081 | SC-002, SC-007, SC-008, SC-009 |

## Notes

Le [guide de recette](quickstart.md) décrit les commandes existantes et les résultats à produire. Le [prompt intégral](<../../docs/GLOMARI Master prompt V3 integral.md>) détaille les livrables. Les données commerciales ou les intégrations réelles indisponibles ont leur statut et leur preuve attendue dans les rapports.
