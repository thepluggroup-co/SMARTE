# Mouvement de la vitrine GLOMARI

Essential est le mode de départ. Le sélecteur du catalogue mémorise Enhanced ou Immersive dans le navigateur. Les parcours commerciaux, champs et totaux restent communs. Les transitions de carte d’environ 180 ms sont suspendues par le réglage de mouvement réduit et la préférence du système.

Les événements de commande et la progression de budget se lisent aussi comme texte. Les médias se chargent sur demande. Un visiteur peut revenir aux contrôles standards du navigateur.

## Présentation produit et parcours Dispatch

Le moteur de `public/marketplaces/dispatch/` reprend l’éclairage, l’ombre au sol, la perspective du colis et le mouvement du véhicule de `Reference/dispatch-animation.html`. La vitrine GLOMARI charge le module à l’ouverture d’une fiche, du formulaire de commande ou du suivi. Les fiches, les prix et les actions principales sont rendus avant l’arrivée du module. Les tracés reprennent la palette GLOMARI et suivent le thème de la vitrine.

| Composants | Intégration |
| --- | --- |
| `ProductShowcase`, `ProductFloatingAnimation`, `ProductVariantTransition` | Fiches ERP et variantes du catalogue V3. Une photo à la fois. L’éclairage et l’ombre s’ajustent aux dimensions publiées ou au format de la famille. La variante met à jour le prix, les attributs, les dimensions, le type de colis prévu, la disponibilité et le SKU ajouté au panier. Le sélecteur conserve le focus. |
| `CheckoutAnimation` | Progression native du formulaire par étapes et affichage du devis dans le parcours historique. Les champs, le devis TTC, la confirmation explicite et la référence idempotente restent pilotés par le formulaire et SMARTE. |
| `OrderConfirmation`, `PackagingAnimation`, `DeliveryVehicleAnimation`, `OrderTrackingAnimation` | La vitrine lit l’état courant sur le suivi SMARTE avec le jeton de la commande. La chronologie garde les étapes et heures enregistrées dans l’ERP. |

| État lu dans SMARTE | Scène affichée |
| --- | --- |
| Réservation, paiement reçu ou commande facturée | Reçu visuel. L’état du paiement et le montant à régler sont affichés dans le texte de suivi. |
| Colis `prepare` | Colis ouvert en préparation. Le type de colis ERP affiché sur la fiche indique le conditionnement prévu. |
| Expédition, transit, arrivée ou remise en cours | Véhicule illustratif pour le transport. Le véhicule est à l’arrêt à l’arrivée. |
| Remise confirmée | Reçu avec marque de remise. |
| Paiement en attente ou échoué, annulation, expiration, retour, remise reportée ou réponse API indisponible | État et instructions textuels. |

Les animations sont ponctuelles et démarrent quand la scène entre dans la zone visible. Enhanced et Immersive activent la flottaison, les volets du colis et l’arrivée du véhicule. Essential utilise des transitions courtes. La préférence système, le bouton Mouvement de la vitrine et le contrôle Passer les animations du dialogue permettent le rendu statique. Le moteur choisit d’emblée le rendu statique quand le navigateur signale une connexion de type 3G ou plus lente, l’économie de données ou une mémoire de 2 Go ou moins. La fermeture du dialogue ou le changement de variante annulent les lectures et les montages devenus obsolètes.

### Publier un modèle 3D

Le détail V3 expose les photos autorisées, leurs URL versionnées et, lorsque les droits sont en cours, une URL 3D par SKU. Déposez le modèle sous `$ERP_DOSSIER_MEDIAS/modeles-catalogue/<organisation-uuid>/<fichier>.glb`. Préparez un GLB autonome de 8 Mio maximum, avec ses textures intégrées et sans compression qui exige un décodeur externe. Dans la variante du dossier catalogue, renseignez `"modele3d": { "fichier": "nom-version.glb", "preuve": "reference-droits" }` et ajoutez une preuve de type `media` portant cette référence. Publiez la révision via le circuit existant. Le retrait de la fiche ou l’expiration des droits ferme aussi l’URL du modèle.

Le bouton Voir en 3D charge la visionneuse hébergée avec SMARTE et le fichier choisi. Les photos restent disponibles si le fichier ou WebGL est indisponible. Le module 3D et son modèle ne sont téléchargés qu’à la demande. [Model Viewer](https://modelviewer.dev/)

### Recette

Les tests `tests/dispatch.test.ts` couvrent le choix de scène et les droits de diffusion du modèle. `tests/parcours/dispatch.spec.ts` exerce la sélection de variantes au clavier, la galerie, la livraison confirmée dans l’ERP, le mode statique et le téléchargement 3D à la demande. Les suites existantes valident le devis, le paiement mobile, l’idempotence, l’annulation et le stock. La recette a validé les 43 tests Vitest ciblés et les 17 parcours Chrome, avec le prestataire de paiement de recette et des médias de test. La vitrine utilise le catalogue et le suivi natifs SMARTE. Le relais Bagisto conserve son parcours existant.

Pour une recette navigateur indépendante, réglez `SMARTE_RECETTE_DOSSIER` sur un répertoire d’aperçu distinct, `SMARTE_RECETTE_PG_PORT` sur un port PostgreSQL libre et lancez `npm run test:parcours -- dispatch.spec.ts`. Les modules JavaScript du moteur représentent environ 11 Kio bruts. La visionneuse représente environ 1 Mio brut et son chargement est déclenché par le bouton 3D.
