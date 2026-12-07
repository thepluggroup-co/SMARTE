# Intégration du catalogue à SMARTE

La qualification s’opère dans Stocks, onglet Qualification catalogue. Importer et revoir un dossier avant de l’associer au code et à l’UUID du SKU SMARTE. Le prix effectif, les promotions, le stock par lieu et la commande sont lus dans les modules existants.

L’action d’adoption enregistre la cohorte des articles déjà éligibles. La lecture V3 est alors annoncée à la vitrine via le contexte de l’organisation. L’action doit être exécutée en recette avec comparaison des deux lectures et contrôle des commandes historiques avant une bascule commerciale.

Pour comparer les interfaces dans la même organisation, utiliser `?v3=1` pour les lectures paginées et `?catalogue=historique` pour l’adaptateur antérieur. Les deux modes appliquent les mêmes règles d’éligibilité. Les droits de publication ne dépendent pas du paramètre d’affichage.

Les commandes et souscriptions existantes restent consultables par leurs parcours de suivi. Le retrait d’un SKU bloque les nouveaux actes soumis à l’éligibilité et publie un événement d’invalidation.
