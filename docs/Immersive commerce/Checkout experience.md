# Parcours de commande GLOMARI

Pour les lectures V3, la commande passe par coordonnées, remise et paiement, puis récapitulatif. Le devis de SMARTE affiche le prix TTC des lignes et les frais. La confirmation compare les montants affichés avec le calcul courant et réserve la quantité disponible sous verrou. En cas de changement, la vitrine invite à revoir le devis ou le panier.

La référence de tentative, sa clé de reprise et le lien de suivi résident dans la session du navigateur. Le panier conserve les UUID et quantités, et les coordonnées restent dans le formulaire.

Si la connexion coupe pendant la confirmation, rouvrez **Mon espace**, puis **Reprendre ma commande**. Lorsque SMARTE a déjà réservé la commande, la reprise retrouve le lien de suivi et retire les quantités commandées du panier. Si la tentative n’a pas abouti, le client peut reprendre depuis le panier et ressaisir les coordonnées. La clé de reprise est enregistrée sous forme d’empreinte par SMARTE. Cette reprise couvre les tentatives enregistrées après la migration `0070_reprise_journey.sql`.
