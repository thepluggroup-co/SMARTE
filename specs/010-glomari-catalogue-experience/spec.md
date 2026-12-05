# Spécification fonctionnelle GLOMARI V3

**Branche de travail** `009-glomari-marketplace-web`

**Créée le** 2 décembre 2026

**Statut** Brouillon prêt pour la planification

**Source** [GLOMARI Master Prompt V3 intégral](<../../docs/GLOMARI Master prompt V3 integral.md>)

## User Scenarios & Testing *(mandatory)*

### Scénario 1 — Qualifier et publier le catalogue (P1)

Le responsable catalogue construit l’assortiment, réimporte ses lots, corrige les anomalies et décide quelles références sont prêtes à vendre. L’équipe utilise les mêmes identifiants entre la boutique et SMARTE.

**Justification** La fiabilité des références conditionne la recherche, la disponibilité et la vente.

**Test indépendant** Préparer un lot de test comprenant deux variantes réelles, un doublon, une relation orpheline et une fiche sans prix validé. Vérifier la prévisualisation, la correction, le réimport, la publication et l’annulation du lot.

**Scénarios d’acceptation**

1. Étant donné un lot avec erreurs, l’opérateur voit les lignes et les motifs avant validation. Un lot refusé laisse le catalogue dans son état initial.
2. Étant donné un lot corrigé et accepté, deux imports successifs conservent les mêmes identifiants et produisent le même nombre de références et de variantes.
3. Étant donné une fiche complète et une fiche chargée avec preuve manquante, le responsable habilité peut publier la première. La seconde apparaît dans les actions à traiter et reste indisponible à la commande.
4. Étant donné un lot importé et une modification ultérieure, un opérateur habilité peut annuler le lot. L’annulation préserve les modifications ultérieures et signale tout conflit nécessitant une décision.

### Scénario 2 — Découvrir, rechercher et comparer (P1)

Un visiteur ouvre la boutique sur son téléphone. Il parcourt les univers, demande « téléphone Android moins de 100 000 FCFA », compare les caractéristiques de plusieurs modèles, puis ouvre une fiche ou enregistre un favori.

**Justification** Le visiteur peut faire un choix dans un catalogue de plusieurs milliers de références.

**Test indépendant** Avec un jeu d’essai comprenant plusieurs pages, vérifier la recherche, le budget, les filtres, la fiche, la comparaison et les favoris sans passer de commande.

**Scénarios d’acceptation**

1. Depuis l’accueil, le visiteur atteint un univers, une famille et une fiche. La navigation indique son emplacement et un lien partagé restitue le contexte de recherche.
2. Une requête utilisant un accent différent, un synonyme ou une faute simple retrouve le produit attendu dans le jeu de recette. Le filtre financier applique le plafond au prix TTC en XAF. Aucune fiche non publiée ne remonte.
3. Le tri et la pagination conservent les filtres. Une recherche vide ou sans résultat propose les actions de navigation ou de réinitialisation adaptées.
4. La fiche permet de sélectionner un SKU réel, d’inspecter ses médias, son prix et sa disponibilité. Le comparateur affiche les écarts sur des caractéristiques comparables et indique les valeurs manquantes. Les favoris et consultations récentes peuvent être retrouvés à la prochaine visite selon le mode de conservation choisi.
5. En mode Essential, au clavier et avec la réduction de mouvement activée, les parcours de recherche, de comparaison et de consultation restent utilisables.

### Scénario 3 — Commander et suivre la remise (P1)

Le client vérifie son panier, choisit le mode de remise et le moyen de paiement disponible, puis suit la préparation et la livraison. Il retrouve l’assistance et les informations d’usage de ses produits après réception.

**Justification** Le client doit pouvoir compter sur le prix annoncé, la réservation et le suivi fourni par SMARTE.

**Test indépendant** Utiliser un panier de test et les intégrations de recette pour valider un paiement, une remise et un cas d’échec, puis retrouver la commande après interruption.

**Scénarios d’acceptation**

1. Le récapitulatif affiche le détail des lignes, des remises autorisées, des frais et du total avant confirmation. Si le prix ou le stock a changé, le client voit le nouveau montant ou le motif du refus avant de valider à nouveau.
2. Après un double clic ou une interruption réseau, le client peut reprendre la commande. Une même confirmation rejouée ne crée qu’une commande. Si deux paniers se disputent la dernière unité, le stock est réservé à un seul.
3. Une redirection de paiement laisse la commande en attente jusqu’à réception de la confirmation fiable. Un échec, une expiration, une annulation ou un remboursement présente l’état et les actions disponibles.
4. Le suivi reflète les événements réels de préparation, expédition, remise et retour disponibles dans SMARTE. Une fois le produit reçu, le client accède à l’assistance et aux notices, entretiens et garanties renseignés.
5. En environnement de démonstration, les commandes fictives sont identifiables et le visiteur peut parcourir six étapes. Le suivi client s’ouvre via un accès autorisé, avec des étapes déterminées par la commande.

### Scénario 4 — Composer un équipement et passer de GTA à GLOMARI (P2)

Après avoir choisi une formation GTA, un apprenant budgétise le matériel correspondant. Le Smart Advisor propose des articles et des alternatives motivées. Le Pack Builder recalcule le total et l’apprenant confirme les composants qu’il ajoute.

**Justification** L’apprenant évalue son budget et sélectionne un équipement adapté à son usage.

**Test indépendant** Depuis une formation publiée, atteindre une sélection, modifier le budget et un composant, constater une incompatibilité et ajouter les références choisies au panier. Tester aussi le lien inverse d’un produit vers une formation pertinente.

**Scénarios d’acceptation**

1. Le configurateur présente les articles essentiels et facultatifs, leur coût, la part du budget utilisée et le reste ou le dépassement. Il permet de sauvegarder la sélection et de choisir une alternative compatible.
2. Une proposition du conseiller indique son lien avec le besoin, son prix connu et sa disponibilité. En cas d’offre insuffisante, il expose les contraintes restantes et les alternatives valides.
3. Les passerelles fonctionnent dans les deux sens et préservent l’identité de chaque branche. Une offre partenaire est appliquée seulement si ses conditions ont été approuvées et si le client y est éligible.
4. Dans le configurateur de démonstration, les quatre choix initiaux totalisent 261 000 XAF pour un budget de 300 000 XAF, avec un reste de 39 000 XAF et une progression de 87 %. Ajouter une option actualise ces chiffres. La démonstration n’engage aucune commande.

### Scénario 5 — Piloter la qualité et l’expérience (P2)

Le responsable commercial repère les familles peu couvertes, les fiches incomplètes et les frictions dans le parcours. Il prépare une sélection saisonnière, la prévisualise et la publie après validation.

**Justification** L’équipe peut enrichir le catalogue et améliorer la boutique sur la base de faits observables.

**Test indépendant** Injecter un échantillon de fiches incomplètes et un parcours de test identifié. Vérifier les lacunes, les scores, les droits de publication et la restitution des étapes du parcours.

**Scénarios d’acceptation**

1. L’équipe voit séparément les références chargées, qualifiées, publiées et prêtes à vendre, puis accède aux causes d’incomplétude et à la preuve utilisée dans chaque score.
2. Un responsable autorisé prépare, prévisualise, valide, publie ou archive une collection, une scène ou un pack. Une tentative équivalente avec un compte sans droits est refusée.
3. Le tableau de bord restitue la découverte, la comparaison, le panier, la commande, la satisfaction et le retour client à partir d’événements autorisés. Les résultats de recette et les chiffres de production ont des périmètres distincts.

### Scénario 6 — Explorer un univers, visualiser un espace et retrouver ses avantages (P3)

Le visiteur regarde une vidéo Explore à son initiative, ouvre les articles associés, entre dans le showroom World ou compose son espace dans Studio. Un client revient ensuite retrouver ses favoris, ses points acquis et les avantages disponibles.

**Justification** Ces interactions aident le visiteur à se projeter et le client à retrouver les services liés à ses achats.

**Test indépendant** Vérifier une scène et une vidéo reliées au catalogue, une composition Studio en 2D et le solde Rewards connu d’un compte de test, sans paiement.

**Scénarios d’acceptation**

1. Explore propose un parcours fini, des contenus contrôlables et des liens vers les produits. Le visiteur peut lancer, mettre en pause et quitter la vidéo.
2. Dans World, le visiteur atteint une fiche depuis une scène et peut revenir à la navigation classique. Studio permet de choisir un espace, ses articles et ses variantes, puis de recalculer, sauvegarder et partager la composition.
3. Sur un appareil modeste ou sans médias de produit adaptés, les parcours en 2D restent accessibles. Rotation à 360°, 3D et réalité augmentée apparaissent lorsque des ressources authentiques et les capacités nécessaires sont disponibles.
4. Le client authentifié voit son historique, les points acquis et les avantages disponibles selon les règles validées. Les points et l’identité de compte sont rattachés à leur branche.

### Edge Cases

- Une variante change seulement de couleur. Elle conserve son SKU si elle est vendable et reste rattachée au même parent.
- Un article appartient à plusieurs univers. Il possède une catégorie principale, des rattachements secondaires et une seule fiche de référence.
- Le code EAN, la garantie, le fournisseur ou l’origine sont inconnus. La fiche signale les informations à compléter. Les mentions vérifiées s’affichent lorsque la preuve est disponible.
- Une offre alimentaire exige la chaîne du froid. La vente reste bloquée jusqu’à confirmation du circuit adapté. Les prévisions et la quantité effectivement vendable restent distinctes.
- Un média devient inaccessible ou ses droits expirent. La fiche garde un état de repli et l’équipe voit l’anomalie. Une illustration est identifiée comme telle.
- Une référence est archivée entre le montage d’un pack et l’ouverture du panier. La sélection signale le changement et le client peut choisir une alternative.
- Une méthode de paiement ou de livraison est indisponible. Le choix est masqué ou désactivé avec une explication. Le service de suivi présente l’état fiable disponible.
- Une visite commence sur un réseau instable, avec mouvement réduit ou appareil incompatible avec la 3D. Le client peut consulter, commander et suivre avec la navigation Essential.
- Une offre GTA expire ou un lien croisé est retiré. La page de destination s’ouvre avec le contexte encore disponible. Toute remise passe par les règles en vigueur.

## Requirements *(mandatory)*

### Functional Requirements

| ID | Exigence vérifiable | Scénario |
| --- | --- | --- |
| FR-001 | Le catalogue couvre les neuf univers et au moins 129 familles de la matrice ci-dessous. Chaque univers contient au moins 300 parents distincts. Les rattachements secondaires renvoient à la fiche principale. | 1 |
| FR-002 | Chaque parent possède une identité stable et une adresse de fiche unique. Chaque variante effectivement vendable possède un SKU stable et unique. Les variantes cosmétiques sont exclues du compteur des parents. Distinguer catégorie, famille, sous-famille, type, modèle et variante lorsqu’ils sont utiles. | 1, 2 |
| FR-003 | Le dossier produit renseigne, quand ils sont connus, marque, modèle, code fabricant, GTIN, segmentation, caractéristiques, descriptions, usages, compatibilités, médias, sources, prix, logistique, garanties et conformité. Les références alimentaires comportent des champs pour origine, ingrédients, allergènes, lot, péremption, conditionnement et conservation. Les champs inconnus restent vides. Les identifiants normalisés et les couples marque–modèle présentés comme réels sont étayés par une source. | 1, 2 |
| FR-004 | Le responsable distingue démonstration, brouillon, non vérifié, vérifié, approuvé, publié et archivé, ou des états équivalents. Seules les offres publiées et autorisées peuvent être commandées. Toute transition de publication est vérifiée selon le rôle et enregistrée dans l’historique. | 1, 5 |
| FR-005 | Un opérateur habilité peut importer par lot avec aperçu et motifs d’erreur par ligne, relancer à l’identique, annuler dans les limites des modifications postérieures, et exporter les référentiels. Livrables attendus par lot ou pour le catalogue complet, selon leur portée : taxonomie, familles, marques, attributs, produits, variantes, relations, prix, tendances et sources, CSV maître, tableau Excel et rapport de validation. | 1 |
| FR-006 | Tous les prix sont en XAF. Les prix observés, estimés et validés indiquent leurs sources et dates. L’équipe voit les fourchettes, médianes, historique, promotions autorisées et prix par canal applicables. Le prix TTC commandé suit la règle en vigueur dans SMARTE. Les écarts du modèle financier sont signalés pour validation. | 1, 3, 5 |
| FR-007 | La qualification de tendance utilise les observations datées et un niveau de confiance. Le score sur 100 est recalculable avec pondérations de 25 % demande, 25 % pertinence locale, 15 % accessibilité, 15 % attractivité commerciale, 10 % innovation, 10 % approvisionnement. Une tendance sans preuves suffisantes est signalée comme potentielle. | 5 |
| FR-008 | Un tableau de bord présente scores de qualité et préparation sur 100 avec critères explicites, écarts de gamme, données manquantes, couverture, doublons, disponibilité et recommandations explicables. Le responsable peut filtrer par univers et identifier les fiches concernées. | 1, 5 |
| FR-009 | La boutique présente les neuf univers dans une navigation responsive et les sélections, nouveautés, produits locaux et contenus saisonniers depuis les données publiées. Les mentions de popularité, notes, rareté et meilleures ventes s’appuient sur des observations vérifiables. | 2, 5 |
| FR-010 | La recherche porte sur nom, SKU, marque, catégorie et attributs publics, avec suggestions, historique local facultatif, tolérance aux accents, synonymes et fautes simples, critères de prix et d’usage. Listes, filtres, tris et pages sont partageables et chargés progressivement. | 2 |
| FR-011 | La fiche et l’aperçu présentent variantes, prix, caractéristiques, disponibilité, livraison et garantie lorsqu’elles sont renseignées. Les médias comportent provenance, droits, indication d’illustration le cas échéant et alternative textuelle adaptée. Les pages publiques disposent de titres, descriptions, liens canoniques et données de référencement cohérentes. Les démonstrations et fiches non approuvées sont exclues du référencement des offres. | 1, 2 |
| FR-012 | Le visiteur compare les attributs pertinents par famille, conserve des favoris et consulte les articles vus récemment. Les alternatives, compléments et montées ou baisses de gamme s’appuient sur les caractéristiques, la compatibilité et le prix. Les recommandations affichent leur justification. | 2, 4 |
| FR-013 | SMARTE fait foi pour l’identité article, les prix, promotions, stocks par site, réservations, commandes et retours. La boutique vérifie quantité, prix et conditions au moment de la confirmation. Les coûts, marges et dossiers fournisseurs sont réservés aux personnes habilitées. | 1, 3 |
| FR-014 | Le panier permet de modifier quantités et variantes, affiche les frais et le total et conserve les choix à la reprise. Le client confirme explicitement les composants, les services payants et le total. La commande et le paiement utilisent les modes effectivement disponibles. Les retours d’erreur préservent les informations encore valides. | 3 |
| FR-015 | Journey affiche les états disponibles de la commande, du paiement, de la remise et du SAV, avec messages en cas de retard, rupture, échec, annulation, retour ou remboursement. Géolocalisation et notifications utilisent des données réelles autorisées. Le suivi de démonstration est clairement identifié. | 3 |
| FR-016 | Les packs calculent prix et disponibilité à partir des composants. Le client fixe un budget, choisit ses options, reçoit des alternatives, visualise le reste ou le dépassement, sauvegarde et confirme les articles ajoutés ensemble. Le conseiller exploite le catalogue et les contraintes déclarées, même avec la langue naturelle désactivée. | 4 |
| FR-017 | Les passerelles GTA associent formations, compétences et articles pertinents dans les deux sens. Les packs et avantages suivent les règles autorisées. Les fichiers clients, droits, points et accès aux stocks sont cloisonnés par branche. | 4, 6 |
| FR-018 | Explore relie une sélection finie de vidéos, guides, démonstrations et comparatifs à des fiches actives. World donne accès aux univers et familles depuis des scènes. Studio calcule les compositions et leurs totaux, indique les dimensions vérifiées, propose sauvegarde et partage. L’expérience 2D assure les mêmes parcours de choix et d’achat. | 6 |
| FR-019 | Rewards présente les points, dates, niveaux, avantages, parrainage et rappels lorsque des règles métier validées les activent. L’historique permet de rattacher chaque avantage acquis à son événement. | 6 |
| FR-020 | Essential, Enhanced et Immersive conservent les mêmes offres, prix et droits. Le visiteur peut choisir son mode. Les animations respectent la réduction du mouvement et les contrôles de pause. Les opérations principales sont utilisables au clavier, au tactile et avec un lecteur d’écran. Les médias disposent d’alternatives, de sous-titres si nécessaire et de commandes accessibles. | 2, 3, 6 |
| FR-021 | Le responsable habilité gère bannières, scènes, collections, vidéos, points interactifs, packs, avantages, mises en avant et passerelles par brouillon, aperçu, validation et publication. Le tableau de bord AIDA-SF couvre attention, intérêt, désir, action, satisfaction et fidélisation au moyen d’événements autorisés, avec minimisation des données et exclusion des mesures fictives en production. | 5 |
| FR-022 | L’équipe peut reproduire l’import, l’export, la recette et un retour arrière en environnement dédié. Les dossiers de livraison incluent audit de l’existant, taxonomie et gouvernance des données, sources et médias, prix, intégration ERP et GTA, parcours, mouvement, accessibilité, performances, analytics, tests et état de chaque exigence. Les listes détaillées des documents sont dans les sections I.24 et II.28 du prompt. | 1 à 6 |

**Répartition minimale des familles et des parents**

| Univers | Code | Familles | Parents |
| --- | --- | ---: | ---: |
| Électroménagers | ELM | 15 | 300 |
| Accessoires et décoration d’intérieur | DEC | 15 | 300 |
| Ameublement des bureaux et maisons | AMB | 12 | 300 |
| Habillement et accessoires | HAB | 18 | 300 |
| Informatique | INF | 15 | 300 |
| Cuisine | CUI | 15 | 300 |
| Téléphonie | TEL | 12 | 300 |
| Alimentation | ALI | 15 | 300 |
| Autres produits | AUT | 12 | 300 |
| **Total** | | **129** | **2 700** |

Les familles de référence sont détaillées à la section I.5 du prompt. La recette présente, par univers, les nombres de parents, de variantes, de marques, de références qualifiées et de tendances confirmées, ainsi que la complétude et la couverture des médias.

### Key Entities

- **Univers, famille, type et catégorie** — Structure commerciale, catégorie principale et relations secondaires.
- **Produit parent et variante vendable** — Fiche, attributs, marque, modèle, SKU, pièces justificatives et statut.
- **Source, média et qualification** — Preuve datée, correspondance avec le modèle, droits, confiance, état de vérification.
- **Offre, inventaire et réservation** — Prix XAF, nature et dates du prix, canal, site, quantité vendable et commande associée.
- **Fournisseur, lot, garantie et conformité** — Origine, disponibilité fournisseur, pièces justificatives et contraintes de remise.
- **Relation, collection et pack** — Groupement, complément, alternative, compatibilité, formation ou usage associé.
- **Commande, paiement et événement de remise** — Référence, montant confirmé, état et historique de suivi ou de SAV.
- **Compte, avantage et événement d’expérience** — Préférences, droits de la branche, mouvements de points et mesures autorisées.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** — Le rapport compte au moins 2 700 parents distincts, dont au moins 300 dans chacun des neuf univers, au moins 129 familles et zéro SKU dupliqué, relation orpheline ou variante incohérente.
- **SC-002** — Sur le lot de recette, 100 % des lignes invalides sont localisées et expliquées, deux imports successifs produisent les mêmes identifiants et totaux, et aucune fiche de démonstration, non approuvée ou inéligible à la vente n’est achetable.
- **SC-003** — Sur les six requêtes types du prompt, les six sélections attendues du jeu de recette sont retrouvées, y compris sur les pages suivantes. Les produits hors budget et ceux non publiés sont exclus des résultats. Neuf participants sur dix retrouvent la catégorie d’un produit et ouvrent sa fiche sans assistance lors d’un test mobile.
- **SC-004** — Les montants de vente en recette correspondent intégralement à SMARTE, y compris promotions et frais. Une commande rejouée ne crée aucun doublon, deux commandes ne réservent jamais la dernière unité ensemble, et chaque événement de suivi testé est représenté sans fausse confirmation de paiement.
- **SC-005** — Les parcours catalogue, recherche, panier, paiement et suivi restent réalisables en mode Essential avec mouvement réduit et sur réseau lent. La recette vérifie WCAG 2.2 AA sur les écrans critiques. Les cibles au 75e percentile sont LCP ≤ 2,5 s, INP ≤ 200 ms et CLS ≤ 0,1 sur le profil mobile documenté. Les écarts et les profils de mesure figurent dans le rapport.
- **SC-006** — Tous les cas d’essai du configurateur affichent les totaux, variations et avertissements attendus. Les deux sens du parcours GTA–GLOMARI aboutissent à des références publiées et aucun bonus contractuel n’est appliqué sans éligibilité validée.
- **SC-007** — Un parcours de recette reproduit chaque étape AIDA-SF retenue, de l’ouverture aux événements de satisfaction et de fidélisation autorisés. Les comptes de test sans habilitation n’accèdent à aucune action de gestion ni à aucune donnée interne.
- **SC-008** — Les essais à 2 700, 10 000, 50 000 et 100 000 références mesurent découverte et recherche avec chargement progressif. La recette publie les temps et volumes mesurés pour chaque échelle. Les résultats au-delà de 2 700 éclairent le dimensionnement, sans être comptés comme références commerciales.
- **SC-009** — La recette vérifie les 25 parcours de la section II.27 et publie l’état des exigences, les prérequis et les limites. Elle rapproche les hypothèses financières avec le détail fourni initialement et enregistre l’écart de 1 908 660 000 FCFA en attente de validation du modèle.

## Assumptions

- SMARTE porte le catalogue commercial et le stock de référence. La spécification 009 établit les parcours de vente à préserver. Cette évolution couvre à la fois le catalogue et l’expérience client, en coordonnant les chantiers SMARTE, GLOMARI et GTA selon leurs responsabilités.
- Le premier lot livre le parcours catalogue, recherche, panier, commande et suivi. La comparaison enrichie, le conseiller, les packs et GTA suivent lorsque leurs données sont exploitables. World, Studio, Explore, Rewards et les médias avancés progressent par lots évaluables.
- Les 300 parents par univers désignent des références distinctes du référentiel. La quantité pouvant être publiée dépend des preuves, conditions de vente et stocks disponibles. Les références provisoires sont traçables et le rapport identifie séparément chaque étape de qualification.
- Le Cameroun est le premier marché, avec Douala et Yaoundé comme premiers parcours de recette. Le français est la langue principale de cette spécification. Les langues déjà proposées dans les vitrines font partie de leur périmètre de non-régression.
- Les droits médias, données fournisseur, conditions de remise, règles GTA et Rewards, confirmations de paiement, autorisations de suivi et données réglementaires requièrent des preuves ou validations des équipes concernées. L’état peut rester en attente sans bloquer les fonctionnalités indépendantes.
- Les garde-fous de conception sont un parcours libre, des offres transparentes, le respect de l’identité des deux branches et des interactions adaptées à chaque famille. Les mesures exactes des animations, de la 3D et des appareils de recette sont des décisions de planification, avec préférence à l’expérience 2D lorsque les données ne permettent pas une projection fiable.

