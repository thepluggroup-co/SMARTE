# Contrat : routes serveur de glomari-web

Routes appelées par le navigateur de la boutique. Elles seules utilisent `SMARTE_CLE_API`. Toutes : exécution Node.js, `Cache-Control: no-store`, corps JSON de 16 Ko au plus, appel à SMARTE limité à 10 secondes.

## Règles communes

- **Origine** : une écriture dont l'en-tête `Origin` n'est pas l'adresse du site est refusée (403 `origine_refusee`). Le service ne doit pas servir de relais vers SMARTE à un autre site.
- **Adresse du visiteur** : avec `GLOMARI_DERRIERE_PROXY=oui` (serveur commun), l'adresse du visiteur est la première valeur de `X-Forwarded-For` posée par Caddy ; sinon, celle de la connexion. Elle est transmise à SMARTE dans `X-Forwarded-For` sur chaque écriture, pour que SMARTE compte chaque visiteur à part (research.md, D20).
- **Débit propre** : glomari-web compte aussi par adresse de visiteur, en mémoire : 20 devis, 5 commandes et 5 lancements de paiement par minute. Au delà : 429 `trop_de_tentatives`.
- **Erreurs** : `{ "erreur": "<code>", "details": … }`, avec le statut et le code de SMARTE quand l'erreur vient de lui (contracts/smarte.md). Codes propres à glomari-web : `origine_refusee` (403), `smarte_indisponible` (503 : SMARTE injoignable, délai dépassé ou erreur 5xx), `reponse_invalide` (502 : réponse de SMARTE non conforme au schéma).
- **Journal** : ni téléphone, ni nom, ni jeton de suivi dans les journaux ; la référence `WEB-…` suffit.
- **Validation** : chaque corps est validé par un schéma avant l'appel à SMARTE ; chaque réponse de SMARTE est validée par le schéma de `lib/smarte/types.ts`.

## `POST /api/commandes/devis`

Calcule les totaux d'un panier sans rien réserver.

```json
{
  "lieuId": "uuid",
  "lignes": [{ "produitId": "uuid", "quantite": 1 }],
  "nomClient": "Client Test", "telephone": "699000000",
  "modeLivraison": "domicile", "zoneId": "uuid", "adresse": "Akwa, rue …",
  "pointRelaisId": null,
  "moyenPaiement": "orange_money"
}
```

Réponse 200 :

```json
{
  "fraisLivraison": 1000, "totalTtc": 47000,
  "lignes": [{ "produitId": "uuid", "nom": "Mixeur compact", "quantite": 1, "prixUnitaireTtc": 46000, "totalTtc": 46000 }]
}
```

Erreurs : 409 `stock_insuffisant` (`details.produitId`, `details.disponible`), 400 sur la livraison ou le téléphone, 404 `introuvable`, 429, 503.

## `POST /api/commandes`

Crée la commande et réserve le stock. Même corps que le devis, plus :

```json
{
  "reference": "uuid créé par le navigateur pour cette tentative",
  "totalAttenduTtc": 47000,
  "lignes": [{ "produitId": "uuid", "quantite": 1, "totalAttenduTtc": 46000 }],
  "note": "facultatif"
}
```

Réponse 201 :

```json
{
  "reference": "WEB-2026-000008", "statut": "reservee", "moyenPaiement": "orange_money",
  "expireLe": "2026-11-29T11:14:12Z", "fraisLivraison": 1000, "totalTtc": 47000,
  "lignes": [{ "produitId": "uuid", "nom": "Mixeur compact", "quantite": 1, "prixUnitaireTtc": 46000, "totalTtc": 46000 }],
  "jeton": "43 caractères",
  "lienSuivi": "/fr/suivi/WEB-2026-000008?jeton=…"
}
```

- Le même corps avec la même `reference` rend la même réponse : le serveur peut réessayer une fois sur une coupure réseau, sans risque de doublon.
- 409 `prix_modifie` : `details` porte le nouveau devis (même forme que la réponse du devis). Le navigateur l'affiche et demande une nouvelle confirmation avec les nouveaux totaux.
- 409 `stock_insuffisant` : comme le devis ; rien n'est réservé.
- 409 `reference_glomari_en_conflit` : la page propose de recommencer avec une nouvelle référence (research.md, D10).

## `GET /api/articles?ids=…` (ajoutée à W4)

Nom affiché, variante, prix TTC affiché, photo et adresse de 1 à 50 articles, tirés du catalogue en cache : le panier du navigateur ne garde que des identifiants et des quantités. Lecture seule, sans clé de service ni quantité de stock, `Cache-Control: private, max-age=30`. Réponse 200 : `[{ "id", "nom", "variante", "prixTtc", "photo", "href" }]` ; un identifiant absent du catalogue est simplement omis. Erreurs : 400 `donnees_invalides`, 404 `introuvable` (boutique fermée), 503 `smarte_indisponible`.

## `POST /api/commandes/:reference/payer`

Lance le paiement Mobile Money d'une commande réservée. Corps `{ "jeton": "…" }`. Réponse 201 :

```json
{ "statut": "lance", "moyen": "orange_money", "montant": 47000, "instruction": { "type": "telephone", "texte": "Validez le paiement sur votre téléphone." } }
```

Jamais de nouvel essai automatique : deux appels lanceraient deux demandes à l'opérateur. Erreurs : 409 `paiement_impossible` (`details.statut`), 503 `paiement_indisponible`, 404 `introuvable`, 429.

Cette réponse ne dit jamais que la commande est payée. Seule la lecture de `GET /marketplace/:org/commandes/:reference` dans SMARTE le dit (research.md, D11).

## `POST /api/webhooks/smarte`

Reçoit les événements de SMARTE (format dans contracts/smarte.md). Pas de contrôle d'origine ni de débit propre : la signature fait foi.

| Cas | Réponse | Effet |
| --- | --- | --- |
| Signature absente ou fausse | 401 `signature_invalide` | aucun |
| Corps illisible, ou `cree_le` de plus de 24 heures ou de plus de 5 minutes dans le futur | 400 `evenement_invalide` | aucun |
| Identifiant déjà traité | 200 `{ "recu": true, "doublon": true }` | aucun |
| `catalogue.article_modifie` | 200 `{ "recu": true }` | invalide `catalogue` et `disponibilite` |
| `stock.disponibilite_modifiee` | 200 `{ "recu": true }` | invalide `disponibilite` |
| Autre type | 200 `{ "recu": true, "ignore": true }` | aucun |

Un 400 ou un 401 fait réessayer SMARTE, puis abandonner : l'erreur se voit dans l'écran « Webhooks » de SMARTE.

## Action serveur `envoyerFormulaire` (W2)

Appelée par les formulaires du site, avec ou sans JavaScript. Entrée : clé du formulaire (`revendeur`, `entreprise`, `affiliation`, `franchise`, `contact`), `nom`, `telephone`, `email`, `message`, `consentement`, `site`. La clé donne le code SMARTE, lu dans `GLOMARI_FORMULAIRE_<CLÉ>` côté serveur. Résultat : `{ "ok": true }` ou `{ "erreur": "<code>" }`. Rien n'est gardé dans glomari-web.

Action sœur `envoyerCandidature` : code d'une offre de `GLOMARI_OFFRES`, `nom`, `telephone`, `email`, `presentation`, `lienCv`, `consentement`, `site`, transmis à `POST /offre-public/:code`. Même résultat, même règle.

## Variables d'environnement

| Variable | Où | Lue | Rôle |
| --- | --- | --- | --- |
| `SMARTE_URL` | serveur | au démarrage (et à la construction avec le relais) | Adresse de SMARTE pour le serveur, sans barre finale : `http://application:3000` sur le serveur commun, `http://127.0.0.1:3101` sur un poste |
| `SMARTE_ORG` | serveur | au démarrage | Identifiant (UUID) de l'organisation (`ERP_GLOMARI_ORGANISATION` dans SMARTE) ; les composants serveur le passent aux composants navigateur, qui lisent SMARTE par l'adresse relative `/marketplace/…` |
| `SMARTE_CLE_API` | serveur seulement, secret | au démarrage | Jeton de service (`ERP_GLOMARI_JETON` dans SMARTE) |
| `SMARTE_SECRET_WEBHOOK` | serveur seulement, secret | au démarrage | Secret remis par SMARTE à la création du webhook |
| `GLOMARI_URL_SITE` | serveur | au démarrage | Adresse publique du site (origine, plan du site, liens canoniques, lien de suivi) ; plus lue à la construction depuis que les photos de SMARTE s'affichent telles quelles (research.md, D12) |
| `GLOMARI_DERRIERE_PROXY` | serveur | au démarrage | `oui` sur le serveur commun : lire l'adresse du visiteur dans l'en-tête de Caddy |
| `GLOMARI_RELAIS_SMARTE` | serveur | à la construction | `1` sur un poste et en intégration continue : Next.js relaie `GET /marketplace/*` vers `SMARTE_URL` ; jamais pour l'image de production, où Caddy le fait |
| `GLOMARI_MAGASIN_PAR_DEFAUT` | serveur | au démarrage | Magasin affiché avant tout choix (research.md, D9) |
| `GLOMARI_FORMULAIRE_REVENDEUR`, `…_ENTREPRISE`, `…_AFFILIATION`, `…_FRANCHISE`, `…_CONTACT` | serveur | au démarrage | Codes des formulaires `/capture/:code` (W2) |
| `GLOMARI_OFFRES` | serveur | au démarrage | Codes des offres d'emploi publiées, séparés par des virgules, lus par `/offre-public/:code` (W2) |
| `GLOMARI_URL_GTA` | serveur | au démarrage | Adresse du site de GTA pour la page « Formation avec GTA » ([À FOURNIR]) |

Aucune variable `NEXT_PUBLIC_` : Next.js en recopie la valeur dans le code envoyé au navigateur, au moment de la construction. Le démarrage refuse une configuration incomplète, avec un message qui nomme la variable manquante sans afficher sa valeur.
