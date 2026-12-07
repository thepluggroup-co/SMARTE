# Contrat d’administration et d’import du catalogue

Les routes ci-dessous sont proposées pour V3 dans SMARTE. Chaque route est protégée par `protege()`, habilitation sur l’entité réelle, tenant courant et branche GLOMARI. Utiliser `catalogue.gerer` pour les dossiers produit et les publications de vente. Les contenus d’expérience utilisent les droits marketing de leur branche. Le contrôle de commande, les ventes, les mouvements et les tarifs effectifs conservent les droits de leur module.

## Gestion et lots

| Route proposée | Contrat |
| --- | --- |
| `GET /catalogue-intelligence/fiches` | Recherche filtrée et paginée des fiches par état, univers, manque, révision et preuve disponible. |
| `GET /catalogue-intelligence/fiches/:id` | Dossier et versions, relations, preuves, diagnostics de qualité et préparation. |
| `PATCH /catalogue-intelligence/fiches/:id` | Crée une révision de travail avec `revisionAttendue`. Conflit révision `409`. Toute mutation auditée. |
| `POST /catalogue-intelligence/fiches/:id/transitions` | `revisionAttendue`, `action`, `motif`. Les actions de revue, approbation, publication ou retrait relisent preuves, droits, révision et disponibilité des données produit. Retourne état et version publique éventuelle. |
| `POST /catalogue-intelligence/imports` | Prépare un lot normalisé versionné, avec plafond de taille et de lignes documenté. L’interface transforme le CSV/XLSX selon le schéma commun. Retourne identifiant, empreinte, compteurs et diagnostics. Aucun effet catalogue ou stock. |
| `GET /catalogue-intelligence/imports/:lot` | Renvoie état, aperçu, diagnostics ordonnés ou reçu. Filtres et pagination pour les rapports volumineux. |
| `POST /catalogue-intelligence/imports/:lot/appliquer` | Requiert empreinte et révision du lot. Écrit en une transaction les révisions de qualification valides. Le rejeu renvoie le reçu. L’import ne publie rien. |
| `POST /catalogue-intelligence/imports/:lot/annuler` | Mode aperçu ou exécution confirmée avec révision. En cas de dépendance ou de modification postérieure, renvoie les conflits sans écriture. Sinon applique l’inverse transactionnel et journalise le reçu. |
| `GET /catalogue-intelligence/indicateurs` | Agrège les chiffres par univers/famille, trous, états, score et sources. Inclut version des règles et date de calcul. |
| `GET /catalogue-intelligence/exports` | Export habilité par lot ou par univers et statut. CSV maître, Excel, fichiers JSON et rapport associés à la même révision de lecture. |

## Format du lot

Le manifeste fige `versionSchema`, branche, objet, origine, date, devise XAF, identifiant distinct par objet et relations référencées. Prévoir des jeux normalisés pour taxonomie, familles, marques, attributs, parents, variantes, relations, prix, tendances et sources. Le CSV maître et Excel restituent l’association parent/SKU avec les références sources et leur statut. Fixer l’ordre des colonnes et des lignes pour les comparaisons et protéger les exports tableur de l’interprétation des cellules textuelles comme formules.

- Une ligne source porte une clé stable et sa localisation, avec feuille, enregistrement ou numéro de ligne. Les diagnostics portent `code`, `gravite`, `ligne`, `champ`, `message`. Séparer erreur bloquante et information manquante qui autorise un brouillon.
- Valider format, composants, doublons, GTIN, unités, montants, permissions de la branche, fermeture des relations et concurrence. Les chiffres inconnus restent absents. La lecture d’un document source n’effectue aucun accès à une URL arbitraire depuis le serveur d’import.
- Un lot préparé contient son empreinte, le nombre reçu/valide/erroné et les révisions cibles, avec estimation des ajouts et modifications. Au moment d’appliquer, relire les révisions et l’unicité. Un lot conflictuel ou invalide laisse l’état intact.
- Un reçu applique ou annule une seule transaction. Il compte parents du référentiel, variantes, preuves et lignes inchangées et contient le lien vers le rapport. La publication, l’archivage et les actes de stock ou de prix effectif restent des décisions distinctes.
- Le dictionnaire d’erreurs inclut lot invalide `422`, révision, empreinte ou dépendance en conflit `409`, entrée non conforme `400` et accès refusé selon la convention SMARTE. Les messages visibles sont documentés dans le catalogue de libellés ERP.

## Contenus et parcours

Les contenus de l’expérience se préparent et se prévisualisent dans le module autorisé. La révision publiée fournit JSON des scènes 2D, références de médias, points d’intérêt, collections, packs, vidéos et passerelles. Utiliser des identifiants et champs publics, aucun contenu exécutable. La gestion GTA valide ses formations et la partie GLOMARI valide ses références commerciales avant publication de la passerelle.

Les champs `univers` et `famille` utilisent les codes actifs de la taxonomie. La famille appartient à l’univers indiqué. Les dates `debut` et `fin` sont facultatives et inclusives. Un point World comporte `sku`, `libelle`, `x` et `y`, avec des coordonnées de 0 à 100 et un SKU déjà présent dans `composants`. Pour une vidéo Explore, `media.sousTitres` désigne un fichier local `.vtt`. `media.source` reste une référence réservée à la revue administrative.

Un contenu de type `avantage` décrit une règle Rewards approuvée. Il comporte un titre, des conditions dans `description` et les champs `avantage.nature`, `avantage.seuilPoints` et `avantage.referenceValidation`. Les natures prises en charge sont `avantage`, `niveau`, `parrainage` et `rappel`. Les dates `debut` et `fin` s’appliquent si elles sont renseignées. Les transitions de revue et publication sont réservées au marketing de la branche. L’offre se lit uniquement depuis un compte éligible actif. La référence de validation reste dans l’administration.

Le tableau de bord distingue les événements d’essai des événements autorisés en production. L’export des preuves et des informations internes est réservé aux habilitations appropriées.
