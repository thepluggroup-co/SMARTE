# Tests des vitrines GLOMARI et GTA

Le 2 décembre 2026, l’aperçu isolé sur 3194 et son relais sur 3193 ont été vérifiés avec Chrome en format mobile, mouvement réduit. La redirection historique a ouvert le mixeur par UUID. Le parcours a rejoint le panier, calculé le devis puis confirmé la réservation. Le lancement Orange Money a affiché l’instruction du prestataire factice. Après rechargement, la commande est restée en attente de confirmation. Le cours publié « Premiers pas en e-commerce » est apparu dans la vitrine GTA.

Les huit parcours Chrome sur l’aperçu final incluent aussi la recherche V3 et son URL, le panier conservé hors des résultats, les favoris, le comparateur, la commande par étapes, la chronologie, la simulation de budget et un pack de recette publié qui rejoint GTA et revient au panier. Le test publie puis archive son contenu dans la base de recette.

Le prestataire factice laisse la commande en attente dans le parcours navigateur. La suite PostgreSQL confirme le paiement après un avis signé de recette et couvre la création du colis. La recette avec des prestataires et comptes de paiement réels reste ouverte. [Tests SMARTE](<../Catalogue intelligence/Test report.md>)

Le 3 décembre 2026, la recette Chrome a vérifié le partage Studio dans un nouveau contexte, l’aperçu et la publication d’un contenu, le refus d’accès pour un magasinier, le tableau AIDA-SF et ses modes, ainsi que la réouverture d’un lot et les scores filtrés par univers. [Parcours de pilotage](../../tests/parcours/pilotage.spec.ts) · [Parcours Studio](../../tests/parcours/experience.spec.ts)

La recette Explore et World exerce le filtre des neuf univers, une scène Cuisine, les points d’intérêt, l’accès à la famille et la composition Studio. Chrome contrôle la mise au point clavier, le chargement vidéo sur demande et le repli en cas d’échec réseau. Les contenus de test sont archivés après exécution. Les tests API contrôlent aussi les dates, les autorisations de publication, le rejet d’une piste vidéo non conforme et le retrait des points associés à un SKU retiré. [Recette navigateur](../../tests/parcours/experience.spec.ts) · [Contrats API testés](../../tests/experiencepublique.test.ts)

La suite Explore et World a réussi sur un aperçu neuf et isolé avec 17 parcours Chrome et 22 tests ciblés. L’accès à Rewards exige une session client. Un compte GTA de recette est refusé.

La recette Rewards a ensuite réussi avec 23 tests ciblés, dont un parcours Chrome authentifié, et sept parcours Chrome d’expérience et d’administration supplémentaires. Le test connecté utilise le code reçu par le prestataire SMS factice. Il vérifie un code incorrect, un solde de 200 points issu de mouvements de caisse, la référence de la vente, un avantage publié, sa disparition lorsque le programme est suspendu et la déconnexion. [Rejouer le parcours](../../specs/010-glomari-catalogue-experience/quickstart.md#vérifier-rewards-dans-chrome)

La suite de découverte a réussi les 20 parcours Chrome. La recherche et le comparateur utilisent l’API de recette. Le test de recommandation injecte un exemple sur une fiche de recette pour vérifier le changement de variante et l’ouverture du bon SKU. Les tests PostgreSQL publient séparément la relation structurée et contrôlent son éligibilité. [Parcours catalogue](../../tests/parcours/catalogue.spec.ts) · [Tests PostgreSQL](../../tests/cataloguedecouverte.test.ts)

La recette de stabilisation Dispatch a validé 58 tests ciblés. Le provisionnement initial verrouille la branche GLOMARI de l’organisation demandée, y compris sous un compte d’administration. Les vérifications de tickets, du journal d’audit et de l’expiration des sessions ciblent leur organisation. Les tests de rapprochement et de génération comptable de la paie utilisent le jour de Douala. [Provisionnement](../../tests/magasins.test.ts) · [Support](../../tests/carerelais.test.ts) · [Contrôle financier](../../tests/controle.test.ts) · [Paie](../../tests/relecture.test.ts) · [Audit et sessions](../../tests/socle.test.ts)

La suite Vitest complète exécutée en parallèle a terminé avec 592 tests réussis et 2 ignorés. La vérification TypeScript a réussi.

## Couverture des 25 scénarios du prompt

| Scénarios | Preuves disponibles | Reste à vérifier |
| --- | --- | --- |
| 1 à 4 · Accueil, univers, recherche et filtrage | Ouverture et recherche V3 dans Chrome. Les tests API vérifient les six requêtes, le prix et la pagination. | Navigation et filtres de bout en bout avec le corpus approuvé. |
| 5 à 9 · Aperçu, fiche, variantes, comparaison et favoris | Fiche UUID, détails V3, variante au comparateur et favoris persistants dans Chrome. Les tests API couvrent les variantes et le retrait. | Sélection de variantes d’un même parent dans le navigateur et comparaison multi-produit avec attributs d’une même famille. |
| 10 et 11 · Pack et budget | Total et dépassement de la simulation. Sauvegarde, reprise et achat groupé avec un pack publié de recette. | Cas réels selon les composants, unités, alternatives et prix approuvés. |
| 12 à 17 · Panier, modification, commande, paiement, confirmation et suivi | Panier requis après changement de recherche, devis par étapes, retour de paiement factice et reprise. Réservation, confirmation par avis signé et reprise testées en API. | Modifications de variantes, annulation et incidents des prestataires réels dans le navigateur. |
| 18 et 19 · Livraison et garanties | Démonstration de livraison en six étapes au clavier et suivi de colis en API. | Remise réelle, garantie fournisseur, accès Care avec un dossier qualifié. |
| 20 à 22 · Parcours GTA, mouvement et mobile | Pack relié à un cours dans les deux sens. Huit parcours Chrome mobile avec mouvement réduit. | Recette sur les appareils et navigateurs cibles. |
| 23 à 25 · Réseau lent, erreurs et interruption | Contrôle de laboratoire sur réseau ralenti, recherche vide, reprise de commande et de pack. | Charge réseau sur l’ensemble du checkout, erreurs de prestataire et interruptions à chaque étape. |
