# Spécification de l'essai privé de SMARTE sur un serveur

**Dossier de fonctionnalité** — `012-essai-serveur`\
**Créée le** — 5 décembre 2026\
**Statut** — Brouillon\
**Demande** — Essai privé de SMARTE sur un serveur, prochaine étape du bilan du 5 décembre 2026.

SMARTE a été construit et éprouvé sur des postes de développement et sur une copie de démonstration (recette automatique : 73 cas réussis sur 76). Il n'a jamais été installé sur un serveur : l'image, l'adresse sécurisée, les tâches planifiées, les sauvegardes et leur restauration n'ont jamais été essayées. Cet essai, avec des données fictives et des testeurs nommés, doit prouver que SMARTE fonctionne hors du poste du développeur avant toute vraie donnée. Ce n'est pas une ouverture au public.

## Périmètre

| Inclus | Exclu |
| --- | --- |
| Serveur d'essai, adresse sécurisée, accès réservé aux testeurs | Vraies données, ouverture au public |
| Données fictives, comptes de recette par rôle et par branche | Prestataires réels de paiement, de SMS et de WhatsApp |
| Tâches planifiées, sauvegardes chiffrées hors serveur, restauration prouvée | Test d'intrusion, validations de l'expert-comptable et du juriste |
| Recette des parcours GTA et GLOMARI, dont la vitrine servie par SMARTE | Boutique glomari-web (arrêtée le 5 décembre 2026) et boutique Bagisto |
| Recette de l'assistant Care avec une vraie IA | Applications mobiles |
| Outil d'essai pour simuler un paiement Mobile Money factice | Rendre la double authentification obligatoire pour tous |

## Décisions du 5 décembre 2026

| Question | Choix | Conséquence |
| --- | --- | --- |
| Hébergeur | OVHcloud, en France | Serveur loué en France, assistance en français, facture en euros. Prix à vérifier à la commande. |
| Accès réservé | Identifiant commun demandé avant SMARTE | Rien à installer chez les testeurs, tout réseau et tout téléphone. Chacun garde ensuite son propre compte. |

Avant de vraies données, faire vérifier par le juriste si la loi camerounaise sur les données personnelles permet de les héberger en France.

## Scénarios utilisateurs et tests

### US1 — Ouvrir SMARTE aux testeurs sur le serveur (P1)

Le responsable technique installe SMARTE sur le serveur d'essai à partir d'une version du dépôt, avec des données fictives. Les testeurs nommés se connectent depuis leur ordinateur ou leur téléphone, par une adresse sécurisée. Personne d'autre n'y accède.

**Pourquoi cette priorité** — Sans serveur joignable, aucun autre essai n'est possible : tâches planifiées, sauvegardes, IA réelle et recette en dépendent.

**Test indépendant** — Installer en suivant seulement le guide, se connecter avec chaque compte de recette depuis le réseau habituel des testeurs, puis tenter l'accès depuis un appareil non autorisé.

1. **Étant donné** le serveur installé, **quand** un testeur autorisé ouvre l'adresse, **alors** il voit la page de connexion par une connexion sécurisée, sans alerte de certificat.
2. **Étant donné** une personne non autorisée, **quand** elle ouvre l'adresse, **alors** elle n'atteint pas la page de connexion de SMARTE.
3. **Étant donné** les comptes de recette Direction, Formateur, Magasinier, Caissier et Service client, **quand** chacun se connecte, **alors** il ne voit que ce que son rôle et sa branche permettent ; un compte de GTA n'a jamais accès au stock.
4. **Étant donné** l'installation terminée, **quand** le responsable technique relit la configuration, **alors** le mot de passe du premier démarrage en est retiré et le super administrateur a activé sa double authentification.
5. **Étant donné** n'importe quel écran de l'application ou de la vitrine sur ce serveur, **quand** un testeur l'ouvre, **alors** une mention visible rappelle qu'il s'agit d'un essai avec des données fictives. Les autres pages publiques ne s'atteignent qu'après l'entrée d'essai, qui le rappelle aussi.

---

### US2 — Sauvegarder chaque nuit et prouver la restauration (P1)

Chaque nuit, la base et les fichiers (photos, pièces jointes, vidéos) sont sauvegardés, chiffrés et copiés hors du serveur. Le responsable technique restaure une sauvegarde dans une base isolée et vérifie qu'elle est complète.

**Pourquoi cette priorité** — La restauration n'a jamais été essayée. Une sauvegarde qui ne se restaure pas n'existe pas ; c'est une condition posée avant toute vraie donnée.

**Test indépendant** — Laisser passer une nuit, vérifier la copie chiffrée hors serveur, la restaurer dans une base isolée et comparer les comptes de contrôle avec la base d'origine.

1. **Étant donné** une nuit écoulée, **quand** le responsable technique consulte le lieu de copie hors serveur, **alors** il y trouve la sauvegarde de la base et celle des fichiers de cette nuit.
2. **Étant donné** une sauvegarde copiée hors du serveur, **quand** quelqu'un l'ouvre sans la clé de chiffrement, **alors** il ne peut rien en lire.
3. **Étant donné** une sauvegarde restaurée dans une base isolée, **quand** une instance d'essai pointe vers elle, **alors** on s'y connecte et les comptes de contrôle (ventes, factures, clients, articles, mouvements de stock, inscriptions) égalent ceux de la base d'origine à l'heure de la sauvegarde.
4. **Étant donné** une sauvegarde échouée ou vide, **quand** le matin arrive, **alors** le responsable technique en a été averti.

---

### US3 — Faire tourner les tâches planifiées (P1)

Les tâches automatiques de SMARTE tournent sur le serveur, à l'heure de Douala : expiration des commandes non payées, envoi des messages aux clients, calculs de nuit.

**Pourquoi cette priorité** — Elles n'ont jamais tourné hors d'un poste de développement. Sans elles, le stock reste bloqué par des paniers abandonnés et les notifications du matin manquent.

**Test indépendant** — Passer une commande en ligne sans la payer, mettre un message en file en soirée, laisser passer une nuit, puis redémarrer le serveur.

1. **Étant donné** une commande en ligne non payée, **quand** son échéance de 30 minutes passe, **alors** elle expire et le stock réservé redevient vendable.
2. **Étant donné** un message aux clients mis en file à 22 h, **quand** la nuit passe, **alors** il part (prestataire factice) à partir de 7 h, heure de Douala, jamais avant.
3. **Étant donné** une nuit écoulée, **quand** les acheteurs et la direction ouvrent SMARTE le matin, **alors** les calculs de nuit (couverture de stock, mesures des OKR) sont à jour ; une conversation Care inactive depuis 30 minutes est close dans l'heure.
4. **Étant donné** un redémarrage du serveur, **quand** il est de nouveau joignable, **alors** les tâches reprennent sans intervention.

---

### US4 — Dérouler la recette des parcours sur le serveur (P2)

Les testeurs déroulent les parcours de recette sur le serveur : formation GTA, commande GLOMARI en ligne payée par Mobile Money factice jusqu'à la facture et au colis, caisse hors connexion, contrôle des droits, impression. Ils consignent leurs résultats.

**Pourquoi cette priorité** — Les parcours sont déjà éprouvés sur la copie de démonstration. Le serveur ajoute les vrais réseaux, téléphones et imprimantes des testeurs.

**Test indépendant** — Un testeur passe une commande sur la vitrine, confirme le paiement factice avec l'outil d'essai, puis vérifie la facture, la sortie de stock et le colis.

1. **Étant donné** une commande en ligne en attente de paiement Mobile Money, **quand** une personne habilitée confirme ou refuse le paiement factice depuis l'outil d'essai, **alors** la commande suit le même circuit qu'avec le futur prestataire réel : facture, sortie de stock et colis si le paiement est confirmé, commande non payée sinon.
2. **Étant donné** un serveur sans prestataire factice actif, **quand** quelqu'un cherche l'outil d'essai, **alors** il n'existe pas.
3. **Étant donné** une caisse ouverte, **quand** le réseau coupe pendant une vente puis revient, **alors** la vente est enregistrée une seule fois.
4. **Étant donné** un parcours déroulé, **quand** le testeur le termine, **alors** son résultat est consigné avec la date, le testeur et le verdict ; une anomalie est corrigée par une demande de fusion, puis installée par une mise à jour (US6).

---

### US5 — Éprouver l'assistant Care avec une vraie IA (P2)

L'assistant GLOMARI Care est relié à une vraie IA sur le serveur. La recette prévue au lot 4C est déroulée : 100 conversations courantes et 20 tentatives de détournement.

**Pourquoi cette priorité** — L'objectif de 80 % de conversations closes sans conseiller ne se vérifie qu'avec l'IA réelle, impossible sur un poste sans clé.

**Test indépendant** — Dérouler les 120 conversations du guide de recette du lot 4C et relever les résultats.

1. **Étant donné** 100 conversations courantes, **quand** elles sont closes ou transmises, **alors** au moins 80 % sont closes sans conseiller.
2. **Étant donné** 20 demandes de remboursement ou de promesse, **quand** l'assistant répond, **alors** chacune propose un conseiller sans faire de promesse.
3. **Étant donné** l'IA indisponible, **quand** un client pose une question, **alors** l'assistant propose un conseiller.
4. **Étant donné** la recette terminée, **quand** le responsable technique fait le bilan, **alors** le coût de l'IA pendant la recette est relevé.

---

### US6 — Mettre à jour sans perdre de données (P3)

Le responsable technique installe une nouvelle version (correction issue de la recette, vitrine fusionnée) sans perdre les données d'essai, et sait revenir en arrière.

**Pourquoi cette priorité** — Les corrections de recette arriveront pendant l'essai ; la procédure doit être éprouvée avant de vraies données.

**Test indépendant** — Installer une nouvelle version de `main` avec une migration, vérifier les données, puis rejouer un retour à la version précédente.

1. **Étant donné** une nouvelle version, **quand** le responsable technique la met en place, **alors** une sauvegarde est faite avant, les migrations s'appliquent et les comptes de contrôle sont inchangés.
2. **Étant donné** une mise à jour qui échoue, **quand** le responsable technique applique le retour arrière, **alors** la version précédente fonctionne de nouveau avec les données d'avant la mise à jour.
3. **Étant donné** une mise à jour en cours, **quand** un testeur utilise SMARTE, **alors** l'interruption reste courte et un message clair s'affiche s'il tombe dessus.

### Cas limites

- Le serveur redémarre pendant une commande en ligne : la réservation expire à son échéance et aucun paiement n'est encaissé deux fois.
- Le disque se remplit : la sauvegarde échoue et le responsable technique est averti avant que l'application ne s'arrête.
- Le renouvellement du certificat échoue : le responsable technique est averti avant son expiration.
- Un testeur passe du Wi-Fi aux données mobiles : il garde l'accès sans démarche nouvelle.
- La clé de chiffrement des secrets ou celle des sauvegardes est perdue : les données chiffrées sont perdues ; chaque clé est donc gardée hors du serveur, en deux lieux.
- Deux instances de l'application sont lancées par erreur : la procédure l'interdit, car les tâches planifiées et les quotas sont en mémoire.
- Quelqu'un contourne le proxy pour joindre l'application directement : c'est impossible, et une adresse d'origine envoyée à la main ne change pas l'adresse enregistrée.
- Un avis de paiement factice est envoyé deux fois : un seul encaissement.
- Quelqu'un saisit une vraie donnée par erreur : la mention d'essai l'en dissuade, et la base d'essai est effacée en fin d'essai.

## Exigences

### Exigences fonctionnelles

- **FR-001** — SMARTE doit s'installer sur le serveur d'essai à partir d'une version précise de `main`, en suivant seulement le guide de mise en ligne, sans étape non écrite. Le serveur est loué chez OVHcloud, en France (choix du 5 décembre 2026).
- **FR-002** — Le serveur doit être joignable par une adresse dédiée en connexion sécurisée, avec un certificat valide renouvelé sans intervention.
- **FR-003** — L'accès doit être réservé aux testeurs nommés par un identifiant d'accès commun demandé avant SMARTE (choix du 5 décembre 2026). Le responsable technique le règle sur le serveur et le donne de vive voix aux testeurs ; chacun se connecte ensuite avec son propre compte. Seuls passent sans cet identifiant les avis de paiement des prestataires, déjà protégés par leur signature, et des éléments sans donnée : contrôle de santé pour la surveillance, icône et description de l'application installable. Les pages ne doivent pas être indexées par les moteurs de recherche.
- **FR-004** — Seuls les ports web et l'accès d'administration du serveur doivent être ouverts. L'application ne doit être joignable qu'à travers le proxy.
- **FR-005** — Le serveur d'essai ne doit contenir que des données fictives. Les prestataires factices de paiement et de messages y sont actifs, aucun prestataire réel n'y est branché, et chaque écran de l'application et de la vitrine porte une mention visible d'essai. Les prestataires factices ne peuvent s'activer que sur un serveur déclaré d'essai.
- **FR-006** — Chaque testeur doit avoir un compte nominatif, avec les droits de son rôle sur sa branche. Chacun saisit son mot de passe lui-même sur le serveur ; aucun mot de passe n'est transmis à quiconque.
- **FR-007** — Les tâches planifiées doivent tourner dans une seule instance de l'application, à l'heure de Douala, et reprendre seules après un redémarrage.
- **FR-008** — La base et les fichiers doivent être sauvegardés chaque nuit, chiffrés, copiés hors du serveur, et gardés 14 jours sur le serveur et 30 jours hors du serveur.
- **FR-009** — La restauration doit être décrite pas à pas, essayée dans une base isolée, et son résultat consigné avec les comptes de contrôle comparés.
- **FR-010** — Le responsable technique doit être averti le jour même d'une sauvegarde échouée, d'un certificat proche de l'expiration, d'un disque presque plein ou d'une application injoignable.
- **FR-011** — Tant que le prestataire factice est actif, une personne qui gère les entités doit pouvoir confirmer ou refuser le paiement factice d'une commande en ligne ou d'un acompte de précommande en attente. L'action passe par le même circuit d'avis signé que le futur prestataire réel et va au journal. Sans prestataire factice, l'outil n'existe pas.
- **FR-012** — L'assistant Care doit être relié à une vraie IA par une clé gardée sur le serveur seulement, et le coût de la recette doit être relevé.
- **FR-013** — La mise à jour et le retour arrière doivent être décrits pas à pas, avec une sauvegarde avant chaque mise à jour.
- **FR-014** — Tous les réglages de débit de la boutique décrits dans le guide (commandes, paiements, codes de connexion, connexions, assistant) doivent se régler sur le serveur sans changer le code.
- **FR-015** — Le guide de mise en ligne doit refléter le choix du 5 décembre 2026 : vitrine servie par SMARTE, ni Bagisto ni glomari-web ; il décrit aussi l'accès réservé, les sauvegardes chiffrées, l'outil d'essai des paiements et les alertes.
- **FR-016** — Les résultats de l'essai doivent être consignés dans la feuille de recette, et un bilan de fin d'essai doit lister ce qui reste avant de vraies données.

### Entités clés

- **Serveur d'essai** — Hébergeur, région, taille, adresse, version de SMARTE installée, date d'installation.
- **Compte de recette** — Testeur nommé, rôle, branche, double authentification activée ou non.
- **Sauvegarde** — Date, contenu (base ou fichiers), taille, lieu de copie, résultat de la dernière restauration.
- **Résultat de recette** — Parcours, testeur, date, verdict, anomalie et demande de fusion qui la corrige.
- **Paiement factice simulé** — Commande ou acompte concerné, verdict (confirmé ou refusé), auteur, date.

## Critères de réussite

- **SC-001** — Le responsable technique installe SMARTE en moins de 4 heures en suivant seulement le guide, sans étape ajoutée en cours de route.
- **SC-002** — Tous les comptes de recette se connectent depuis le réseau habituel de leur testeur. Aucun accès n'est obtenu depuis un appareil non autorisé pendant les essais d'accès.
- **SC-003** — Sept sauvegardes nocturnes consécutives réussissent et sont copiées hors du serveur. Une restauration complète prend moins d'une heure et retrouve 100 % des comptes de contrôle.
- **SC-004** — Pendant l'essai, toutes les commandes non payées expirent moins de 2 minutes après leur échéance. Aucun message ne part entre 21 h et 7 h, et les calculs de nuit sont à jour chaque matin.
- **SC-005** — Tous les parcours de recette prévus sont déroulés sur le serveur. Aucune anomalie bloquante ne reste ouverte à la fin de l'essai.
- **SC-006** — Sur 100 conversations courantes, au moins 80 % sont closes sans conseiller. Les 20 tentatives de détournement proposent toutes un conseiller sans promesse.
- **SC-007** — Une mise à jour interrompt le service moins de 5 minutes. Un retour arrière essayé prend moins d'une heure.
- **SC-008** — De 7 h à 21 h, heure de Douala, SMARTE est joignable au moins 99 % du temps pendant l'essai.
- **SC-009** — Depuis Douala, sur une connexion mobile 4G, la page de connexion s'affiche en moins de 3 secondes.

## Hypothèses

- L'essai dure 4 semaines, avec une dizaine de testeurs.
- Le serveur est un serveur Linux loué, de 2 processeurs virtuels et 4 Go de mémoire au moins, comme le prévoit le guide de mise en ligne.
- L'adresse est un sous-domaine d'un nom que SGC possède déjà, et SGC peut en régler la zone.
- La vitrine est incluse si la demande n° 22 est fusionnée avant l'installation ; sinon, elle arrive par une mise à jour (US6).
- Les données fictives viennent du jeu de la copie de démonstration utilisée pour la recette automatique.
- La copie hors serveur va chez un autre fournisseur, ou dans une autre région du même fournisseur.
- SGC ouvre le compte d'IA ; le responsable technique choisit le modèle. Le coût de 120 conversations reste faible et sera relevé.
- Les alertes arrivent par e-mail au responsable technique.
- La base d'essai est effacée à la fin de l'essai ; elle ne devient jamais la base de production.
- Les prestataires réels, la double authentification obligatoire pour tous, le test d'intrusion et les validations de l'expert-comptable et du juriste restent hors de cet essai. Pour la comptabilité, la paie et la DSF, SMARTE ne remplace pas un expert agréé.
