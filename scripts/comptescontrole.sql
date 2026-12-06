-- Comptes de contrôle d'une sauvegarde : une ligne « table;nombre » par table métier que les tâches de nuit ne remplissent pas.
-- Lancé par le propriétaire de la base dans le conteneur (super utilisateur de l'image), qui voit toutes les organisations :
--   psql -At -F ';' -v ON_ERROR_STOP=1 < scripts/comptescontrole.sql
select 'commandes_web', count(*) from commandes_web
union all select 'documents_vente', count(*) from documents_vente
union all select 'ecritures', count(*) from ecritures
union all select 'inscriptions', count(*) from inscriptions
union all select 'lignes_vente', count(*) from lignes_vente
union all select 'mouvements_portefeuille', count(*) from mouvements_portefeuille
union all select 'mouvements_stock', count(*) from mouvements_stock
union all select 'paiements_en_ligne', count(*) from paiements_en_ligne
union all select 'photos_produits', count(*) from photos_produits
union all select 'produits', count(*) from produits
union all select 'reglements', count(*) from reglements
union all select 'sessions_formation', count(*) from sessions_formation
union all select 'tiers', count(*) from tiers
union all select 'utilisateurs', count(*) from utilisateurs
union all select 'ventes_comptoir', count(*) from ventes_comptoir
order by 1;
