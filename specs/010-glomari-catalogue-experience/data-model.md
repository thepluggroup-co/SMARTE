# Modèle de données GLOMARI V3

Ce modèle décrit les identités, les responsabilités et les changements d’état. Les noms de tables ajoutées seront fixés dans les migrations. Les [contrats](contracts/catalogue-public.md) documentent les projections publiques.

## Référentiel préservé

| Donnée | Source SMARTE | Règle |
| --- | --- | --- |
| SKU, prix de base, TVA et unités | `produits`, `paliers_prix`, `promotions` et règles de commerce | Réutiliser UUID et code, prix XAF entiers, TVA facultative. Le parent de fiche peut représenter un article simple avec un seul SKU. Pour une famille à variantes, seuls les SKU commercialisables sont commandables. |
| Catégories, marques et photos d’articles | `categories_articles`, `marques`, `photos_produits`, textes de vente publiés | Réutiliser les identifiants et protections des ressources existantes. Ajouter provenance, types de média et classification commerciale là où les entités existantes ne les portent pas. |
| Quantité vendable et livraison | Lieux du canal, mouvements de stock, réservations, avaries et lots, zones et points relais | La quantité par lieu se calcule avec les règles de SMARTE. Le projet V3 ne génère aucun mouvement sur import de dossier. |
| Client, commande, paiement, colis, SAV, fidélité | Tables et événements existants du canal, des paiements, du transport et des comptes | La commande garde ses montants et lignes historiques. Le client voit ses données avec le jeton ou la session déjà autorisée. |
| Formation | Cours publics GTA et parcours d’inscription existants | L’entité GTA valide le cours et gère son inscription. Les passerelles exposent leurs identifiants publics. |

## Catalogue, preuves et qualification

| Entité | Identité et champs | Relations et contraintes |
| --- | --- | --- |
| Nœud de taxonomie | Organisation, branche, code stable, libellé, parent, rang et état. Les deux premiers rangs représentent univers et famille. | Hiérarchie acyclique. Rattachement principal unique par parent et secondarités sans dupliquer la fiche. Mapper les niveaux hérités côté ERP, sans reclasser les existants en bloc. |
| Fiche parent | UUID V3 stable, clé canonique, code univers/famille, slug, titre, modèle, marque, gamme, usages, descriptions, révision de travail et révision publiée. | Slug unique dans la boutique et ancien slug redirigé si remplacé. Identité stable à travers les lots. Référence possible au parent ERP existant. Compter un parent une fois dans l’univers principal. |
| SKU qualifié | UUID V3, code SKU stable, parent, attributs contrôlés, modèle ou configuration, identifiant fabricant, GTIN optionnel, version et lien nullable au SKU ERP avant publication. | Un SKU ERP ne se rattache qu’à une offre V3 gérée dans la même organisation et branche. Stock et réservations utilisent le SKU ERP. Préserver le lien et le code à tout réimport. |
| Définition d’attribut | Clé, famille, libellé, type, unité, cardinalité, caractère obligatoire, possibilité de filtrer ou comparer et exposition publique. | Pour une définition publiée, les valeurs sont validées selon son type. Une valeur inconnue reste absente. Le comparateur rapproche seulement des unités compatibles. Réutiliser les attributs ERP compatibles. |
| Source et preuve | Source identifiée par type, URL ou référence interne, partenaire, provenance, observation, période, lieu et canal. Preuve par assertion, objet et révision avec auteur de revue et confiance. | Plusieurs preuves peuvent couvrir des faits distincts d’un produit. Prix, origine, stock, attribut, média, GTIN, conformité et droits gardent leurs périmètres. Seules les mentions explicitement publiques sont projetées. |
| Média | Identifiant, parent ou SKU, position, nature image/vidéo/360°/3D, source, droit et expiration, alt, dimensions, illustrations, empreinte et version. | Relation au bon modèle, droit et fichier valides pour être exposés. Utiliser les photos ERP quand elles conviennent. Après retrait, cesser de livrer via les nouvelles vues et remplacer l’aperçu par un visuel de repli. |
| Observation de prix | Objet, montant entier, devise XAF, unité, canal, zone, dates, source, nature observée/estimée/validée et contexte promotion/conditionnement. | Une observation n’est jamais lue comme le tarif d’une commande. Associer l’offre de vente à la règle SMARTE validée. |
| Qualification de tendance | Objet et périmètre, date, méthode versionnée, six notes de 0 à 100, preuves et confiance. | Appliquer les poids FR-007. Une dimension sans preuve reste absente et la tendance reste potentielle. |
| Score et lacune | Instantané ou résultat calculé avec version de la règle, composantes, preuves, date, liste des manquants et suggestions. | Le score de qualité et la préparation sont distincts. Le score n’autorise pas la vente. Les agrégats se recalculent avec le même barème. |
| Lot d’import | Organisation, branche, UUID, version et empreinte du contenu canonique, auteur, état, compteurs, diagnostics par feuille/ligne/champ et révisions appliquées. | Lot unique par empreinte et schéma dans son périmètre. Lignes valides importées dans une transaction quand le lot est entièrement valide. Journal des valeurs et versions modifiées. |
| Autorisation de vente | Révision approuvée, canal, SKU, preuve fournisseur, prix et unité validés, conditions de remise, conformité pertinente et validité. | Conditions validées avant publication. Pour l’alimentaire, conserver composition, allergènes, origine, conservation et règles de péremption. Gérer lots et dates effectives dans SMARTE. Une chaîne du froid requise et non confirmée bloque la vente. |

Les rôles de gestion sont résolus dans SMARTE. Toute nouvelle persistance métier porte `organisation_id`, une politique `cloison` avec RLS forcée, un rattachement composite à l’organisation et les permissions minimales d’`erp_app`. Contrôler côté service que les liens commerciaux appartiennent à la même branche. Les éventuels liens interbranches sont réservés aux références publiées et expressément prévus dans leur contrat.

### Identité et qualité

- Les clés externes sont uniques par source et organisation. Les couples fabricant–modèle normalisés et les GTIN vérifiés servent à détecter les collisions entre sources. Les homonymes et collisions ambiguës demandent une revue.
- Un GTIN reste une chaîne et conserve ses zéros initiaux. Valider la forme et la somme de contrôle, puis distinguer preuve d’attribution, code-barres interne SMARTE et champ absent.
- Une variante doit avoir un parent identifié et une combinaison d’attributs valide et distincte. Couleur ou taille peuvent constituer un SKU lorsqu’elles correspondent à un article vendu. Une famille, un mot clé ou une ligne synthétique ne forme pas un parent.
- L’index de recherche peut être reconstruit. Ses champs publiables, sa version et sa fraîcheur dépendent du référentiel, jamais l’inverse. La preuve d’éligibilité et le stock restent des lectures SMARTE.

### États et transactions

| Objet | Transitions et gardes |
| --- | --- |
| Fiche de qualification | `brouillon` → `non_verifie` → `verifie` → `approuve` → `publie` → `archive`. Le réviseur peut demander correction avant publication. Une édition crée une révision de travail. Une nouvelle publication remplace la révision publique seulement après validation. |
| Démonstration | `demo` se lit uniquement dans un contexte isolé et identifié. Pour reprendre une référence réelle d’une démonstration, créer un nouveau dossier avec ses preuves. |
| Retrait de la vente | Une publication peut revenir à `approuve` ou être archivée. Le retrait invalide les lectures et les nouveaux achats. Les commandes et engagements déjà enregistrés gardent les parcours de suivi, d’exécution ou de régularisation existants. |
| Héritage | Lors de la préparation d’une boutique, enregistrer les identifiants déjà éligibles dans une cohorte. Après activation, un SKU non répertorié suit les états V3. À la qualification d’un article hérité, remplacer l’exception par sa publication ou un retrait explicite. |
| Lot | `prepare` → `invalide` si diagnostics bloquants, ou `valide` → `applique`. Un rejeu renvoie le reçu en vigueur. La même empreinte ne recrée rien après application. Après annulation, la restauration ou réapplication éventuelle est une action explicite et journalisée. |
| Annulation | Calculer le plan inverse avant d’écrire. Si une version, un rattachement, une publication ou une dépendance aval a changé, retourner un conflit et préserver l’état. L’annulation propre passe en `annule` dans la même transaction. |
| Vente | La décision de publier/retirer et la création de commande verrouillent les mêmes SKU dans l’ordre stable existant. Le devis ne réserve rien. La commande relit l’éligibilité, le TTC, les frais et la quantité après verrouillage avant création des réservations. Un reçu identique déjà émis peut être rejoué. |

Une fiche publiée peut être en rupture. La préparation à la vente est évaluée par SKU, lieu et canal, à partir des conditions valides et du stock courant. Les rapports distinguent disponibilité inconnue et quantité nulle.

## Choix, expérience et suivi

| Entité | Champs et règles |
| --- | --- |
| Relation produit | Parent ou SKU source, cible, type complément/alternative/compatibilité, preuve et justification. L’expiration ou l’archivage d’une cible retire le lien public. |
| Collection et expérience | Identifiant et révision, contenu, univers, placement, dates, statut et références de médias et d’offres. Contient une scène World, un contenu Explore ou une mise en avant si prévu par le type. |
| Pack et composition | Définition métier, budget indicatif, composants essentiels ou facultatifs, alternatives compatibles, contraintes. Une sélection utilisateur contient les SKU et quantités confirmés. Le total et la disponibilité se recomputent sur les lectures réelles puis au devis. Pour Studio, indiquer les dimensions attestées et conserver une vue 2D. |
| Passerelle GTA | Référence publique du cours, formation/usage/compétence associé, référence publique d’une collection, d’un pack ou d’un produit GLOMARI, états et dates. Les avantages activés ont une règle d’éligibilité approuvée. |
| Préférence et favori | Mode visuel, mouvement, SKU ou parent favori et récents. Préférences locales par vitrine et organisation par défaut. Synchroniser avec un compte seulement sur parcours autorisé. |
| Étape de Journey | Référence de commande, fait métier, date, source identifiée, ordre, statut et identifiant d’événement. Dédupliquer les événements. Préserver des états stables pour les événements incomplets, tardifs ou hors ordre. |
| Avantage et fidélité | Compte dans sa branche, règle validée, événement déclencheur, mouvement et solde existant. Les règles contrôlent validité et retrait. |
| Événement d’expérience | Version, moment AIDA-SF, type appartenant à une liste fermée, contexte de vitrine, identifiants publics autorisés et provenance test ou réelle. Aucun texte de recherche brut, jeton ou contact. Agrégation et conservation selon politique de l’organisation. |

Les contenus gérés suivent brouillon, aperçu, approbation, publication et archivage. Le rendu ne présente que leurs versions et liaisons effectivement publiées. Les contrats publics ne contiennent aucun prix d’achat, fournisseur privé, marge, note de preuve interne, dossier client d’un autre compte ni détail de quantité vendable.

