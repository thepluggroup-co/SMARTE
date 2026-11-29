# Organisation des modules SMARTE

La navigation affiche le Tableau de bord puis les modules de l’espace actif. Chaque module regroupe des écrans du même service sous un menu repliable. Un utilisateur voit les destinations que son rôle lui permet d’ouvrir. La proposition s’appuie sur les services et les rôles décrits dans l’organigramme GLOMARI. [Organigramme fonctionnel](<Fiche technique globale GLOMARI.md#33-organigramme-du-bp-traduit-en-rôles-smarte>)

| Module principal | Service de rattachement | Sous-modules |
| --- | --- | --- |
| Ventes et marketing | Direction commerciale et marketing GLOMARI | Commandes en ligne, Précommandes, Caisse, Mall, Portail grossiste, Vendeurs et gros, Prospection, Marketing, Promotions, Fiches de vente, Événements, Affiliés |
| Achats et logistique | Opérations, approvisionnement, entrepôts et livraison GLOMARI | Achats, Stocks, Entrepôt et importation, Dépôt-vente, Magasins, Rayons et étiquettes, Livraisons, Points relais |
| Relation client | Service client et SAV | Clients, Service client, GLOMARI Care, Assistant Care, Messages aux clients |
| Finance et comptabilité | Direction administrative et financière | Facturation, Recouvrement, Comptabilité, Trésorerie |
| Équipe et administration | RH, secrétariat et administration technique | Mon espace, Agenda, Tâches, RH, Performance, Documents, Accès |
| Direction et pilotage | Direction générale, gouvernance et contrôle de gestion | Tour de contrôle, Pilotage, Indicateurs, Rapports stock et ventes |
| Formation et scolarité | GTA et IP2EL | Formations, Cours en ligne, Université, Mentorat, Coaching, Foundation |
| Marketing et développement | Marketing GTA | Prospection, Marketing, Promotions, Événements, Affiliés |

### Rattachements entre services

- La caisse sert à vendre en magasin. La facturation, le rapprochement des encaissements et le recouvrement restent accessibles au service financier selon ses droits.
- Les précommandes sont suivies par l’équipe commerciale. Le bon d’achat, l’approbation et la réception suivent le circuit Achats. Le magasinier conserve l’accès de lecture aux campagnes.
- Les fiches clients et les tickets sont réunis sous Relation client avec les dossiers Care, les conversations de l’assistant et les messages. Le traitement d’un remboursement garde ses permissions de trésorerie.
- Le sous-module Stocks donne accès à l’état du stock, aux articles et catégories, aux mouvements, aux expirations, aux avaries, à la couverture et à l’import. Le catalogue utilisable en facturation conserve son point d’entrée de gestion.
- Les droits des utilisateurs et les responsabilités de l’organigramme sont deux niveaux distincts. Les contrôles d’entité, de rôle et de lieu restent appliqués par le serveur. [Catalogue des rôles](../src/catalogue.ts)

### Charte GLOMARI et aperçu

Le tableau de bord utilise le logo fourni, le violet `#632E7E`, l’orange `#E16615` et le motif orbital décrit aux pages 8 à 10 du brand book. Les pages 44 et 45 servent de référence pour le placement du logo et l’adaptation au mobile. Pour la demande d’effets 3D et 4D, les orbites et le logo occupent plusieurs plans et réagissent au pointeur dans le bandeau. Le visuel reste fixe sur écran tactile et lorsque la réduction des animations est activée.

Les 47 destinations ont été comparées à la version précédente avec leurs conditions d’accès. Les 18 tests ciblés ont réussi sur PostgreSQL. La recette Chromium a couvert l’ouverture des sous-modules, la restauration par espace, la réduction des animations, le cache du logo et le refus d’accès aux commandes pour le rôle Magasinier.

Les captures proviennent de SMARTE avec des données fictives. [Ordinateur](<../output/Aperçu GLOMARI/GLOMARI ordinateur.png>) · [Mobile](<../output/Aperçu GLOMARI/GLOMARI mobile.png>)

### Prochaines étapes

1. Valider les rattachements de la caisse, des précommandes, du catalogue et des accès techniques avec les responsables de service.
2. Vérifier les variantes de détail GTA et GLOMARI. Prioriser le parcours de scolarité et le circuit précommande, bon d’achat, réception, préparation et livraison. [Tâches de recette](../specs/008-refonte-interface-smarte/tasks.md)
3. Mesurer la réussite au premier essai des parcours GTA et GLOMARI avec les utilisateurs représentatifs. [Protocole de recette](../specs/008-refonte-interface-smarte/quickstart.md)
