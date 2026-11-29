# Cahier de recette SMARTE — GTA et GLOMARI

Ce cahier couvre les destinations du menu, les parcours publics et les principaux enchaînements entre rôles et systèmes. Utiliser les cas ci-dessous avec les variantes applicables et l’inventaire des sous-écrans. Les résultats sont à renseigner pendant la recette.

## Préparer la session

| Environnement | Usage |
| --- | --- |
| [SMARTE Démo · 3100](http://127.0.0.1:3100/?organisation=demo) | GTA, GLOMARI interne, caisse, droits, comptabilité et administration. |
| [Boutique GLOMARI · 3102](http://127.0.0.1:3102) | Catalogue, panier, commande invité et suivi de la boutique locale Bagisto. |
| [SMARTE relié à la boutique · 3101](http://127.0.0.1:3101/?organisation=demo) | Traitement des commandes Bagisto. Utiliser les références créées sur cette instance. |

- Dans les ERP de démonstration, utiliser l’organisation `demo`, le compte `direction@demo.test` et son mot de passe fictif `Smarte-Demo-3100`. Le [guide local](<Essai local SMARTE.md>) donne les comptes Formateur, Magasinier et Service client. Préparer les autres comptes par attribution de rôle dans la démo. Ouvrir une fenêtre distincte par rôle.
- Préparer deux magasins, un article avec stock et un article presque épuisé, un portefeuille de recette, une caisse ouverte, une session GTA active avec des inscrits, deux apprenants et un programme en ligne. Préfixer les nouvelles données par `RECETTE` pour les retrouver.
- Pour chaque cas, vérifier la disponibilité du module et de ses données. Marquer **Bloqué** si un rôle, un paramétrage ou un prestataire d’essai manque. Les paiements Mobile Money et messages sur simulateur valident le flux de test. Les essais avec un prestataire réel requièrent un environnement dédié.
- Exécuter d’abord **A01–A04**, **T01–T04**, **G01–G06** et **P01–P04**. Ces cas couvrent l’accès, la formation, les commandes, la caisse et les documents. Les rôles ci-dessous décrivent la personne qui réalise l’action. Confirmer les droits exacts et l’entité attribuée dans **Accès**.

## Accès, navigation et documents

| ID | Profil et étapes | Résultat attendu |
| --- | --- | --- |
| A01 | Visiteur. Se connecter avec un compte valide, puis essayer un identifiant erroné et un mot de passe erroné. Se déconnecter et rouvrir l’écran précédent. | Accueil après connexion, message d’erreur compréhensible et retour à la connexion après déconnexion. |
| A02 | Direction. Changer d’espace, ouvrir un module dans chacun, revenir puis recharger. Chercher un élément de chaque espace. | Logo, palette, menu et résultats suivent l’espace actif. Le contexte de chaque espace est retrouvé. |
| A03 | Formateur et Magasinier. Chercher un écran et une fiche réservés à l’autre rôle. Essayer une adresse de détail issue d’un compte autorisé si l’écran en expose une. | Les destinations et données réservées restent inaccessibles. Aucune action n’est enregistrée. |
| A04 | Administrateur et compte limité. Attribuer un droit à une branche, vérifier l’accès, révoquer puis retenter la lecture et l’action avec la session ouverte. | Le serveur applique le retrait. Les menus et résultats se mettent à jour après actualisation. |
| A05 | Tout utilisateur. À 360 et 1 280 px, ouvrir et fermer le menu, utiliser Tab, Maj+Tab et Échap dans une fiche latérale, puis activer la réduction des animations. | Focus visible et restauré, masque de dialogue fermé avec Échap, page sans débordement hors tableaux défilants, transitions mobiles et clavier utilisables. Le mouvement est réduit selon le réglage. |
| A06 | Tout utilisateur. Filtrer et trier une liste, ouvrir une fiche, revenir. Refaire si la ligne sort du filtre après une action. | Recherche, filtres, tri et position restaurés. Le focus revient à la ligne ou à un repère de repli. |
| A07 | Tout utilisateur. Modifier un formulaire, déclencher une validation erronée, puis tenter de quitter. Corriger et soumettre. | Erreur lisible, saisie conservée, choix de quitter ou de continuer et confirmation après succès. |
| A08 | Utilisateur authentifié. Dans **Mon compte**, régler le profil, modifier le mot de passe, activer la double authentification et tester le code puis un code invalide. | Profil visible, nouveau mot de passe requis, code valide accepté et code erroné refusé. |
| A09 | Direction. Ouvrir le **Tableau de bord**, changer sa période, essayer la période personnalisée et consulter les notifications. | Indicateurs cohérents avec la période et le rôle, navigation vers la fiche liée lorsque disponible. |
| A10 | Contrôle visuel. Tester un écran simple, un formulaire long, une liste dense, une fiche et un état vide dans chaque espace. | Identité reconnaissable, textes lisibles, hiérarchie claire et action principale repérable. |

## GTA et scolarité

| ID | Profil et étapes | Résultat attendu |
| --- | --- | --- |
| T01 | Gestion des formations. Dans **Formations**, créer un programme et son plan de paiement, puis planifier une session, affecter le formateur et modifier le lieu. | La session apparaît dans la bonne entité, avec le formateur et les paramètres enregistrés. Une plage invalide est refusée. |
| T02 | Gestion des formations. Rechercher un apprenant, l’inscrire ou le placer en attente, saisir un acompte et imprimer le reçu. Essayer une inscription répétée. | Fiche rattachée une fois, statut correct, échéancier et solde actualisés, reçu identifiable. |
| T03 | Formateur. Depuis **Présences à saisir**, ouvrir une session, faire l’appel, revenir, rouvrir et corriger une présence. | L’appel est persistant pour la date choisie, le retour conserve le contexte et les actions d’encaissement sont réservées aux rôles habilités. |
| T04 | Formateur puis gestionnaire. Saisir une évaluation, examiner l’éligibilité et délivrer un certificat pour un dossier conforme. Ouvrir le lien de vérification. | Résultat enregistré. Certificat vérifiable et délivrance refusée lorsque les conditions ne sont pas réunies, hors exception autorisée. |
| T05 | Gestion des formations. Tester code promotionnel, liste d’attente, coûts de session et demande de formation d’entreprise. | Remise appliquée selon les conditions, double utilisation refusée, coût et marge visibles, demande retrouvable. |
| T06 | Responsable pédagogique. Dans **Cours en ligne**, créer et publier un cours, ajouter une leçon, un quiz et un devoir, puis donner un accès. | Contenu publié accessible à l’apprenant autorisé. Le brouillon reste réservé à l’équipe et le lien correspond au bon cours. |
| T07 | Apprenant puis formateur. Terminer une leçon, essayer un score insuffisant, envoyer devoir et question, corriger, répondre et terminer le parcours. | Score, progression, réponse et correction persistent. Le cours suivant s’ouvre selon les règles et le certificat est vérifiable si délivré. |
| T08 | Gestionnaire de cours. Suspendre l’accès puis rouvrir le lien apprenant. Depuis la **boutique de cours**, demander des informations. | L’apprenant suspendu voit un message sans contenu protégé. La demande de cours arrive comme opportunité si le formulaire est activé. |
| T09 | Scolarité et enseignant. Dans **Université**, préparer filière et unités, traiter une candidature, inscrire, planifier un cours, faire l’appel et saisir des notes. | Candidature et dossier sont liés, conflit d’emploi du temps refusé, notes limitées au périmètre du rôle. |
| T10 | Scolarité et finance. Enregistrer frais, bourse et paiement, vérifier le droit à l’examen, délibérer et délivrer un diplôme selon les conditions. | Solde et éligibilité cohérents. Après délibération les notes sont figées selon les règles. Le document délivré est vérifiable. |
| T11 | Responsable **Mentorat**. Créer l’accompagnement, affecter les personnes et enregistrer le suivi. | Le dossier affiche les bons participants, les événements et l’état après réouverture. |
| T12 | Coach puis autre compte. Dans **Coaching**, réserver par lien, essayer une réservation en double, annuler dans le délai, puis vérifier l’accès aux notes. | Créneau et forfait cohérents, doublon refusé, notes accessibles au coach habilité. |
| T13 | Responsable **Foundation**. Créer ou ouvrir une initiative, enregistrer un suivi et consulter ses indicateurs. | Données et indicateurs restent associés à l’initiative et au périmètre GTA. |

## GLOMARI, du catalogue à la vente

| ID | Profil et étapes | Résultat attendu |
| --- | --- | --- |
| G01 | Client invité. Dans la boutique, ouvrir un produit disponible, l’ajouter au panier, renseigner des coordonnées fictives et choisir retrait et paiement au retrait. | Confirmation avec lien de suivi, article et total TTC cohérents avec le devis. |
| G02 | Commercial puis encaisseur. Dans **Commandes en ligne**, filtrer par magasin et statut, ouvrir la commande, l’encaisser et la remettre. Rejouer les vérifications de remise. | Réservation puis sortie physique unique, une facture et un règlement. Le lien de suivi passe à l’état facturé. |
| G03 | Client et exploitant. Sur le scénario d’intégration, changer le prix avant confirmation ou faire commander la dernière unité avec deux paniers. Puis essayer une reprise de transmission. | Prix obsolète refusé avec le nouveau total, dernière unité réservée une fois et reprise sans commande dupliquée. |
| G04 | Commercial. Sur une commande éligible, confirmer le traitement, puis tester l’annulation d’une autre commande et une réservation expirée. | Colis ou étape attendue selon le mode choisi, stock libéré pour l’annulation et l’expiration, liste cohérente. |
| G05 | Caissier. Dans **Caisse**, ouvrir la session, scanner ou rechercher un article, régler, imprimer le ticket et clôturer. Tester une saisie invalide et un écart de clôture. | Prix, monnaie et totaux cohérents, paiement et ticket traçables, écart signalé. |
| G06 | Caissier. Caisse ouverte en ligne, couper le réseau, enregistrer une vente prise en charge, imprimer le ticket provisoire, rétablir le réseau et recharger. | Vente conservée localement puis synchronisée une seule fois. Ticket définitif associé, stock correct. |
| G07 | Trésorier. Avec le simulateur, lancer Orange Money et MTN MoMo, recevoir un avis valide, puis le rejouer. Tester un avis refusé et un remboursement. | Le paiement attendu est rapproché une fois, les avis refusés ne produisent aucun règlement et le remboursement reste traçable. |
| G08 | Acheteur et Commercial. Dans **Précommandes**, ouvrir une campagne, inscrire un client, valider l’acompte, atteindre le seuil, préparer et approuver l’achat, réceptionner, encaisser le solde et remettre. | Une seule commande d’achat au seuil, réception répartie selon les règles, facture et solde au franc près. |
| G09 | Acheteur et Trésorier. Tester seuil non atteint, annulation, réception partielle, dépassement de capacité et remboursement d’acompte. | Les états, quantités, droits d’approbation et opérations de remboursement concordent. |
| G10 | Exploitant **Mall**. Gérer un vendeur et son offre, traiter une vente, vérifier la commission et le règlement après livraison. | Vente et commission attribuées au bon vendeur, règlement visible selon l’état et les conditions. |
| G11 | Grossiste et commercial. Ouvrir le **Portail grossiste** via un lien valide, consulter l’offre et demander un devis. Tester **Vendeurs et gros**, un palier et une limite de crédit. | Conditions du client appliquées, document au bon prix, dépassement maîtrisé par rôle et lien invalide traité. |
| G12 | Marketing. Dans **Fiches de vente**, créer un brouillon, publier, modifier puis retirer. Lire l’article en boutique ou via le catalogue intégré. | Seule la version publiée est visible au public. Historique et retrait cohérents. |

## Achats, stock et livraison

| ID | Profil et étapes | Résultat attendu |
| --- | --- | --- |
| L01 | Acheteur puis approbateur. Dans **Achats**, saisir un bon, le faire approuver, réceptionner partiellement puis solder. Refaire avec séparation des tâches. | Statuts, quantités et stock par lieu cohérents. Approbation réservée au bon rôle. |
| L02 | Magasinier. Dans **Stocks**, créer ou retrouver article et catégorie, enregistrer entrée, transfert et sortie, filtrer par lieu et tester une sortie excédentaire. | Mouvements équilibrés par lieu, quantité exacte et sortie non autorisée refusée. |
| L03 | Responsable **Entrepôt et importation**. Vérifier colis, unités, avarie, péremption, couverture et alertes. Importer un fichier fictif puis le rejouer. | Quantités vendables et alertes exactes, avaries exclues et import sans doublon selon les règles. |
| L04 | Acheteur et comptable. Créer un achat en devise avec taux connu, saisir avances et coûts d’importation, puis réceptionner et traiter la facture. Essayer une devise sans taux. | Contre-valeur et coût d’entrée cohérents, avances imputées et absence de taux signalée. |
| L05 | Acheteur. Dans **Dépôt-vente**, réceptionner des biens confiés, vendre une partie, établir le relevé, rendre les invendus et clôturer. | Pièces, commission, relevé et retour cohérents. Les invendus ne restent pas disponibles. |
| L06 | Responsable **Magasins**. Créer un lieu autorisé, le sélectionner puis vérifier l’accès avec un profil limité à un autre lieu. | Le lieu apparaît pour les bons profils seulement, avec ses propres stocks. |
| L07 | Magasinier. Dans **Rayons et étiquettes**, affecter des articles, générer les étiquettes, imprimer puis scanner un code de test. | Référence, rayon et code corrects, étiquette lisible à l’impression. |
| L08 | Logistique et livreur. Dans **Livraisons**, préparer un colis, changer l’étape, confirmer la remise, puis relire le suivi public. Essayer un code erroné si demandé. | Étapes et suivi concordent, remise non autorisée refusée et aucun doublon. |
| L09 | Responsable **Points relais**. Créer un point, l’associer à une commande éligible et vérifier remise et commission. | La commande suit le relais choisi et la commission respecte les paramètres. |

## Relations, acquisition et service client

| ID | Profil et étapes | Résultat attendu |
| --- | --- | --- |
| R01 | Commercial. Dans **Clients**, créer une fiche, chercher un doublon, fusionner si autorisé et vérifier l’historique ou l’opposition aux sollicitations. | Fiche de référence et historique cohérents, visibilité limitée à la branche. |
| R02 | Conseiller. Dans **Service client**, créer un ticket, affecter, ajouter un message, résoudre, filtrer et revenir depuis la fiche. | Historique, attribution, statut et filtres persistent. |
| R03 | Équipe **GLOMARI Care**. Ouvrir un dossier de retour, contrôler le motif, faire valider puis traiter l’échange, l’avoir ou le remboursement selon le cas. | Retour, stock et règlement concordent et sont visibles aux bons rôles. |
| R04 | Visiteur puis conseiller. Tester **Assistant Care** avec une question couverte, une demande de remboursement et une demande de conseiller. | Réponse fondée sur les contenus approuvés, relais visible dans le ticket lorsque requis et absence de promesse non autorisée. |
| R05 | Responsable **Messages aux clients**. En démonstration, déclencher un avis ou message de colis, rejouer l’événement, tester un numéro manquant et contrôler le journal. | Message planifié ou envoyé fictivement une fois, échec compréhensible et traitement possible par un rôle habilité. |
| R06 | Client GLOMARI. Dans le parcours de comptes pris en charge par l’intégration testée, demander un code, se connecter, gérer les adresses, voir commandes ou fidélité, puis révoquer les sessions. | Code expiré ou invalide refusé, commandes au bon compte et session révoquée inactive. Pour Bagisto, vérifier séparément le compte natif et ses commandes. |
| R07 | Client puis modérateur. Utiliser un lien d’**avis** valide, rejouer, tester un lien erroné et traiter un avis à modérer. | Un seul avis par invitation ou achat applicable, modération et relais Care selon les règles. |
| R08 | Commercial. Dans **Prospection**, capter un contact, qualifier l’opportunité, planifier une relance et poursuivre la conversion. | Étape, responsable, prochaine action et historique sont retrouvables. |
| R09 | Marketing. Dans **Marketing**, créer une campagne, attribuer une origine à une conversion et comparer les résultats. Dans **Promotions**, tester une offre valable puis expirée. | Attribution visible, conditions et dates respectées, prix attendu au point de vente ou de commande. |
| R10 | Organisateur et visiteur. Dans **Événements**, publier, utiliser le lien public d’inscription et vérifier la liste. Tester liste pleine ou inscription répétée. | Inscription liée au bon événement et message cohérent si la demande est refusée. |
| R11 | Responsable **Affiliés**. Ouvrir une fiche, suivre une conversion associée et vérifier la commission ou l’indicateur. | Attribution à la bonne référence, sans double comptage, et visibilité limitée au rôle. |

## Finance, équipe et direction

| ID | Profil et étapes | Résultat attendu |
| --- | --- | --- |
| F01 | Commercial et finance. Dans **Facturation**, créer un devis, l’accepter, facturer, encaisser en deux fois, puis traiter un avoir. | Numérotation, taxe, devise, reste dû et pièces liées exacts. Devis converti une seule fois. |
| F02 | Chargé de **Recouvrement**. Filtrer les créances, ouvrir un dossier, saisir relance, plan ou blocage, puis rapprocher le paiement. | Relance, solde et état cohérents avec les échéances et les encaissements. |
| F03 | Comptable puis valideur. Dans **Comptabilité**, saisir et valider une écriture équilibrée, rejeter une écriture déséquilibrée, contre-passer puis consulter les états et exports applicables. | Séparation des droits, piste d’audit et totaux équilibrés. Une période verrouillée applique ses restrictions. |
| F04 | Trésorier. Dans **Trésorerie**, saisir entrée, sortie ou transfert, rapprocher un règlement, essayer un mouvement dépassant le solde et annuler si autorisé. | Soldes des portefeuilles et journal cohérents, contrôles de montant et de rôle appliqués. |
| P01 | Gestionnaire GTA. Imprimer un reçu et un certificat ou diplôme. Vérifier logo, identité, montant, date, signature et QR lorsqu’ils existent. | Document complet et lisible en A4. Référence et mentions correspondent au dossier. |
| P02 | Finance GLOMARI. Imprimer un devis puis une facture de plusieurs pages, et un avoir si applicable. | En-têtes, lignes, pagination et totaux restent lisibles. La navigation est exclue de l’impression. |
| P03 | Caissier. Prévisualiser les tickets 58 et 80 mm, provisoires et définitifs. | Articles, total, paiement, référence et état restent lisibles dans chaque format. |
| P04 | Exploitant. Sur une base jetable, restaurer une sauvegarde puis se connecter avec un compte de recette et retrouver session, commande et documents de test. | Connexion et données restaurées. Contrôler séparément les fichiers médias et les secrets nécessaires à leur usage. |
| E01 | Collaborateur. Dans **Mon espace**, consulter ses informations et demandes. Dans **Agenda** et **Tâches**, créer ou recevoir une affectation, la terminer et vérifier les vues personnelles. | Les éléments sont attribués au bon compte, avec état et dates persistants. |
| E02 | Collaborateur puis gestionnaire **RH**. Soumettre une demande, vérifier le circuit d’approbation et traiter un scénario de paie fictif si configuré. | Demande et décision visibles aux bons rôles, données RH inaccessibles aux profils sans droit. |
| E03 | Responsable et collaborateur. Dans **Performance**, créer un objectif, saisir un suivi, soumettre puis approuver ou commenter. | État et visibilité concordent avec le rôle et le périmètre hiérarchique. |
| E04 | Gestionnaire **Documents**. Importer ou générer une pièce, la retrouver, télécharger, imprimer et tester un compte sans droit. | Fichier et rattachement corrects, accès contrôlé. |
| E05 | Administrateur. Dans **Accès**, créer un utilisateur d’essai, attribuer un rôle par entité, modifier ou expirer l’accès et vérifier le journal. | Les changements sont effectifs et attribués au bon administrateur. |
| E06 | Direction. Ouvrir **Tour de contrôle**, **Pilotage** et **Indicateurs**. Vérifier alertes, actions et calculs sur un jeu de données connu. | Aucune donnée hors rôle, indicateurs cohérents et actions rattachées à la bonne source. |
| E07 | Responsable **Rapports stock et ventes**. Filtrer période et lieu, comparer à deux opérations connues et exporter si disponible. | Totaux et périmètre correspondent au détail, sans double comptage. |

## Liens autonomes et accès publics

Ouvrir les liens générés dans un navigateur sans session ERP. Pour chaque lien qui utilise un code, tester un code valide, absent, erroné et expiré ou révoqué lorsque la fonctionnalité le permet. Contrôler la branche, le rendu mobile et l’absence de données confidentielles.

| Pages | Cas associés et vérification supplémentaire |
| --- | --- |
| `index.html`, `console.html` | A01 et E05. Vérifier l’accès à la console de plateforme selon sa configuration et le refus sans accès plateforme. |
| `cours.html`, `boutique.html`, `verifier.html` | T04, T06–T08 et P01. Vérifier progression, demande de cours et authenticité des titres. |
| `postuler.html`, `reserver.html` | T09 et T12. Vérifier le dépôt de candidature et la disponibilité du créneau. |
| `evaluer.html`, `avis.html` | T04 et R07. Tester invitation d’évaluation et avis produit ou formation selon le lien d’origine. |
| `capture.html`, `evenement.html` | R08 et R10. Tester capture d’un prospect et inscription à un événement. |
| `portail.html`, `suivi.html` | G02, G11 et L08. Tester retrait, suivi colis et accès client ou grossiste de la bonne branche. |

## Consigner un résultat et vérifier la couverture

| Cas et variante | Rôle et entité | Appareil | Référence fictive | Résultat | Preuve ou écart |
| --- | --- | --- | --- | --- | --- |
| | | | | À faire / Réussi / Échec / Bloqué / Sans objet | |

Pour chaque action de détail applicable, refaire le contrôle avec un compte autorisé puis un compte sans le droit, et noter la différence observée. Répéter les variantes pertinentes avec état vide, erreur de saisie, annulation, rejeu ou perte de réseau. Pour chaque écart, noter les étapes, le résultat attendu et le résultat observé. Utiliser un identifiant fictif dans les captures.

Pour l’ergonomie, faire réaliser **T03** et le parcours de consultation de **G02** à au moins cinq utilisateurs représentatifs chacun. Relever la réussite sans aide au premier essai et calculer le taux séparément par parcours. À cinq participants, quatre réussites atteignent le seuil de 80 %. [Protocole utilisateur](../specs/008-refonte-interface-smarte/quickstart.md)

Pour les sous-écrans, dialogues et formulaires qui déclinent ces scénarios, cocher chaque entrée dans l’inventaire. Pour la boutique et les reprises de transmission, suivre le guide spécifique. [Inventaire des écrans](../specs/008-refonte-interface-smarte/inventaire.md) · [Intégration GLOMARI–SMARTE](<GLOMARI et SMARTE en local.md>)
