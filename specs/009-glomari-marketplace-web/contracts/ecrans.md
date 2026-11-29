# Contrat : écrans et parcours de la boutique

La disposition et le parcours reprennent ceux de la vitrine `bagisto/nextjs-commerce` (accueil, catégories, fiche produit, tiroir du panier, commande en une page, confirmation), décrits ici avec nos mots. **Aucun fichier, composant, style ni texte de ce dépôt n'est copié** : tout est écrit pour glomari-web, aux couleurs de GLOMARI.

Toutes les adresses commencent par la langue : `/fr/…` (par défaut) ou `/en/…`. Le premier écran visé est celui d'un téléphone ; l'ordinateur ajoute des colonnes.

## Charte et accessibilité

| Usage | Couleur | Règle |
| --- | --- | --- |
| Texte principal, en-tête, liens | indigo `#2B0185` | sur blanc ou lavande |
| Titres secondaires, badges, onglet actif | violet `#6F2F9F` | texte blanc sur violet |
| Boutons d'action (Ajouter au panier, Commander, Payer) | orange `#F4A327` | **texte indigo**, jamais blanc (contraste blanc sur orange insuffisant, indigo sur orange d'environ 7 pour 1) |
| Fonds de section, cartes | lavande `#F6F2FB` | |

Cibles tactiles de 44 pixels au moins, focus visible, images avec texte de remplacement, aucun contenu porté par la seule couleur (la disponibilité a toujours un texte).

## Cadre commun

- **En-tête** : logo GLOMARI à gauche ; sur ordinateur, les catégories du premier niveau et un champ de recherche au centre ; à droite, le magasin choisi, le choix de langue et l'icône du panier avec son nombre d'articles. Sur téléphone, un bouton de menu ouvre un tiroir à gauche (catégories, magasin, langue, liens du site) et une icône ouvre la recherche.
- **Tiroir du panier** : s'ouvre à droite depuis toute page, et après chaque ajout. Lignes avec photo, nom, variante, prix unitaire affiché, boutons − et +, bouton retirer ; sous-total indicatif « d'après les prix affichés » ; mention « Frais de livraison et total confirmés à l'étape commande » ; bouton orange « Commander ». Un panier vide montre un lien vers la boutique.
- **Pied de page** : accroche « Un seul stock, en rayon et en ligne », liens du site (Le Mall, Livraison et paiement, GLOMARI Care, Contact, Mentions légales), langue.
- **Bandeaux** : « Boutique momentanément fermée » (SMARTE renvoie `introuvable` sur le catalogue) ; « Service momentanément indisponible » (SMARTE injoignable). Le site institutionnel reste consultable.

## Pages de la boutique

| Page | Adresse | Rendu | Contenu |
| --- | --- | --- | --- |
| Accueil | `/{l}` | serveur | Accroche ; grille de mise en avant (un grand article et deux petits) ; rangée défilante des promotions du jour ; tuiles des univers (électroménager, gadgets électroniques, meubles, bien-être) reliées aux catégories ; accès à la boutique |
| Boutique et recherche | `/{l}/boutique?q=&tri=&marque=&dispo=&promo=&page=` | serveur | Sur ordinateur, colonne gauche des catégories sur deux niveaux, colonne droite du tri (pertinence, prix croissant, prix décroissant, nom). Sur téléphone, catégories et filtres dans un tiroir. Grille de cartes, 24 par page |
| Catégorie | `/{l}/boutique/{categorie}-{uuid}` | serveur | Même page, limitée à la catégorie et à ses sous-catégories, fil d'Ariane |
| Fiche produit | `/{l}/produits/{nom}-{uuid}?variante=` | serveur, puis disponibilité relue dans le navigateur | Galerie à gauche (grande photo, vignettes, glissement au doigt), à droite : titre de vente ou nom, prix TTC, badge de promotion et date de fin, choix de variante par valeur d'attribut, disponibilité par lieu, quantité, bouton orange « Ajouter au panier » ; dessous : description et points clés, puis « Dans la même catégorie ». Données structurées Product (prix en XAF, disponibilité) |
| Panier | `/{l}/panier` | navigateur | Le contenu du tiroir en pleine page |
| Commande | `/{l}/commande` | navigateur | Une page en quatre étapes (ci-dessous), récapitulatif à droite sur ordinateur |
| Confirmation et paiement | `/{l}/commande/{reference}?jeton=` | serveur, puis attente dans le navigateur | Référence, fin de réservation à l'heure de Douala, lien de suivi à copier ; selon le moyen : paiement Mobile Money et attente, ou montant à remettre |
| Suivi | `/{l}/suivi/{reference}?jeton=` | serveur | Frise réservée → payée → facturée → expédiée → livrée (ou annulée, expirée), lignes, total, étape du colis et lien vers le suivi du transporteur dans SMARTE |
| Hors connexion | `/{l}/horsligne` | statique | Message et rappel que la commande exige une connexion |
| Introuvable, erreur | `not-found.tsx`, `error.tsx` | serveur | Messages simples avec retour à la boutique |

### Carte d'article

Photo (256 pixels, vignette neutre si absente), nom, prix TTC en FCFA, badge de promotion, pastille de disponibilité dans le magasin choisi : « Disponible », « Disponible à Yaoundé », « Sur précommande » ou « Indisponible ».

### Disponibilité sur la fiche

Une ligne par lieu de la boutique : « Disponible au Mall de Douala », « Indisponible à Yaoundé ». Jamais de quantité. Le bouton « Ajouter au panier » est désactivé si le magasin choisi n'a pas l'article ; un lien propose alors de changer de magasin s'il est disponible ailleurs.

### Étapes de la commande

1. **Coordonnées** : nom, téléphone (format camerounais suggéré, contrôle final par SMARTE).
2. **Livraison** : quatre choix, selon `modes_livraison` de SMARTE.
   - Domicile : zone (avec ses frais et son délai), adresse.
   - Agence de voyage : ville (zone), nom de l'agence et quartier (adresse).
   - Point relais : liste des relais actifs.
   - Retrait au Mall : le magasin choisi, rappelé.
3. **Paiement** : Orange Money, MTN MoMo, paiement à la livraison (selon `moyens_paiement`).
4. **Récapitulatif** : devis de SMARTE (lignes, frais, total), durée de réservation (30 minutes en Mobile Money, 24 heures à la livraison), bouton orange « Confirmer la commande », désactivé pendant l'envoi.

Un refus revient à l'étape concernée avec son message : quantité ramenée au disponible (stock), nouveau total à confirmer (prix), choix de livraison à refaire (zone ou relais retiré).

### Attente du paiement

États : prêt (bouton « Payer avec Orange Money » ou « Payer avec MTN MoMo ») → lancé (texte de l'opérateur, indicateur d'attente, temps restant sur 10 minutes) → reçu (statut lu dans SMARTE) ou délai dépassé (« La confirmation peut encore arriver », lien de suivi) ou refusé (réservation expirée, commande annulée : « Refaire la commande »). Lecture du statut toutes les 5 secondes, arrêtée quand la page est cachée et reprise quand elle revient.

## Pages du site (W2)

Accueil (partagé avec la boutique), Le Mall, Livraison et paiement (zones et frais lus dans SMARTE), Devenir revendeur, Entreprises, Affiliation, Franchise, Formation avec GTA (lien vers le site de GTA), Recrutement (offres par `/offre-public/:code`), GLOMARI Care (FAQ, garantie, retours, suivi de colis), Contact, Mentions légales. Contenus fixes dans `contenus/`, avec « [À FOURNIR] » tant que GLOMARI ne les a pas donnés. Formulaires : nom, téléphone, e-mail, message, case de consentement obligatoire, champ piège `site` caché.

## Référencement

Titre et description par page et par langue, liens canoniques, `hreflang` fr et en, `sitemap.xml` (pages du site, catégories, fiches), `robots.txt` qui exclut `/commande`, `/suivi`, `/panier` et `/api`. Les pages de commande et de suivi portent `noindex`.
