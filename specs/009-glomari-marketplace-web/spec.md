# Feature Specification: Boutique en ligne GLOMARI Marketplace dans glomari-web (W1 à W5)

**Feature Branch**: `009-glomari-marketplace-web`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "Boutique en ligne GLOMARI Marketplace dans le dépôt glomari-web. Next.js App Router, TypeScript, Tailwind, application installable sur téléphone (PWA), en français et en anglais. Inspiration visuelle et parcours client : la vitrine bagisto/nextjs-commerce (accueil, catégories, fiche produit, panier, commande, compte). On reprend l'interface, jamais le moteur : aucune installation de Bagisto, Laravel ou PHP, aucun schéma GraphQL de Bagisto. SMARTE est le seul moteur. Catalogue, prix, promotions, stock vendable, zones de livraison, clients, commandes, paiements, suivi, avis et Care viennent uniquement des routes /marketplace/:org/* de SMARTE (section 6.1 de la fiche technique globale). Couche lib/smarte : client typé pour le navigateur (routes publiques seulement) et client serveur avec SMARTE_CLE_API, qui ne quitte jamais le serveur (aucune variable NEXT_PUBLIC_ contenant un secret). Aucune table de prix, de stock ou de client dans glomari-web : un cache seulement, invalidé par les webhooks signés de SMARTE (catalogue.article_modifie, stock.disponibilite_modifiee), dédoublonnés par identifiant d'événement. Disponibilité gardée en cache 30 secondes au plus. Panier : articles et quantités seulement. Commande validée par une route serveur, prix recalculés par SMARTE, refus clairs en cas de stock insuffisant ou de prix changé. Paiement déclaré réussi uniquement sur le statut lu dans SMARTE, jamais sur la redirection de l'opérateur. Modes de livraison : domicile, agence de voyage, point relais, retrait au Mall. Charte : indigo #2B0185, violet #6F2F9F, orange #F4A327, lavande #F6F2FB. Rendu côté serveur pour le référencement, pages légères pour les réseaux 3G et 4G. Tests Vitest et Playwright sur un SMARTE de test, dont un test qui vérifie qu'aucune clé secrète n'apparaît dans le code envoyé au navigateur. Ordre de travail : W1 à W4, puis W5 après le lot 2 de l'ERP. Références : docs/Fiche technique globale GLOMARI.md, sections 1.3, 2, 5, 6, 7 et 10."

## Contexte

SMARTE a livré tout ce que la Marketplace doit appeler : catalogue public, disponibilité par lieu, zones et points relais, commande avec réservation (lot 1), paiement Mobile Money avec un prestataire factice (lot 2), précommandes (lot 3), messages, avis, comptes clients et assistant Care (lot 4). Le 29 novembre 2026, une boutique Bagisto locale a prouvé le parcours de bout en bout (commande, retrait, facture, suivi) et a ajouté à SMARTE un mode serveur de la route de commande : devis, référence d'origine rejouable sans doublon, refus d'un prix changé.

La direction retient maintenant le dépôt `glomari-web`, prévu par la fiche (section 1.1) : une application Next.js où SMARTE est le seul moteur. La vitrine `bagisto/nextjs-commerce` sert seulement de modèle de disposition et de parcours.

## Clarifications

### Session 2026-11-29

- Q : Peut-on reprendre des fichiers ou des composants de la vitrine Bagisto ? → R : Non. Aucun fichier ni composant du dépôt Bagisto n'est copié. On reproduit seulement la disposition et le parcours, avec du code écrit pour glomari-web.
- Q : Quel moteur pour le catalogue, les prix, le stock, les clients et les commandes ? → R : SMARTE seul, par ses routes `/marketplace/:org/*`. Ni Bagisto, ni Laravel, ni PHP, ni GraphQL.
- Q : Quel périmètre pour cette fonctionnalité ? → R : W1 à W4, puis W5 (le lot 2 de l'ERP est livré). Compte client (W6), précommandes (W7), Care et avis (W8), affiliation (W9) et applications mobiles (W10) viendront ensuite.
- Q : Quel magasin sert une commande, notamment vers les autres villes par agence de voyage ? → R : Le Mall de Douala ou celui de Yaoundé, selon le magasin choisi par le client.
- Q : Qui fournit les contenus du site (adresse, horaires, textes légaux) ? → R : GLOMARI, progressivement ; les repères « [À FOURNIR] » restent visibles en attendant.
- Q : Où héberger la boutique ? → R : Au même endroit que SMARTE, pour garder une connexion directe entre les deux.
- Q : Que devient la boutique Bagisto installée sur le poste ? → R : Rien n'est arrêté ni retiré ; cette fonctionnalité n'y touche pas. Ses acquis côté SMARTE (devis, référence sans doublon, refus d'un prix changé, catalogue enrichi, remise au magasin) sont repris.
- Q : Que fait la boutique quand SMARTE est arrêté ? → R : Elle refuse la commande avec un message clair. Elle ne garde aucune commande pour l'envoyer plus tard.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Le visiteur trouve un article et voit son vrai prix et sa disponibilité (Priority: P1)

Depuis son téléphone, sur un réseau 3G, un visiteur ouvre la boutique, parcourt les catégories (Maison, puis Cuisine), cherche « mixeur », trie par prix et ouvre la fiche du mixeur compact. Il voit les photos, le prix TTC, la promotion du jour, le choix de couleur, et « Disponible au Mall de Douala » ou « Disponible à Yaoundé ». Les articles de la même catégorie sont proposés en bas de la fiche.

**Why this priority**: Sans catalogue fiable, aucune vente en ligne. C'est la règle R1 : un seul stock, au même prix qu'en rayon.

**Independent Test**: Avec un SMARTE de test et trois articles, ouvrir l'accueil, une catégorie, une recherche et une fiche : chaque prix affiché égale le prix TTC renvoyé par SMARTE ; un article sans stock dans le magasin choisi ne peut pas être ajouté au panier.

**Acceptance Scenarios**:

1. **Given** une boutique ouverte dans SMARTE, **When** le visiteur ouvre l'accueil, **Then** il voit les catégories, des articles en promotion et l'accès au catalogue, en français par défaut, et en anglais s'il le choisit.
2. **Given** le catalogue, **When** le visiteur filtre par catégorie (deux niveaux), par marque ou par disponibilité, cherche un mot ou trie par prix, **Then** la liste ne montre que les articles correspondants.
3. **Given** une fiche produit, **When** elle s'affiche, **Then** le prix TTC et la promotion sont ceux de SMARTE, la disponibilité est donnée par lieu sans aucune quantité, et un article avec variantes propose de choisir la variante.
4. **Given** un article sans stock vendable dans le magasin choisi, **When** le visiteur veut l'ajouter, **Then** le bouton est désactivé et le message indique où il est disponible, s'il l'est ailleurs.
5. **Given** un article modifié dans SMARTE (prix, nom, photo), **When** SMARTE envoie son événement signé, **Then** la boutique affiche la nouvelle valeur sans redémarrage.

---

### User Story 2 - Le client commande et son stock est réservé (Priority: P1)

Le client ajoute le mixeur au panier, choisit « Livraison à domicile » à Akwa, saisit son nom et son téléphone, choisit « Orange Money », vérifie le total calculé par SMARTE (article et frais de livraison), puis valide. Il reçoit la référence `WEB-…`, le délai de réservation et le lien de suivi.

**Why this priority**: C'est la vente elle-même. La réservation protège le client et le magasin pendant le paiement.

**Independent Test**: Parcours Playwright complet jusqu'à la commande réservée sur un SMARTE de test ; la commande, ses lignes et sa réservation existent dans SMARTE avec les mêmes montants que l'écran.

**Acceptance Scenarios**:

1. **Given** un panier, **When** le client change une quantité, **Then** elle reste limitée au stock vendable du magasin choisi.
2. **Given** l'étape commande, **When** le client choisit un mode de livraison, **Then** les choix suivent SMARTE : domicile (zone et adresse), agence de voyage (ville et agence), point relais (liste des relais actifs), retrait au Mall (lieu de retrait), avec les frais de la zone.
3. **Given** des coordonnées valides, **When** le client arrive au récapitulatif, **Then** le total par ligne, les frais et le total sont ceux calculés par SMARTE.
4. **Given** un prix changé entre le récapitulatif et la validation, **When** le client valide, **Then** la commande est refusée, le nouveau total est affiché et le client doit le confirmer.
5. **Given** un stock devenu insuffisant, **When** le client valide, **Then** la commande est refusée avec la quantité encore disponible, et rien n'est réservé.
6. **Given** un double clic ou une connexion coupée pendant la validation, **When** la même commande est renvoyée, **Then** une seule commande existe dans SMARTE.
7. **Given** une commande réservée, **When** la confirmation s'affiche, **Then** elle montre la référence, l'heure de fin de réservation et le lien de suivi, et le panier est vidé.

---

### User Story 3 - Le client paie par Mobile Money et suit sa commande (Priority: P1)

Après la commande, le client appuie sur « Payer avec Orange Money ». La boutique affiche l'instruction de l'opérateur (« Validez le paiement sur votre téléphone ») et attend. Dès que SMARTE a reçu l'avis signé de l'opérateur, la page passe à « Paiement reçu ». Plus tard, le lien de suivi montre l'étape du colis. Un autre client, qui paie à la livraison, voit le montant exact à remettre au livreur.

**Why this priority**: Règles R6 et 1.3.3 : le paiement mobile est le cœur de la vente en ligne, et seul l'opérateur, par SMARTE, confirme un paiement.

**Independent Test**: Sur un SMARTE de test avec le prestataire factice, lancer le paiement, envoyer un avis factice signé à SMARTE : la page d'attente passe à « Paiement reçu » ; sans avis, elle ne le dit jamais, même après un retour depuis l'opérateur.

**Acceptance Scenarios**:

1. **Given** une commande réservée payable par Mobile Money, **When** le client lance le paiement, **Then** l'instruction de l'opérateur s'affiche et la page interroge le statut toutes les 5 secondes, 10 minutes au plus.
2. **Given** l'avis signé reçu par SMARTE, **When** la page lit le statut « payée » ou un statut suivant, **Then** elle annonce le paiement reçu.
3. **Given** un retour du client depuis la page de l'opérateur sans avis reçu par SMARTE, **When** la page s'affiche, **Then** elle reste en attente et n'annonce aucun paiement.
4. **Given** 10 minutes sans confirmation, **When** l'attente s'arrête, **Then** la page explique que la confirmation peut encore arriver et donne le lien de suivi.
5. **Given** une réservation expirée ou une commande annulée, **When** le client veut payer, **Then** le paiement est refusé avec un message clair.
6. **Given** le paiement à la livraison, **When** la commande est réservée, **Then** la confirmation rappelle le montant à remettre au livreur ou au retrait.
7. **Given** le lien de suivi, **When** le client l'ouvre, **Then** il voit le statut de la commande et l'étape du colis, sans nom, téléphone ni adresse.

---

### User Story 4 - L'équipe garde une boutique à jour et sans secret exposé (Priority: P1)

Le responsable technique déploie glomari-web avec l'adresse de SMARTE, l'organisation, la clé de service et le secret des webhooks. La boutique est installable sur l'écran d'accueil du téléphone. Quand un prix ou un stock change dans SMARTE, la boutique se met à jour d'elle-même. Aucune clé n'est lisible dans le navigateur.

**Why this priority**: Principes 1.3.1 et 1.3.2 de la fiche : une seule vérité, aucun secret dans le navigateur. Sans ces fondations (W1), rien d'autre ne peut être mis en ligne.

**Independent Test**: Le test des secrets cherche la clé de service, le secret des webhooks et leurs noms dans tous les fichiers envoyés au navigateur : zéro résultat. Un webhook bien signé vide le cache ; un webhook mal signé est refusé ; le même événement reçu deux fois n'est traité qu'une fois.

**Acceptance Scenarios**:

1. **Given** la construction de production, **When** le test des secrets parcourt les fichiers envoyés au navigateur, **Then** il ne trouve ni la clé de service, ni le secret des webhooks, ni leurs noms.
2. **Given** un événement `catalogue.article_modifie` signé, **When** il arrive, **Then** le catalogue en cache est invalidé ; **Given** le même identifiant d'événement, **When** il arrive de nouveau, **Then** il est accepté sans nouveau traitement.
3. **Given** une signature fausse ou absente, **When** un webhook arrive, **Then** il est refusé et rien n'est invalidé.
4. **Given** un téléphone Android ou un iPhone, **When** le visiteur choisit « Ajouter à l'écran d'accueil », **Then** la boutique s'installe avec le nom, l'icône et les couleurs de GLOMARI.
5. **Given** SMARTE indisponible, **When** un visiteur ouvre la boutique ou valide une commande, **Then** un message clair s'affiche et aucune commande n'est prise.

---

### User Story 5 - Le visiteur découvre GLOMARI et laisse une demande (Priority: P3)

Un commerçant de Bafoussam lit la page « Devenir revendeur » et remplit le formulaire. Sa demande arrive dans le suivi commercial de SMARTE. Le site présente aussi le Mall, la livraison et le paiement, les entreprises, l'affiliation, la franchise, la formation avec GTA, le recrutement, GLOMARI Care, le contact et les mentions légales (W2).

**Why this priority**: Utile pour recruter les partenaires des quatre canaux (R2), mais la vente en ligne passe avant (ordre imposé par le business plan).

**Independent Test**: Envoyer le formulaire « Devenir revendeur » avec consentement : une fiche prospect et une opportunité existent dans SMARTE ; sans consentement, l'envoi est refusé ; avec le champ piège rempli, rien n'est créé.

**Acceptance Scenarios**:

1. **Given** une page du site, **When** elle s'affiche, **Then** elle est rendue côté serveur avec ses métadonnées, en français et en anglais.
2. **Given** un formulaire, **When** le visiteur l'envoie sans consentement, **Then** il est refusé avec un message clair.
3. **Given** un contenu que GLOMARI n'a pas encore fourni (adresse, horaires, textes légaux), **When** la page s'affiche, **Then** le repère « [À FOURNIR] » reste visible pour la recette.

---

### Edge Cases

- La boutique est fermée dans SMARTE : toutes les pages de la boutique affichent « Boutique momentanément fermée », le site institutionnel reste consultable.
- Un article du panier a été retiré du catalogue : il est signalé et retiré du panier à l'ouverture, sans bloquer les autres lignes.
- Le panier contient des articles disponibles dans des magasins différents : la commande porte sur un seul lieu ; le client est invité à choisir le magasin qui a tout, ou à retirer les lignes manquantes.
- La réservation expire avant le paiement : le paiement est refusé, la page propose de refaire la commande.
- Le client ferme la page d'attente du paiement : le lien de suivi donne le statut réel à tout moment.
- SMARTE répond « trop de tentatives » : message « Réessayez dans une minute », sans perte du panier.
- Un webhook arrive hors d'ordre ou en retard : il ne fait qu'invalider le cache, la lecture suivante prend l'état actuel de SMARTE.
- La langue anglaise est choisie : l'interface est en anglais, les noms et textes des articles restent ceux de SMARTE.
- Un article n'a pas de photo : une vignette neutre aux couleurs de GLOMARI s'affiche.
- Hors connexion : la boutique installée affiche une page d'information ; aucune commande n'est possible hors connexion.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Toute donnée de catalogue, prix, promotion, stock vendable, zone, point relais, client, commande, paiement et suivi DOIT venir des routes `/marketplace/:org/*` de SMARTE. glomari-web NE DOIT avoir aucune base de données ni aucune table de prix, de stock ou de client.
- **FR-002**: glomari-web NE DOIT contenir aucun fichier, composant ni schéma GraphQL du dépôt Bagisto, et NE DOIT installer ni Bagisto, ni Laravel, ni PHP. La disposition et le parcours de la vitrine `bagisto/nextjs-commerce` sont reproduits avec du code écrit pour glomari-web.
- **FR-003**: La couche `lib/smarte` DOIT offrir un client navigateur limité aux routes publiques de lecture et un client serveur qui seul utilise la clé de service. Aucune variable `NEXT_PUBLIC_` NE DOIT contenir de secret.
- **FR-004**: Le catalogue gardé en cache DOIT être invalidé par les webhooks signés de SMARTE (`catalogue.article_modifie`, `stock.disponibilite_modifiee`), dont la signature est vérifiée et l'identifiant d'événement dédoublonné. La disponibilité NE DOIT jamais être servie depuis un cache de plus de 30 secondes.
- **FR-005**: Le panier DOIT être gardé dans le navigateur et ne contenir que des identifiants d'articles et des quantités, jamais un prix.
- **FR-006**: Un article sans stock vendable dans le magasin choisi NE DOIT pas pouvoir être ajouté au panier ; une quantité NE DOIT pas dépasser le stock vendable connu.
- **FR-007**: La commande DOIT être validée par une route serveur de glomari-web : devis calculé par SMARTE, puis commande avec les totaux attendus et une référence unique par tentative, de sorte qu'un renvoi ne crée jamais de doublon. Un stock insuffisant ou un prix changé DOIT être refusé avec un message clair et, pour un prix changé, le nouveau total.
- **FR-008**: L'étape commande DOIT proposer les quatre modes de livraison de SMARTE (domicile, agence de voyage, point relais, retrait au Mall), avec les zones, frais et points relais lus dans SMARTE.
- **FR-009**: La confirmation DOIT afficher la référence, la fin de la réservation et le lien de suivi.
- **FR-010**: Le paiement Mobile Money DOIT être lancé par une route serveur de glomari-web. La page d'attente DOIT lire le statut dans SMARTE toutes les 5 secondes, 10 minutes au plus, et NE DOIT annoncer un paiement que sur un statut « payée » ou suivant lu dans SMARTE.
- **FR-011**: Pour le paiement à la livraison, la confirmation DOIT rappeler le montant à remettre.
- **FR-012**: La page de suivi DOIT montrer le statut de la commande et l'étape du colis, sans donnée personnelle.
- **FR-013**: L'interface DOIT exister en français (par défaut) et en anglais ; les textes des articles restent ceux de SMARTE.
- **FR-014**: Les pages du catalogue, des fiches et du site DOIVENT être rendues côté serveur, avec métadonnées, plan du site et `robots.txt`.
- **FR-015**: La boutique DOIT être installable (PWA) et afficher une page d'information hors connexion, sans permettre de commande hors connexion.
- **FR-016**: L'interface DOIT suivre la charte (indigo `#2B0185`, violet `#6F2F9F`, orange `#F4A327` pour les boutons d'action, lavande `#F6F2FB` pour les fonds) avec des contrastes accessibles.
- **FR-017**: Seule la boutique de l'organisation configurée (la branche GLOMARI) DOIT être visible ; aucune donnée de GTA ni d'une autre organisation.
- **FR-018**: glomari-web NE DOIT stocker aucune donnée de paiement ni aucune donnée personnelle de client.
- **FR-019**: Chaque code d'erreur renvoyé par SMARTE et utilisé par la boutique DOIT avoir un message en français et en anglais.
- **FR-020**: Les formulaires du site (W2) DOIVENT passer par `/capture/:code` de SMARTE, avec consentement obligatoire et champ piège `site`, sans rien conserver dans glomari-web.
- **FR-021**: Des tests Vitest et Playwright DOIVENT tourner sur un SMARTE de test, dont un test qui vérifie qu'aucune clé secrète n'apparaît dans le code envoyé au navigateur.

### Key Entities

- **Article affiché** : vue d'un article du catalogue SMARTE (nom, code, catégorie, marque, photos, prix TTC, promotion, texte de vente, variantes). Jamais de coût ni de quantité.
- **Disponibilité** : pour un article, quantité vendable par lieu, lue dans SMARTE et affichée seulement en « disponible / indisponible ».
- **Magasin choisi** : lieu de la boutique (Mall de Douala, Yaoundé) qui sert la commande ; préférence du visiteur, sans donnée personnelle.
- **Panier** : liste d'identifiants d'articles et de quantités, gardée dans le navigateur.
- **Devis** : totaux par ligne, frais et total calculés par SMARTE pour un panier, un lieu et un mode de livraison.
- **Commande** : référence `WEB-…`, statut, fin de réservation et jeton de suivi renvoyés par SMARTE ; glomari-web ne la garde pas.
- **Événement SMARTE** : identifiant, type, date et données, reçu par webhook signé, sert seulement à invalider le cache.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un client test passe de l'accueil à une commande réservée en moins de 3 minutes sur téléphone.
- **SC-002**: Sur le profil mobile de Lighthouse, l'accueil, une catégorie et une fiche produit affichent leur contenu principal en moins de 2,5 secondes, avec au plus 150 Ko de JavaScript compressé au premier chargement.
- **SC-003**: Dans 100 % des parcours testés, chaque prix et chaque total affichés égalent ceux de SMARTE.
- **SC-004**: Le test des secrets trouve 0 occurrence de la clé de service, du secret des webhooks et de leurs noms dans les fichiers envoyés au navigateur.
- **SC-005**: Une modification d'article dans SMARTE apparaît sur la boutique dans la minute qui suit la réception de son webhook ; une disponibilité affichée n'a jamais plus de 30 secondes.
- **SC-006**: 0 commande annoncée payée sans statut « payée » ou suivant lu dans SMARTE, sur l'ensemble des tests.
- **SC-007**: Quand deux clients commandent en même temps le dernier article, une seule commande réussit et l'autre client reçoit un message clair.

## Assumptions

- Les lots 1 et 2 de SMARTE sont livrés. Le paiement se teste avec le prestataire factice de SMARTE, jamais avec de vraies données.
- glomari-web est un dépôt séparé, à créer. Cette spécification et son plan vivent dans `specs/` du dépôt SMARTE, à côté de la fiche technique, et sont recopiés dans `glomari-web` à sa création (W1).
- La boutique est hébergée sur le même serveur que SMARTE, derrière le même Caddy, avec son propre domaine.
- Les contenus fixes (adresse et horaires du Mall, textes légaux, conditions de vente, politique de retours) restent marqués « [À FOURNIR] » tant que GLOMARI ne les a pas donnés ; ils arrivent progressivement.
- La boutique Bagisto locale (`integrations/glomari`) reste en place et continue de tourner ; glomari-web n'en dépend pas.
- W6 à W10 sont hors périmètre ; leurs routes SMARTE existent déjà pour W6 à W8.
