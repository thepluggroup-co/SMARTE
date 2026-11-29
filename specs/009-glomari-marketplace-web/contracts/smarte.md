# Contrat : ce que glomari-web appelle dans SMARTE

Relevé dans le code de SMARTE le 29 novembre 2026. `:org` est l'identifiant (UUID) de l'organisation, lu dans `SMARTE_ORG`. Toute erreur a la forme `{ "erreur": "<code>", "details": … }`. Les montants sont des FCFA entiers.

## Qui appelle quoi

Le serveur de glomari-web appelle SMARTE par le réseau interne (`SMARTE_URL`, par exemple `http://application:3000`) et transmet l'adresse du visiteur dans `X-Forwarded-For` pour les écritures. Le navigateur lit SMARTE à la même adresse que la boutique : Caddy envoie `GET /marketplace/*` du domaine de la boutique à SMARTE (section P1).

| Route SMARTE | Appelée par | Cache |
| --- | --- | --- |
| `GET /marketplace/:org/catalogue` | serveur | étiquette `catalogue`, 5 minutes en secours |
| `GET /marketplace/:org/disponibilite?produits=…` | serveur (instantané) et navigateur (fiche, panier) | 30 secondes au plus, étiquette `disponibilite` |
| `GET /marketplace/:org/zones` | serveur | étiquette `zones`, 5 minutes |
| `GET /marketplace/:org/campagnes` | serveur | 5 minutes |
| `GET /marketplace/:org/produits/:id/photos/:position?v=…` | optimiseur d'images de Next.js, par l'adresse publique | selon la version |
| `POST /marketplace/:org/commandes` (mode serveur) | serveur seulement, avec `SMARTE_CLE_API` | aucun |
| `POST /marketplace/:org/commandes/:reference/payer` | serveur seulement | aucun |
| `GET /marketplace/:org/commandes/:reference?jeton=…` | navigateur (attente, suivi) et serveur (premier affichage) | aucun |
| `POST /capture/:code` (W2) | serveur (action) | aucun |
| Webhooks de SMARTE | reçus par `POST /api/webhooks/smarte` | invalident le cache |

Aucune autre route n'est appelée par cette fonctionnalité. Les routes du compte client, de Care et des précommandes viendront avec W6 à W8.

## Lectures

### `GET /marketplace/:org/catalogue`

Limite : 60 par minute et par adresse IP. Réponse :

```json
{
  "branche": "GLOMARI",
  "categories": [{ "id": "uuid", "nom": "Cuisine", "parent_id": "uuid | null" }],
  "durees_reservation": { "mobile_money": 30, "a_la_livraison": 1440 },
  "catalogue": [{
    "id": "uuid", "code": "MIX-DEMO", "nom": "Mixeur compact", "unite": "pièce",
    "parent_id": "uuid | null", "attributs": { "Couleur": "violet" },
    "categorie": { "id": "uuid", "nom": "Cuisine", "parent": "Maison" },
    "marque": "string | null",
    "photos": [1, 2], "photos_versions": [{ "position": 1, "version": "1795…" }],
    "promotion": { "type": "pourcentage | montant", "valeur": 10, "fin": "2026-12-05" },
    "avis": { "moyenne": 4.5, "nombre": 12 },
    "vente": { "titre": "…", "description": "…", "points_cles": ["…"] },
    "prix_ttc": 46000
  }]
}
```

`prix_ttc` est le prix d'une unité, promotion du jour comprise. Le catalogue n'a ni quantité, ni coût, ni fournisseur. 2 000 articles au plus. Les champs `promotion`, `avis`, `vente`, `categorie` et `marque` peuvent valoir `null`. `promotion.type` vaut `pourcentage` (valeur de 1 à 100) ou `montant` (remise sur le prix hors taxe) : la boutique affiche « −10 % » pour un pourcentage, et seulement « Promotion » pour un montant, qui n'est pas un montant TTC.

### `GET /marketplace/:org/disponibilite?produits=id1,id2,…`

1 à 100 identifiants. Limite : 60 par minute et par adresse IP. Réponse : `[{ "produit_id": "uuid", "lieux": { "<uuid du lieu>": 3 } }]`. La quantité vendable est le stock physique moins les réservations et les avariés, jamais négative. glomari-web n'affiche jamais ce nombre : seulement disponible (> 0) ou non, et il borne les quantités du panier.

### `GET /marketplace/:org/zones`

```json
{
  "lieux": [{ "id": "uuid", "nom": "GLOMARI Mall Douala" }],
  "zones": [{ "id": "uuid", "nom": "Akwa", "frais": 1000, "delai_jours": 1 }],
  "points_relais": [{ "id": "uuid", "nom": "…", "adresse": "…" }],
  "modes_livraison": ["domicile", "agence_voyage", "point_relais", "retrait_magasin"],
  "moyens_paiement": ["orange_money", "mtn_momo", "a_la_livraison"]
}
```

### `GET /marketplace/:org/campagnes`

Campagnes de précommande ouvertes, chacune avec `produit.id`. Sert seulement à l'étiquette « Sur précommande » (W3).

### `GET /marketplace/:org/commandes/:reference?jeton=…`

`reference` de la forme `WEB-AAAA-NNNNNN`, `jeton` de 43 caractères. Limite : 60 par minute et par adresse IP. Réponse sans nom, téléphone, adresse ni code de colis :

```json
{
  "reference": "WEB-2026-000007", "statut": "reservee | payee | facturee | expediee | livree | annulee | expiree",
  "lieu": "GLOMARI Mall Douala", "mode_livraison": "domicile", "zone": "Akwa", "point_relais": null,
  "moyen_paiement": "orange_money", "frais_livraison": 1000, "total_ttc": 47000,
  "acompte": 0, "montant_a_payer": 47000, "expire_le": "2026-11-29T11:14:12Z", "cree_le": "…",
  "lignes": [{ "nom": "Mixeur compact", "quantite": 1, "prix_unitaire_ttc": 46000, "total_ttc": 46000 }],
  "colis": { "statut": "…", "lien_suivi": "https://…/suivi.html?c=…" }
}
```

Un jeton faux, une référence inconnue ou une commande d'une autre organisation donnent 404 `introuvable`.

## Écritures (serveur de glomari-web seulement)

### `POST /marketplace/:org/commandes` en mode serveur

En-tête `Authorization: Bearer <SMARTE_CLE_API>`. Corps commun :

```json
{
  "lieuId": "uuid",
  "lignes": [{ "produitId": "uuid", "quantite": 1 }],
  "nomClient": "Client Test", "telephone": "699000000",
  "modeLivraison": "domicile", "zoneId": "uuid", "adresse": "Akwa, rue …",
  "pointRelaisId": "uuid",
  "moyenPaiement": "orange_money",
  "note": "facultatif",
  "glomari": { "version": 1, "devise": "XAF" }
}
```

Règles de SMARTE (`verifierLivraison`) : `domicile` et `agence_voyage` exigent `zoneId` et `adresse` ; `point_relais` exige `pointRelaisId` ; `retrait_magasin` n'a ni zone ni relais. 1 à 50 lignes, quantités entières, un article une seule fois.

- **Devis** : `glomari.devis = true`, sans `reference` ni `totalAttenduTtc`. Réponse 200 : `{ "devise": "XAF", "frais_livraison": 1000, "total_ttc": 47000, "lignes": [{ "produit_id", "nom", "quantite", "prix_unitaire_ttc", "total_ttc" }] }`. Le stock est vérifié ; rien n'est réservé ni créé, pas même la fiche client.
- **Commande** : `glomari.reference` (UUID), `glomari.totalAttenduTtc`, et `totalAttenduTtc` sur chaque ligne, tous tirés du devis. Réponse 201 : le reçu (`reference`, `statut`, `moyen_paiement`, `expire_le`, `frais_livraison`, `total_ttc`, `lignes`, `reference_glomari`, `devise`), plus `jeton` et `suivi`. Le même corps avec la même référence rend le même reçu.

Limite : `ERP_CANAL_COMMANDES_PAR_MINUTE` (20 par défaut) par adresse IP ; en production, celle du visiteur, transmise par glomari-web (research.md, D20).

### `POST /marketplace/:org/commandes/:reference/payer`

Corps `{ "jeton": "…" }`. Réponse 201 : `{ "statut": "lance", "moyen": "orange_money", "montant": 47000, "instruction": { "type": "telephone", "texte": "Validez le paiement sur votre téléphone." } }`. Refusé (409 `paiement_impossible`, `details.statut`) si la commande n'est plus réservée, a un colis, a expiré ou se paie à la livraison ; 503 `paiement_indisponible` si l'opérateur ne répond pas. Limite : `ERP_CANAL_PAIEMENTS_PAR_MINUTE`.

### `POST /capture/:code` (W2)

Corps `{ "nom", "telephone"?, "email"?, "message"?, "consentement": true, "site"? }`. Réponse 201 `{ "recu": true }`. Limite : 10 par minute et par adresse IP.

## Codes d'erreur traduits par glomari-web

| Code | Statut | Message proposé (français) |
| --- | --- | --- |
| `stock_insuffisant` | 409 | Il ne reste que {disponible} pièce(s) de cet article dans ce magasin. |
| `prix_modifie` | 409 | Le prix a changé. Vérifiez le nouveau total avant de confirmer. |
| `produit_sans_stock` | 409 | Cet article ne se vend pas en ligne. |
| `introuvable` | 404 | Article ou commande introuvable, ou boutique fermée. |
| `lieu_invalide` | 400 | Ce magasin ne sert plus les commandes en ligne. Choisissez-en un autre. |
| `zone_invalide`, `point_relais_invalide`, `mode_livraison_invalide` | 400 | Ce mode de livraison n'est plus proposé. Choisissez-en un autre. |
| `telephone_invalide` | 400 | Numéro de téléphone invalide. |
| `donnees_invalides`, `requete_invalide` | 400 | Vérifiez les informations saisies. |
| `reference_glomari_en_conflit` | 409 | Cette commande a peut-être déjà été enregistrée. Recommencez pour en créer une nouvelle. |
| `paiement_impossible` | 409 | Le paiement n'est plus possible pour cette commande ({statut}). |
| `paiement_indisponible` | 503 | Le paiement est momentanément indisponible. Réessayez dans quelques minutes. |
| `trop_de_tentatives` | 429 | Trop de demandes. Réessayez dans une minute. |
| `acces_refuse` | 403 | (journal serveur seulement) Clé de service refusée : configuration à vérifier. |
| `consentement_obligatoire`, `contact_obligatoire` | 400 | (W2) Cochez le consentement. / Donnez un téléphone ou un e-mail. |

Le texte anglais de chaque message est dans `messages/en.json`. Tout code inconnu donne « Une erreur est survenue. Réessayez. » et part au journal du serveur.

## Webhooks reçus

Envoyés par SMARTE à l'adresse HTTPS déclarée dans « Webhooks » (`POST /webhooks`, droit `utilisateurs.gerer`), pour les événements `catalogue.article_modifie` et `stock.disponibilite_modifiee`.

- En-têtes : `content-type: application/json`, `x-smarte-evenement: <type>`, `x-smarte-signature: sha256=<hex>` (HMAC SHA-256 du corps brut avec le secret remis à la création du webhook).
- Corps : `{ "id": "uuid", "type": "…", "cree_le": "…", "donnees": { … } }`.
  - `catalogue.article_modifie` : `{ "produit_id" }`.
  - `stock.disponibilite_modifiee` : `{ "produit_id", "lieu_id", "disponible" }`.
- Une réponse 2xx vaut réception ; sinon SMARTE réessaie après 1, 5, 30, 120 puis 720 minutes, puis abandonne. Livraison au moins une fois, ordre non garanti.
- SMARTE refuse toute adresse non HTTPS ou interne : pas de webhook vers un poste de développement, ni vers `http://boutique:3000`. Sur le serveur commun, l'adresse déclarée est `https://<GLOMARI_DOMAINE>/api/webhooks/smarte`.

## P1 · Mise en ligne commune dans SMARTE (avant l'essai sur le serveur)

**But** : héberger la boutique au même endroit que SMARTE (choix d'Achille du 29 novembre 2026) et servir SMARTE à la même adresse que la boutique pour le navigateur (research.md, D4, D20 et D22). **Aucune modification du code de SMARTE** : configuration et documentation seulement. Rien de cela n'est nécessaire sur un poste, où la réécriture de Next.js joue le rôle de Caddy.

- `docker-compose.production.yml` : service `boutique` construit depuis le dépôt `glomari-web` (`GLOMARI_WEB_DOSSIER`, par défaut `../glomari-web`), `restart: always`, aucun port publié, variables de [routesweb.md](./routesweb.md) avec `SMARTE_URL=http://application:3000`, contrôle de santé, `depends_on: application`. Caddy dépend aussi de `boutique`.
- `Caddyfile` : second bloc pour `{$GLOMARI_DOMAINE}`. Sur ce domaine, `GET` et `HEAD` vers `/marketplace/*` vont à `application:3000` ; toute autre méthode vers `/marketplace/*` est refusée (405) ; tout le reste va à `boutique:3000`. Compression comme pour SMARTE.
- `.env.production.exemple` : `GLOMARI_DOMAINE`, `GLOMARI_WEB_DOSSIER`, `SMARTE_SECRET_WEBHOOK`, codes des formulaires ; `ERP_GLOMARI_ORGANISATION` et `ERP_GLOMARI_JETON`, déjà présents, servent aussi de `SMARTE_ORG` et `SMARTE_CLE_API` pour la boutique.
- `docs/Guide de mise en ligne.md` : construction de la boutique, déclaration du webhook, et deux contrôles ajoutés à la liste : le port de la boutique n'est pas joignable sans Caddy ; sur le domaine de la boutique, `POST /marketplace/…` est refusé.
- Vérification : `docker compose -f docker-compose.production.yml config` sans erreur ; parcours S1 à S10 de [quickstart.md](../quickstart.md) sur le serveur d'essai.
