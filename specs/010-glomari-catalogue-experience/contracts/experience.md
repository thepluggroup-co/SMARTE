# Contrat des parcours V3 et des intégrations existantes

## Adresses et identité

- La vitrine SMARTE sert `/marketplaces/glomari.html` et `/marketplaces/gta.html`. La résolution `/marketplaces/contexte` transmet l’organisation canonique et les moyens de paiement actifs. Les paramètres `o` et `organisation` et les liens directs existants restent reconnus.
- La recherche, le tri et les filtres se partagent par URL. Le panier et les favoris se résolvent par SKU ou parent selon leur usage, même hors page courante. Les fragments `#panier`, `#business` et `#suivi=…&jeton=…` conservent leur destination. Aucun jeton sensible dans une adresse canonique ou un événement d’expérience.
- La vitrine actuelle est en français. Les anciens chemins localisés de l’interface redirigée restent accessibles selon l’adaptateur existant. Les langues réellement offertes par chaque parcours sont identifiées dans la recette.

## Commande et Journey

| Opération | Interface réutilisée | Attendu |
| --- | --- | --- |
| Configurer la remise | `GET /marketplace/:org/zones` et `/disponibilite` | Prix de remise, lieux et modes autorisés, stock calculé par lieu. |
| Demander le devis | `POST /marketplace/:org/vitrine/commandes`, champ `glomari.devis` | Le devis affiche total TTC, lignes et frais de remise. Aucune réservation. |
| Confirmer | Même route, avec `glomari.reference`, `glomari.reprise` pour les nouveaux parcours et les montants confirmés du devis | SMARTE vérifie les montants, le stock et l’éligibilité du SKU. Une répétition strictement identique renvoie la même commande. Un changement demande une nouvelle confirmation. |
| Reprendre une confirmation | `POST /marketplace/:org/vitrine/commandes/reprendre` avec `reference` et `reprise` | Retrouve le lien de suivi et les quantités de la réservation existante. Vérifie la clé de reprise et répond hors cache. |
| Payer et suivre | `POST /marketplace/:org/commandes/:reference/payer` et `GET /marketplace/:org/commandes/:reference` | Statut calculé par SMARTE avec jeton. Succès visuel après confirmation fiable. Requête de suivi et réponse sans cache. |
| Historique Journey | `GET /marketplace/:org/commandes/:reference?journey=1` avec le jeton de suivi | `etapes` présente les faits datés enregistrés dans SMARTE. `articles` donne la garantie commerciale enregistrée par SKU et indique si une notice est disponible. L’interface affiche aussi l’état actuel et suspend ses minuteries hors du dialogue. |
| Notice autorisée | `GET /marketplace/:org/commandes/:reference/notices/:produit` avec `Authorization: Suivi <jeton>` | PDF hors cache pour un SKU de la commande lorsque la notice est publiée et sa preuve de diffusion valide. |
| SAV et fidélité | Routes Care et `/marketplace/:org/compte/*` selon état et accès | Depuis Journey, Care reçoit le contexte du suivi autorisé et crée un ticket sur demande du client. Le compte retrouve ses commandes et mouvements de fidélité. |

Les devis, paiements, suivis et comptes sont toujours hors cache applicatif. Les coordonnées restent dans le formulaire ou sont ressaisies à la reprise. Le stockage persistant contient les choix de panier et les préférences. La référence de tentative, la clé de reprise et le lien de suivi restent dans le stockage de session. Une démonstration isolée rend six étapes simulées, étiquetées, sans appel d’écriture aux routes métier.

La progression de commande donne accès au panier, aux coordonnées, à la remise, au moyen de paiement, au récapitulatif et à la confirmation. Les champs validés restent utilisables lorsque le client revient à une étape. La validation communique l’erreur à proximité du champ et permet d’atteindre le récapitulatif au clavier. Une annonce accessible confirme la mise à jour du panier ou la réception de la commande, avec un retour visuel cohérent en mouvement réduit.

## Choix et expériences

- Comparateur, favoris et historique local respectent la disponibilité et la résolution des références. Remplacer une fiche retirée par un état clair et un moyen de la retirer de la sélection. Les attributs indisponibles sont indiqués.
- Une offre de pack référence des SKU éligibles, leurs usages, contraintes et alternatives. Afficher le budget, le reste, la progression et les raisons de recommandation. Aucun article payant n’est ajouté sans action de confirmation. Les composants rejoignent le panier normal, puis le devis ERP valide le total. Une composition partagée contient des références et quantités, avec variante et dimensions attestées pour Studio.
- Explore et World n’affichent que des ressources autorisées. Les scènes et médias prennent en charge pause, alternative textuelle, sous-titres requis et navigation clavier. Essential reste le chemin standard. Enhanced et Immersive chargent les médias avancés uniquement sur demande ou interaction appropriée.
- La liste `GET /marketplace/:org/catalogue/v3/collections` accepte `type` et `univers`. Elle retourne les révisions publiées dans la période de visibilité en heure de Douala. La fiche `/collections/:slug` comprend éventuellement la famille, le média et les points actifs d’une scène. Une scène World sans image conserve ses références et liens accessibles.
- Une vidéo Explore utilise un média local MP4 ou WebM et une piste WebVTT française. La publication exige une référence interne d’autorisation et un texte alternatif. Le navigateur charge le lecteur sur demande et conserve les liens produits si le média ou la piste échoue.
- `GET /marketplace/:org/compte/fidelite` exige une session client de la branche et renvoie une réponse `Cache-Control: no-store`. Le solde et les mouvements restent consultables quand le programme est désactivé. La règle de caisse active fournit le montant d’acquisition et la valeur d’un point. Chaque mouvement lié à une vente reprend sa référence commerciale.
- Les contenus Rewards approuvés puis publiés deviennent visibles dans le compte si le programme est actif, la période est ouverte à Douala et le solde atteint le seuil configuré. L’archivage retire l’offre du compte. L’affichage d’un avantage ne débite aucun point et ne modifie aucun devis.
- Pour GTA, réutiliser `GET /boutique/:org?branche=GTA` et `POST /boutique/:org/cours/:id/demande?branche=GTA`. La passerelle transmet uniquement identifiants de cours, catégorie, usage et références publiques de produit ou pack. Les demandes et comptes restent dans leur branche.

## Événements d’expérience

Prévoir des événements de vocabulaire fermé et versionné. Le serveur enregistre les confirmations de commande, de paiement et les retours d’événement métier depuis leurs propres états. Les signaux de navigation autorisés peuvent porter étape AIDA-SF, version, route, identifiant public, mode, résultat et contexte de test. Les filtres libres, coordonnées, paramètres sensibles et textes saisis ne sont pas transmis. Les tableaux séparent périmètres de recette et d’usage réel.
