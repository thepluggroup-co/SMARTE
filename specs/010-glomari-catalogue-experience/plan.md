# Implementation Plan — Catalogue et expérience GLOMARI V3

**Fonctionnalité** `010-glomari-catalogue-experience`

**Branche Git de travail** `009-glomari-marketplace-web`

**Date** 2 décembre 2026

**Source** [Spécification 010](spec.md) · [Prompt intégral](<../../docs/GLOMARI Master prompt V3 integral.md>)

## Summary

Étendre la vitrine HTML de SMARTE et son canal de vente. Le catalogue V3 vise 2 700 parents vérifiables dans 9 univers et au moins 129 familles. Le premier lot apporte la qualification et l’import, la recherche paginée et les raccordements panier, commande et suivi. SMARTE conserve les identifiants, les règles de prix et le stock vendable. Un circuit distinct contrôle la publication et admet progressivement les références commerciales existantes. Les packs, le conseil, les passerelles GTA et les expériences avancées suivent en réutilisant les mêmes offres.

## Technical Context

| Domaine | Choix et situation locale |
| --- | --- |
| Langage et runtime | TypeScript 5.9 et Node.js ≥ 22. La vitrine native est en HTML, CSS et JavaScript. |
| Dépendances principales | Fastify 5, client `pg`, PostgreSQL 16 et conventions existantes. Recherche relationnelle et textuelle, avec extension PostgreSQL `pg_trgm` pour les fautes simples à éprouver sur l’instance de recette. |
| Persistance | SMARTE pour données ERP, qualification, révisions, états et événements. Stockage navigateur pour choix locaux de panier et préférences. Liaison session/jeton réutilisée pour comptes et suivi. |
| Tests | Vitest et injection Fastify sur PostgreSQL 16 de test. Automatisation navigateur visant directement SMARTE et vérifications manuelles d’accessibilité et de réseau lent. |
| Plateforme | Développement Windows via PowerShell et recette PostgreSQL dédiée. Hébergement prévu avec SMARTE, conteneurs et Caddy, vitrine de même origine. Cibles mobile Android et iOS, tablette et desktop. |
| Type de projet | Évolution du monolithe modulaire et de ses deux vitrines HTML. `glomari-web` assure la compatibilité d’adresses via redirection. |
| Objectifs de performance | LCP ≤ 2,5 s, INP ≤ 200 ms et CLS ≤ 0,1 au 75ᵉ percentile mobile selon le profil documenté. Mesurer quatre volumes de recette jusqu’à 100 000 références et les parcours à froid/chaud. La lecture initiale charge au plus une page d’offres. |
| Contraintes métier | XAF entiers, TVA facultative, stock et prix validés dans SMARTE, rôles par organisation et branche. Parcours Essential complet, images autorisées et scènes avancées différées. |
| Étendue | 9 univers, au moins 129 familles et 300 parents par univers, avec données pilote réelles et essais d’échelle isolés. Les preuves requises, l’éligibilité à la vente et les intégrations externes ont leurs propres critères. |

### Interfaces et écarts constatés

- `src/canalenligne.ts` sert le catalogue historique limité à 2 000 articles. `public/marketplaces/marketplaces.js` le télécharge intégralement avant de filtrer. Ajouter les lectures V3 bornées et la résolution par identifiant avant de basculer l’interface.
- `src/logistique.ts` gère un import ERP qui peut agir sur le stock et le prix. Le circuit V3 enregistre les brouillons, preuves et états dans un lot indépendant. Adopter ou publier des SKU avec les contrôles de métier.
- `src/canalenligne.ts` recalcule le devis, vérifie la réservation et déduplique les confirmations. `public/marketplaces/commande.js` les appelle. L’affichage Journey s’enrichit avec les faits de `src/pilotage.ts`, des paiements et du canal.
- `src/pedagogie.ts` sert les cours GTA et leurs demandes. `src/comptesclients.ts` gère sessions, commandes et points. Exploiter ces droits et états pour les passerelles et Rewards.
- Les changements locaux incluent des vitrines et la migration `0055_commandes_vitrine.sql`. À l’ouverture des lots, identifier les éléments à intégrer à la base de branche et choisir le prochain numéro disponible. [Audit et décisions](research.md)

## Constitution Check

La constitution de `.specify/memory/constitution.md` est encore le modèle de départ. Le contrôle du plan applique les règles métier et techniques documentées dans le dépôt. [Règles SMARTE](../../CLAUDE.md)

| Contrôle | Avant la recherche | Après la conception |
| --- | --- | --- |
| Source de vente et stabilité | Réutiliser l’ERP, les identifiants et le workflow de commande. | Hors publication, les lots V3 ne touchent ni au stock ni au prix effectif. Catalogue, caisse et commande conservent les SKU ERP et les règles de prix. |
| Cloisonnement | GLOMARI pour le stock, GTA pour la formation. Authentification et rôles à l’entité. | RLS forcée, clés composites, `erp_app`, écrans protégés par `protege()` et vérification des droits de branche. Les passerelles transportent des références publiques. |
| Préservation | Migration incrémentale, tests et retour arrière en recette. | Routes historiques compatibles, cohorte d’articles en transition, nouvelles migrations numérotées, instantané avant bascule et procédure de retour contrôlée. |
| Paiement et confidentialité | Seuls les états fiables autorisent la confirmation. Secrets et données privées côté serveur. | Réutilisation des transitions signées du prestataire et des accès de suivi. Publications bornées à une projection de champs publics. |
| Qualité des livrables | Relire par lot avant proposition de fusion. | Matrice FR/SC, recette en environnement jetable, mesures d’échelle et contrôle humain d’accessibilité. |

Les deux contrôles passent. Les preuves de données, médias et services externes sont des conditions d’activation consignées dans les lots correspondants.

## Project Structure

### Documentation (this feature)

```text
specs/010-glomari-catalogue-experience/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── cataloguepublic.md
│   ├── administration.md
│   └── experience.md
└── checklists/requirements.md
```

### Source Code (repository root)

| Périmètre | Points d’intégration |
| --- | --- |
| SMARTE, catalogue et vente | `src/canalenligne.ts`, `src/commerce.ts`, `src/logistique.ts`, `src/articles.ts`, `src/entrepots.ts`, `src/manifestations.ts`, `src/serveur.ts`, nouveaux modules de qualification/recherche selon le découpage du lot. |
| SMARTE, suivi et passerelles | `src/paiementenligne.ts`, `src/pilotage.ts`, `src/comptesclients.ts`, `src/pedagogie.ts`, `src/care.ts`, `src/precommandes.ts` et `src/mall.ts` pour l’audit des portes de vente existantes. |
| SMARTE, interface | `public/marketplaces/`, administration du catalogue dans `public/`, libellés d’erreur existants et `scripts/apercu.ts` pour la recette. |
| SMARTE, données et contrôles | `migrations/`, `scripts/`, `tests/`, et les dossiers documentaires requis dans les sections I.24 et II.28 du prompt. |
| Dépôt voisin | `glomari-web/proxy.ts` et contrats historiques 009 comme points de non-régression. Les nouvelles fonctions sont montées dans la vitrine SMARTE. |

**Structure Decision**

Garder le monolithe SMARTE et les vitrines natives comme surface d’évolution. La préparation du catalogue, la publication, les lectures et la vente s’appuient sur les frontières existantes. Les ajouts persistent les données manquantes dans la même base et gardent les systèmes de stock, paiement et formation en place. [Modèle](data-model.md) · [Contrat public](contracts/cataloguepublic.md) · [Administration](contracts/administration.md) · [Parcours](contracts/experience.md)

## Ordre de livraison

| Lot | Dépendances et portée | Résultat contrôlable |
| --- | --- | --- |
| A — Qualification et travaux parallèles de sourcing | Établir l’état de départ et le plan de migration. Introduire taxonomie, identité, preuves, états, import, export, reprise et admin. En parallèle, sélectionner un pilote et qualifier ensuite les familles des neuf univers. | FR-001–008, FR-013, FR-022. Lot pilote idempotent et réversible. Progression sur 2 700 parents suivie par univers. Les chiffres commerciaux augmentent à mesure que les preuves arrivent. |
| B — Parcours commercial prioritaire | Partir d’offres éligibles. Exposer les lectures V3, adapter la vitrine, résoudre les UUID du panier, ajouter fiche indexable, étapes du checkout, suivi Journey et base Essential. Reporter les états de paiement et de livraison provenant des prestataires. | FR-009–011, FR-013–015, FR-020. Montrer la totalité du parcours, y compris prix changé, concurrence du dernier SKU, reprise et retour depuis paiement. |
| C — Choix, budget et GTA | Réutiliser un catalogue V3 opérationnel et les cours GTA publiés. Ajouter comparateur, favoris et récents, recommandations, Smart Advisor déterministe, Pack Builder, passerelles. Intégrer Explore selon les contenus vérifiés. | FR-012, FR-016–018, FR-020. Test des deux sens GTA–GLOMARI, d’un pack réel et de la démonstration de budget. |
| D — Pilotage, fidélité et immersion | Étendre l’admin et les mesures AIDA-SF, World et Studio d’abord en 2D, Rewards sur règles validées. Activer le 360°, la 3D ou la réalité augmentée quand les modèles, droits et capacités sont confirmés. | FR-018–022. Rendu de repli, médias et avantages vérifiés, parcours libre, données d’essai distinctes, bilan WCAG et performances. |

Les lots A et B commencent dans une organisation de recette avec inventaire de l’existant. Avant une bascule autorisée, prendre un instantané des données concernées, comparer lectures historiques et V3 sur la cohorte et éprouver l’annulation du lot. Le retour à un adaptateur de lecture historique garde les contrôles de visibilité déjà en vigueur. Après de nouvelles commandes, corriger par migration compatible ou retour d’interface et conserver l’historique des transactions. La [recette](quickstart.md) détaille les preuves de sortie.

### Dépendances métier à suivre

Assortiment documenté et export fournisseur, droits des médias, prix validés, préparation et preuve de livraison, exigences alimentaires, validation du business plan et avantages GTA/Rewards ont des propriétaires métier. Les lots visibles avec données fictives se limitent à l’essai. L’objectif de 2 700 parents ne vaut pas autorisation de les commercialiser. Le soutien à 100 000 références est évalué en charge, hors mise en place des futures fonctions multivendeurs ou panafricaines. L’ouverture commerciale et les intégrations réelles ont leur décision de mise en ligne.

## Programme des prochaines étapes

Point de départ au 3 décembre 2026. Les phases et priorités reprennent les parties I.23, II.26–27, III.3 et IV du prompt maître. Les semaines ci-dessous sont des fenêtres de travail proposées à compter du démarrage. Les équipes métier et partenaires confirment leurs dates d’intervention avant la recette réelle. [Prompt maître V3](<../../docs/GLOMARI Master prompt V3 integral.md>)

La recette documentée compte 592 tests Vitest réussis, 2 ignorés et 20 parcours Chrome. Dispatch a été vérifié avec un GLB texturé de recette et des états ERP de commande et de colis. Le corpus analysé compte 9 parents documentés sur 2 700, 10 lignes de variante et 0 offre prête à vendre dans ces deux lots. La recette réelle reprend l’existant sur une cohorte approuvée. [Rapport de tests](<../../docs/Immersive commerce/Test report.md>) · [Validation du catalogue](<../../docs/Catalogue intelligence/Validation report.md>)

| Fenêtre proposée | Travail et rôle pilote proposé | Preuve attendue pour clôturer |
| --- | --- | --- |
| Semaine 1 · P0 · Achat et suivi | Technique et recette. Partir des suites catalogue, commande, Dispatch et paiement. Compléter les cas navigateur de changement de prix, rupture, interruption, échec de paiement et reprise. Vérifier les états de retard, retour et remboursement dans Journey et exploiter les informations SAV, notices et garanties autorisées lorsqu’elles sont disponibles. T026, T028, T041, T045. | Le devis correspond au TTC et aux frais SMARTE. Le rejeu conserve un reçu unique. Les exceptions restent lisibles et actionnables. Le suivi présente les faits ERP et les confirmations signées. |
| Dès la semaine 1 · P0 · Assortiment pilote | Catalogue, achats et exploitation, en parallèle de la recette. Revoir les 9 dossiers sources et sélectionner les premières offres éligibles à Douala ou Yaoundé selon les disponibilités confirmées. Rassembler par SKU la preuve fournisseur, l’unité et le prix approuvés en XAF, le lien ERP, le stock par site, les conditions de remise, la conformité et les droits des médias applicables. T013, T014, T024. | Chaque offre du pilote dispose d’un dossier traçable et d’une décision de publication. L’import est rejouable. Le tableau par univers compte les parents distincts et suit la progression vers 300 par univers. |
| Semaines 1–2 · P0 · Recette et bascule | Technique, recette et exploitation. Couvrir les 25 scénarios du prompt, les anciennes commandes et le retour à la lecture historique sur un instantané de recette. Organiser 10 essais de trouvabilité. Vérifier WCAG 2.2 AA avec clavier et lecteur d’écran, réseau lent et mouvement réduit, sur Android modeste, iOS, tablette et ordinateur. T039, T076–T079. | La matrice rattache chaque scénario à une preuve ou à un écart. Neuf participants sur dix retrouvent la catégorie et ouvrent la fiche. Le bilan distingue laboratoire et terrain pour les cibles mobiles p75 de LCP ≤ 2,5 s, INP ≤ 200 ms et CLS ≤ 0,1. Le retour à la lecture historique préserve commandes, réservations et règles d’éligibilité. |
| Après disponibilité des accès · P0 · Pilote réel | Commerce, exploitation et partenaires de paiement et de remise. Valider les modes effectivement ouverts, leurs frais, les retours opérateur et les preuves de livraison. Répéter l’achat et la remise sur la cohorte éligible. La direction commerciale décide du périmètre d’ouverture à partir des résultats. T045, T078–T080. | Une recette autorisée couvre confirmation, échec, reprise et remise. Les modes activés disposent d’un interlocuteur, d’une procédure d’incident et d’une solution de retour. |
| Après disponibilité du catalogue pilote · P1 · Choix, GTA et pilotage | Catalogue, équipe GTA et responsables produit. Qualifier un pack réel, ses alternatives et un cours publié associé, puis vérifier le choix, le budget et les liens dans les deux sens. Compléter le tableau de préparation par lieu et canal et valider les événements AIDA-SF et les contrôles d’accès. T050, T059, T065. | Le pack utilise les prix et le stock courants. Les événements métier de commande, paiement et remise sont comptés une fois et les signaux de navigation suivent le consentement. Les relations et avantages activés disposent d’une règle approuvée. |
| Après preuve d’utilité et droits disponibles · P2/P3 · Immersion et fidélité | Contenu, catalogue et produit. Alimenter Explore, World, Studio et Rewards avec des contenus et règles approuvés. Utiliser le rendu GLB Dispatch pour les SKU disposant d’un modèle autorisé. Évaluer le 360° et la réalité augmentée sur les appareils cibles. T073–T074. | Les médias se chargent à la demande, les fonctions essentielles restent disponibles en 2D et chaque avantage actif est justifié par une règle métier. |
| En continu · Clôture de la V3 | Catalogue, finance et direction. Qualifier les lots suivants par univers, rapprocher les exports avec SMARTE et faire arbitrer l’écart de prévision de 1 908 660 000 FCFA. T024, T081. | Les exports établissent 2 700 parents distincts et au moins 300 par univers, zéro SKU dupliqué, orphelin ou variante incohérente. Le bilan indique les références autorisées par canal et l’arbitrage financier. |

**À engager en premier** Ouvrir T041 et T079 sur la base de recette. En parallèle, ouvrir T024 sur la cohorte pilote et relever les preuves manquantes par SKU. Pour T077, reprendre notamment les dépassements LCP et INP mesurés en laboratoire et profiler la recherche avant d’élargir les volumes de vente. Un pilote autorisé peut avancer pendant l’extension du corpus. La clôture V3 suit les critères de la spécification. [Tâches](tasks.md) · [Recette](quickstart.md) · [Performances](<../../docs/Immersive commerce/Performance report.md>) · [Rapprochement financier](<../../docs/Catalogue intelligence/Pricing strategy.md>)

## Complexity Tracking

Aucune dérogation identifiée. La qualification versionnée et les lectures V3 ont chacune un rôle dans le passage à l’échelle et la compatibilité. Les variantes techniques et conditions d’activation sont documentées dans la [recherche](research.md).

