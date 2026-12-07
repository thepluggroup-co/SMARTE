# Recette locale GLOMARI V3

Ce guide combine le démarrage déjà disponible et les scénarios à exécuter à chaque livraison. Les routes V3 et les jeux de test décrits dans les [contrats](contracts/catalogue-public.md) deviennent disponibles avec leurs lots.

## 1. Préparer un environnement de recette

- Utiliser Node.js 22 ou plus, les dépendances npm du dépôt, un navigateur et PostgreSQL 16 local ou conteneurisé. `scripts/apercu.ts` accepte `SMARTE_APERCU_PG_BIN` pour indiquer le dossier des exécutables PostgreSQL sur Windows.
- Dans la base jetable des tests, fournir `TEST_ADMIN_URL` pour le rôle de préparation `erp_proprio`. Utiliser le même rôle restreint qu’en CI. Le script recrée `erp_test`, puis utilise `erp_app` pour exercer RLS. Configurer les secrets localement et garder la base de production hors de ce périmètre. [Préparation CI](../../.github/workflows/verification.yml) · [Montage des tests](../../tests/preparation.ts)
- Réserver l’aperçu local existant aux parcours de démonstration et utiliser une organisation ou une instance de recette distincte pour les imports, conflits, annulations et jeux de charge. Relever la branche, la révision et les données au départ.

Depuis la racine SMARTE, dans PowerShell.

```powershell
npm.cmd ci
npm.cmd run verifier-types
npm.cmd run apercu:vitrines
```

Sur les ports par défaut, ouvrir [GLOMARI](http://127.0.0.1:3104/marketplaces/glomari.html) puis [GTA](http://127.0.0.1:3104/marketplaces/gta.html). Vérifier que le relais sur 3103 conduit à GLOMARI et que les destinations produit, panier et suivi sont conservées. Lancer uniquement l’aperçu de démonstration. Les données et prestataires de celui-ci sont factices. [Démarrage SMARTE](../../README.md)

Dans un second terminal relié au PostgreSQL de test, contrôler le socle puis la suite complète.

```powershell
npm.cmd test -- tests/canalcatalogue.test.ts tests/canalcommandes.test.ts tests/commandesglomari.test.ts tests/canalevenements.test.ts tests/articles.test.ts tests/avisproduits.test.ts tests/pedagogie.test.ts
npm.cmd test
```

Exécuter les commandes l’une après l’autre sur la même instance, car l’initialisation recrée la base. Ajouter aux suites ciblées les tests V3 livrés par chaque lot. Pour l’automatisation navigateur V3, définir la cible directement sur la vitrine locale SMARTE. Une exécution sur l’ancienne interface Next ne vaut pas exécution de ces scénarios.

## 2. Vérifier les scénarios au fil des lots

| Contrôle | Action et résultat attendu |
| --- | --- |
| Qualification, SC-001 et SC-002 | Préparer un lot avec un parent, deux SKU valides, un doublon, une référence orpheline et une fiche sans prix validé. Vérifier l’aperçu, le refus avec ligne/champ, l’état initial préservé, le réimport identique après correction, l’export, puis l’annulation anticipée et effective. Modifier une fiche après import et vérifier le conflit. Contrôler que le catalogue, les accès directs, Care, devis et commandes bloquent les nouveaux dossiers non publiés. |
| Corpus, SC-001 | Produire le rapport par univers et vérifier les identités, la moyenne de complétude, les sources, les références qualifiées, médias, approbations et quantités commercialisables. Le seuil complet exige 300 parents réels distincts dans chaque univers. Les données de charge et de démonstration sont visibles dans des rapports distincts. |
| Recherche, SC-003 et SC-008 | Exercer les six requêtes du prompt, leurs fautes et accents, la recherche sans résultat, le filtre prix TTC, le tri et le lien partagé. Suivre les pages, comparer avec les SKU et prix attendus, ouvrir un produit hors page courante. Vérifier un panier hors page et les liens UUID existants. |
| Commande et suivi, SC-004 | Choisir les modes de remise disponibles et obtenir un devis. Modifier un prix et vérifier la nouvelle confirmation. Concurrencer le dernier SKU, rejouer le même achat, interrompre puis reprendre. Avec le prestataire factice de test, vérifier l’état en attente, l’avis reçu, le refus, l’expiration et la transition d’un événement logistique réel de recette. |
| Usage mobile et accessibilité, SC-005 | Tester la vitrine à clavier seul, lecteur d’écran, tactile, zoom, réseau lent et mouvement réduit. Vérifier focus, lisibilité, messages d’erreur, cibles, formulaires, contrastes, alternatives et sous-titres. Tester Android et Safari iOS selon les appareils disponibles. Jouer la trouvabilité de catégorie et fiche avec dix participants et consigner le taux sans assistance. |
| Choix et GTA, SC-006 | Composer un pack, changer le budget, afficher incompatibilité et alternative, recharger la sélection, archiver un composant en cours et vérifier le nouveau devis. Parcourir formation → équipement et équipement → formation avec des références publiées. Le pack de démonstration affiche initialement 261 000 sur 300 000 XAF, 39 000 disponibles et 87 %. |
| Pilotage et autorisations, SC-007 | Vérifier la séparation d’organisation et de branche avec un compte non habilité, puis le brouillon, l’approbation, la publication et l’archivage de contenus. Suivre à l’aide de données de test les étapes AIDA-SF, vérifier l’absence de coordonnées et isoler leurs chiffres des mesures réelles. |
| Expériences, SC-005 et SC-009 | Tester différé des médias, retour de World au catalogue, partage d’une composition 2D, commande vidéo accessible et récompenses selon règles. Simuler média indisponible, réseau lent et appareil sans 3D. |
| Bilan, SC-009 | Passer les 25 parcours de la section II.27 du prompt, mapper les résultats aux exigences et rapprocher l’écart financier. Chaque scénario consigne environnement, données, résultat, preuve, déviation, et prérequis pour les intégrations non disponibles. |

**Jeu de recherche SC-003.** Téléphone Android moins de 100 000 FCFA, réfrigérateur économique 300 L, ordinateur étudiant, bureau télétravail, ventilateur rechargeable et équipement boutique e-commerce.

## 3. Mesurer et préparer la bascule

1. Générer ou charger des jeux de test isolés de 2 700, 10 000, 50 000 et 100 000 parents, avec variantes et répartition réalistes. Reproduire filtres, absence de résultats, recherche fréquente, tri TTC et consultation paginée pour chacun. Relever p50/p95 serveur, réponses transférées, lignes chargées, appareil, débit, révision et caches chaud/froid.
2. Contrôler LCP ≤ 2,5 s, INP ≤ 200 ms et CLS ≤ 0,1. Identifier les mesures de laboratoire séparément des mesures terrain au 75ᵉ percentile. En l’absence de trafic, publier les résultats de laboratoire et l’état « terrain à mesurer ». [Core Web Vitals](https://web.dev/articles/vitals)
3. Vérifier WCAG 2.2 AA par parcours, avec mesure automatique et essais manuels. Documenter les échecs de conformité, réductions de mouvement, références de test et versions de navigateur. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
4. Comparer la cohorte historique et les nouvelles lectures avant activation. Exporter la cohorte, les références et leur révision. Prouver en recette le retour de l’interface ainsi que l’annulation du lot, et vérifier le suivi d’une commande créée avant puis après la bascule.
5. Pour chaque intégration réelle, joindre l’attestation fournisseur, média, prix, règlement, livraison, récompense ou consentement attendue. Rejouer les cas critiques dans son environnement de validation. Reporter séparément les vérifications avec prestataire factice.

## Vérifier Rewards dans Chrome

Avec le PostgreSQL de recette et `TEST_ADMIN_URL` configurés, lancer le test du compte client avec Chrome installé.

```powershell
$env:SMARTE_REWARDS_CHROME = '1'
npm.cmd test -- tests/comptesfidelite.test.ts
```

Le test démarre la vitrine sur un port local éphémère, crée un compte et ses mouvements dans PostgreSQL, puis récupère en mémoire le code envoyé au prestataire SMS factice. Il vérifie la saisie d’un mauvais code, le solde après connexion, l’offre éligible, la relecture après suspension du programme et la déconnexion.
