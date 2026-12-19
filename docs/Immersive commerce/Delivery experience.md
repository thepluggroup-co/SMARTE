# Journey et suivi de remise

Le suivi du client utilise un jeton et affiche la commande enregistrée, les paiements échoués ou confirmés et les étapes réellement consignées pour le colis. Il reprend les dates de SMARTE en heure de Douala et l’état courant. Les textes de livraison restent génériques afin de protéger les données du destinataire.

Les exceptions suivent les mêmes faits : réservation expirée, commande annulée, remise reportée, retour du colis, remboursement à traiter, puis « Remboursement effectué » à la date où le trésorier enregistre la sortie d’argent.

Journey affiche la durée de garantie commerciale enregistrée par ligne à la création de la commande, selon les données ERP renseignées. Les commandes antérieures à la migration conservent leur chronologie et peuvent accéder à Care.

Pour une notice fabricant autorisée, déposez le PDF sous `$ERP_DOSSIER_MEDIAS/notices-catalogue/<organisation-uuid>/<fichier>.pdf`. Renseignez `"notice": { "fichier": "nom-version.pdf", "preuve": "reference-diffusion" }` dans la variante publiée et ajoutez une preuve de type `notice` portant cette référence. Chaque téléchargement vérifie le jeton de suivi, le SKU commandé, la publication et la validité de cette preuve. Le PDF doit être un fichier de 8 Mio maximum.

Le client peut écrire à **GLOMARI Care** depuis Journey. Le contexte de commande est transmis à Care avec le jeton de suivi. La demande de conseiller crée un ticket lorsque le client confirme le rappel et renseigne ses coordonnées.

L’aperçu propose six états simulés avec clavier et curseur. Les notifications, la localisation et les prestataires réels demandent une recette et les habilitations correspondantes.
