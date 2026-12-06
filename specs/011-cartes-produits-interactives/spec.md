# Feature Specification: Cartes produits interactives de la vitrine GLOMARI

**Feature Branch**: `011-cartes-produits-interactives`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Cartes produits interactives pour la vitrine GLOMARI servie par SMARTE (public/marketplaces/glomari.html, demande n° 22), sur le modèle de la maquette fournie par Achille « halo-animation (1).html » (cartes HALO). Chaque carte article : effet de profondeur qui suit le pointeur (inclinaison 3D, lumière qui suit le curseur), l'article qui se soulève au survol, au focus clavier ou au toucher, halo et ondes autour de l'article, petit indicateur animé, bordure et ombre à la couleur de l'univers ou de l'article. Sur téléphone : un toucher active la carte, un toucher ailleurs la désactive. Au clavier : la carte se sélectionne, Entrée ou Espace l'active, Échap la referme. Réduction des mouvements respectée (aucune animation ni inclinaison). Contenu de la carte lu dans SMARTE : nom, prix TTC en FCFA, courte description, note des avis publiés, photo de l'article (image détourée si disponible, sinon vignette neutre), bouton d'ajout au panier qui ajoute au vrai panier de la vitrine sans passer commande. Aucune donnée inventée : pas de prix ni de note fictifs. Grille de deux colonnes sur téléphone, plus sur grand écran. Rester léger sur réseau mobile 3G et 4G."

## Contexte

La vitrine GLOMARI servie par SMARTE devient la boutique publique (choix d'Achille du 5 décembre 2026, demande n° 22). Ses cartes d'articles sont aujourd'hui sobres : catégorie, nom, accroche, prix, boutons « Détails » et « Ajouter ». Achille a fourni une maquette, « halo-animation (1).html », qui montre l'effet recherché : une carte qui prend de la profondeur sous le doigt ou la souris, une lumière qui suit le pointeur, l'article qui se soulève au-dessus d'un halo coloré entouré d'ondes.

La maquette sert de modèle pour l'effet et le comportement, pas pour le contenu : ses casques, ses prix en dollars et sa note de 4,9 sont des exemples. Sur la vitrine, tout le contenu des cartes vient de SMARTE.

La vitrine propose déjà trois modes d'expérience au visiteur (Essential, par défaut, Enhanced et Immersive) et respecte le réglage « réduire les animations » du téléphone ou de l'ordinateur.

## Clarifications

### Session 2026-12-05

- Q: Dans quel mode d'expérience la carte animée s'affiche-t-elle ? → A: effet discret en Essential (mode par défaut), effet complet en Enhanced et Immersive.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Découvrir un article sur une carte vivante (Priority: P1)

Une cliente de Douala parcourt les électroménagers sur son téléphone. Elle touche la carte d'un réfrigérateur : la carte s'illumine à la couleur de l'univers, l'article se soulève au-dessus de son halo, des ondes s'en échappent. Elle voit d'un coup d'œil le nom, le prix en FCFA, la courte description et la note des clients. Elle touche une autre carte : la première se referme, la seconde s'anime.

**Why this priority**: c'est le cœur de la demande. Une carte qui attire l'œil et montre l'essentiel donne envie d'ouvrir la fiche ou d'ajouter l'article, sur un téléphone, là où se font la plupart des visites.

**Independent Test**: ouvrir la vitrine sur un téléphone avec des articles de démonstration publiés dans SMARTE, toucher une carte, puis une autre, puis une zone vide. Vérifier l'effet, puis comparer chaque nom, prix et note affichés avec ceux de SMARTE.

**Acceptance Scenarios**:

1. **Given** la liste des articles sur un téléphone, **When** la cliente touche une carte, **Then** la carte passe à l'état actif (lumière, article soulevé, halo, ondes, indicateur animé) et aucune autre carte ne reste active.
2. **Given** une carte active, **When** la cliente touche une zone hors des cartes, **Then** la carte revient à son état de repos.
3. **Given** un ordinateur avec une souris, **When** le visiteur survole une carte, **Then** la carte s'incline légèrement vers le pointeur, la lumière suit le pointeur, et tout revient en place quand le pointeur quitte la carte.
4. **Given** une carte, **When** elle s'affiche, **Then** le nom, le prix TTC en FCFA, la courte description et la note sont exactement ceux de SMARTE pour cet article.
5. **Given** un article qui n'a aucun avis publié, **When** sa carte s'affiche, **Then** aucune note ni aucune étoile n'apparaît.

---

### User Story 2 - Ajouter au panier depuis la carte (Priority: P1)

Le visiteur a trouvé l'article qu'il veut. Il touche « Ajouter » sur la carte : l'article entre dans le panier de la vitrine, le compteur du panier augmente et un court message confirme l'ajout. Aucune commande n'est passée à ce moment-là.

**Why this priority**: l'effet ne vaut que s'il mène à la vente. L'ajout doit marcher du premier coup, que la carte soit active ou non.

**Independent Test**: depuis une carte, ajouter un article au panier, ouvrir le panier et vérifier qu'il contient l'article et la bonne quantité, et que SMARTE n'a enregistré aucune commande.

**Acceptance Scenarios**:

1. **Given** une carte au repos ou active, **When** le visiteur touche « Ajouter », **Then** l'article entre dans le panier de la vitrine, le compteur se met à jour et un message de confirmation est annoncé, y compris aux lecteurs d'écran.
2. **Given** un toucher sur « Ajouter » ou « Détails », **When** il est fait, **Then** il déclenche le bouton et ne fait pas basculer l'état de la carte.
3. **Given** un article qu'on ne peut pas ajouter (par exemple plus disponible dans le magasin choisi), **When** sa carte s'affiche, **Then** le bouton d'ajout est désactivé ou remplacé, comme dans la vitrine actuelle, avec la raison en clair.

---

### User Story 3 - Utiliser les cartes sans souris ni animation (Priority: P2)

Un visiteur navigue au clavier ; une autre a réglé son téléphone pour réduire les animations ; un troisième a un vieux téléphone sur un réseau lent. Tous voient les mêmes informations et peuvent ajouter au panier, sans gêne.

**Why this priority**: la vitrine s'adresse à tous les clients. L'effet ne doit jamais empêcher de lire, de comprendre ou d'acheter.

**Independent Test**: parcourir les cartes au seul clavier, puis avec le réglage « réduire les animations », puis sur un réseau lent simulé ; vérifier que chaque carte reste lisible et que l'ajout au panier fonctionne.

**Acceptance Scenarios**:

1. **Given** la liste des cartes, **When** le visiteur passe d'une carte à l'autre au clavier, **Then** la carte sélectionnée est clairement repérable et ses boutons sont atteignables.
2. **Given** une carte sélectionnée au clavier, **When** le visiteur appuie sur Entrée ou Espace, **Then** la carte passe à l'état actif ; **When** il appuie sur Échap, **Then** elle revient au repos.
3. **Given** le réglage « réduire les animations » activé, **When** le visiteur parcourt les cartes, **Then** aucune inclinaison, aucun soulèvement animé et aucune onde n'apparaissent ; l'état actif se voit seulement par la bordure et la lumière, sans mouvement.
4. **Given** un réseau lent, **When** la liste s'affiche, **Then** le texte et les prix apparaissent avant les photos, et les cartes restent utilisables pendant le chargement.

---

### User Story 4 - Une couleur par univers (Priority: P3)

En passant des électroménagers aux meubles, le visiteur voit la couleur des cartes changer : chaque univers de GLOMARI a sa couleur d'accent, reprise par la bordure, l'ombre, le halo et le bouton d'ajout.

**Why this priority**: renforce le repérage et l'image de marque, mais la vitrine reste utile sans cela.

**Independent Test**: afficher des articles de deux univers différents et vérifier que leurs cartes portent des couleurs d'accent différentes, chacune lisible sur le fond.

**Acceptance Scenarios**:

1. **Given** des articles de deux univers, **When** leurs cartes s'affichent, **Then** chaque carte porte la couleur d'accent de son univers.
2. **Given** un article sans univers connu, **When** sa carte s'affiche, **Then** elle prend la couleur d'accent par défaut de GLOMARI (orange de la charte).

### Edge Cases

- Article sans photo : la carte montre une vignette neutre aux couleurs de GLOMARI, et l'effet de halo reste en place.
- Photo à fond plein (non détourée) : elle reste lisible dans la carte ; le soulèvement s'applique à toute la photo, sans déformation.
- Nom ou description très longs : le texte est coupé proprement sans déborder ni chevaucher le prix ou les boutons.
- Prix modifié dans SMARTE pendant la visite : la carte affiche le prix lu au dernier chargement ; le panier et la commande recalculent toujours le prix dans SMARTE avant de valider.
- Beaucoup de cartes à l'écran : une seule carte est active à la fois, et les cartes hors de l'écran ne consomment pas d'animation.
- Le visiteur change de mode d'expérience pendant sa visite : les cartes suivent aussitôt le nouveau mode, sans recharger la page.
- Écran très étroit (moins de 340 pixels) : les cartes passent sur une seule colonne.
- Toucher long ou glissement sur une carte pendant le défilement : la page défile normalement, sans activer ni incliner la carte.
- La vitrine de GTA n'est pas concernée : ses cartes de cours restent celles d'aujourd'hui.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Chaque carte d'article de la vitrine GLOMARI (accueil, liste du catalogue, résultats de recherche) DOIT avoir deux états visibles : repos et actif.
- **FR-002**: L'état actif DOIT montrer : une lumière plus forte à la couleur d'accent, l'article soulevé au-dessus de la carte, un halo coloré derrière l'article, des ondes qui s'en éloignent et un petit indicateur animé décoratif.
- **FR-003**: Avec une souris ou un pavé tactile, la carte DOIT s'incliner légèrement vers le pointeur et la lumière DOIT suivre le pointeur ; tout DOIT revenir en place quand le pointeur quitte la carte.
- **FR-004**: Sur un écran tactile, un toucher sur la carte (hors boutons) DOIT basculer son état actif ; un toucher hors des cartes DOIT ramener toutes les cartes au repos ; une seule carte DOIT être active à la fois. Le toucher ne DOIT jamais incliner la carte.
- **FR-005**: Au clavier, chaque carte DOIT pouvoir recevoir le focus avec un repère visible ; Entrée ou Espace DOIVENT basculer son état actif et Échap DOIT la ramener au repos ; les boutons de la carte DOIVENT rester atteignables.
- **FR-006**: Quand le réglage « réduire les animations » est actif, la vitrine NE DOIT montrer ni inclinaison, ni soulèvement animé, ni ondes, ni indicateur animé ; l'état actif DOIT rester perceptible par la bordure et la lumière seules.
- **FR-007**: L'effet DOIT suivre les modes d'expérience de la vitrine (choix d'Achille du 5 décembre 2026) : en mode Essential, celui par défaut, un effet discret (article soulevé et lumière à la couleur d'accent, sans inclinaison, sans ondes ni indicateur animé) ; en modes Enhanced et Immersive, l'effet complet décrit en FR-002 et FR-003. Le réglage « réduire les animations » l'emporte sur tous les modes (FR-006).
- **FR-008**: La carte DOIT afficher le nom, le prix TTC en FCFA, la courte description et, s'il existe des avis publiés, leur note moyenne et leur nombre, tels que SMARTE les fournit. Aucun prix, aucune note ni aucune description fictifs ne DOIVENT apparaître.
- **FR-009**: La carte DOIT afficher la photo de l'article fournie par SMARTE, ou une vignette neutre aux couleurs de GLOMARI quand il n'y en a pas.
- **FR-010**: Le bouton d'ajout DOIT ajouter l'article au panier existant de la vitrine, mettre à jour son compteur et annoncer l'ajout, sans créer de commande ; il DOIT suivre les mêmes règles de disponibilité que la vitrine actuelle (bouton désactivé ou remplacé, raison en clair).
- **FR-011**: Le bouton « Détails » DOIT rester présent et ouvrir la fiche de l'article comme aujourd'hui.
- **FR-012**: Chaque carte DOIT porter la couleur d'accent de l'univers de son article (bordure, ombre, halo, bouton d'ajout), ou la couleur d'accent par défaut de GLOMARI ; le texte et les boutons DOIVENT rester lisibles sur cette couleur.
- **FR-013**: Les cartes DOIVENT s'afficher sur deux colonnes sur un téléphone, une seule sous 340 pixels de large, et davantage sur les écrans plus larges.
- **FR-014**: Les éléments décoratifs (lumière, halo, ondes, indicateur) NE DOIVENT pas être annoncés par les lecteurs d'écran ; la carte DOIT être annoncée par le nom de l'article.
- **FR-015**: Le texte et le prix d'une carte DOIVENT apparaître sans attendre sa photo, et une carte DOIT rester utilisable pendant le chargement de sa photo.
- **FR-016**: Les cartes qui ne sont pas à l'écran NE DOIVENT pas être animées, et l'effet NE DOIT pas gêner le défilement de la page.

### Key Entities *(include if feature involves data)*

- **Carte d'article** : présentation d'un article publié de la branche GLOMARI. Elle montre ce que SMARTE fournit (nom, prix TTC en FCFA, courte description, photo, note et nombre d'avis publiés, univers) et porte un état, repos ou actif, propre à la page du visiteur et jamais enregistré.
- **Univers** : grande famille d'articles de GLOMARI (électroménager, gadgets électroniques, meubles, bien-être…). Il donne sa couleur d'accent à la carte.
- **Couleur d'accent** : couleur d'un univers, choisie dans la charte de GLOMARI, avec une couleur par défaut (orange) ; elle doit rester lisible avec le texte posé dessus.
- **Panier de la vitrine** : le panier existant ; la carte y ajoute un article et une quantité, rien d'autre.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Dans 100 % des cartes vérifiées en recette, le nom, le prix et la note affichés égalent ceux de SMARTE, et aucune carte d'article sans avis ne montre de note.
- **SC-002**: Sur le profil mobile de mesure (réseau 4G lent), la liste des articles affiche son contenu principal en moins de 2,5 secondes, et l'effet n'ajoute pas plus de 30 Ko compressés à la page.
- **SC-003**: Sur un téléphone Android d'entrée de gamme, l'activation d'une carte et le défilement d'une liste de 24 cartes se font sans saccade visible par les testeurs.
- **SC-004**: 100 % des actions d'une carte (activer, refermer, voir les détails, ajouter au panier) se font au seul clavier, et le contrôle automatique d'accessibilité ne relève aucune violation grave sur les pages des cartes.
- **SC-005**: Avec le réglage « réduire les animations », aucun mouvement n'est observé sur les cartes, sur ordinateur comme sur téléphone.
- **SC-006**: Lors de la recette avec Achille, au moins 9 testeurs sur 10 ajoutent un article au panier depuis une carte dès leur premier essai, sans aide.

## Assumptions

- La vitrine HTML de SMARTE (demande n° 22) est la base de travail ; cette fonctionnalité ne concerne pas glomari-web.
- Seule la vitrine GLOMARI change ; la vitrine de GTA garde ses cartes de cours actuelles.
- La maquette « halo-animation (1).html » fournie par Achille sert de référence pour l'effet, le comportement au toucher et au clavier et la réduction des animations. Son dessin de casque, ses prix et sa note ne sont pas repris.
- Les couleurs d'accent des univers sont choisies dans la charte de GLOMARI (indigo, violet, orange, lavande et leurs déclinaisons) ; tant que GLOMARI n'a pas attribué une couleur à un univers, la carte prend l'orange de la charte.
- La photo utilisée est la première photo publiée de l'article dans SMARTE. Une photo détourée (sans fond) rend mieux l'effet de soulèvement ; GLOMARI en fournira progressivement, sans que cela bloque la fonctionnalité.
- La « courte description » est le texte de vente publié dans SMARTE, à défaut l'accroche déjà affichée aujourd'hui.
- L'indicateur animé est purement décoratif et ne porte aucune information.
- Le panier, la disponibilité par magasin, la fiche article et la commande restent ceux de la vitrine actuelle ; cette fonctionnalité ne change que la présentation des cartes et leur comportement.
- Les modèles en trois dimensions déjà prévus pour la fiche article ne sont pas utilisés dans les cartes.
