# Audit des vitrines GLOMARI et GTA

La vitrine active est servie par SMARTE sur `/marketplaces/glomari.html` et `/marketplaces/gta.html`. Le dépôt voisin redirige les anciennes adresses vers la vitrine configurée. L’aperçu local fournit un relais historique sur le port 3103 et la vitrine sur le port 3104.

- GLOMARI résout l’organisation, charge le catalogue entier puis cherche dans le navigateur. Les liens produits utilisent les UUID. Les prix, photos et états de disponibilité viennent de SMARTE.
- Le panier utilise les SKU. Le devis précède la confirmation et le suivi protégé peut être partagé par lien. La confirmation de paiement ne se déduit pas du retour de la page opérateur.
- GTA utilise la route publique des cours de sa branche puis transmet une demande d’inscription. Le passage de la vitrine GLOMARI vers GTA ne confère aucun droit de stock.
- L’interface propose un lien d’évitement, des dialogues et un mode de mouvement réduit. La conformité doit être éprouvée sur les parcours natifs, avec clavier, tactile et lecteur d’écran.
- Les exemples de données et le paiement factice sont réservés à la démonstration. Les données de recette et les terminaux de paiement réels demandent des vérifications propres.

Les parcours, profils de test et liens historiques à vérifier figurent dans le [guide de recette](../../specs/010-glomari-catalogue-experience/quickstart.md).
