# Contrat des routes ajoutées

Routes nouvelles ou modifiées par l'essai privé. Les codes d'erreur nouveaux ont leur message dans `MESSAGES` (`public/app.js`), comme l'exige CLAUDE.md.

## Porte d'essai (`src/porteessai.ts`)

Active seulement si `ERP_ESSAI_PORTE` est défini. Sinon, aucune de ces routes n'existe et aucune requête n'est filtrée.

### Filtre de toutes les requêtes

Le filtre s'enregistre en premier dans `creerServeur`, avant les fichiers statiques et les routes.

| Cas | Réponse |
| --- | --- |
| Chemin exempté (tableau ci-dessous) | Requête traitée normalement |
| Cookie `smarte_essai` valide | Requête traitée normalement |
| `GET` ou `HEAD` qui accepte `text/html`, sans cookie valide | `303` vers `/porte-essai?retour=<chemin demandé>` |
| Toute autre requête sans cookie valide | `401 { "erreur": "porte_essai" }` |

En essai, chaque réponse porte `X-Robots-Tag: noindex, nofollow`.

**Chemins exemptés** :

| Chemin | Pourquoi |
| --- | --- |
| `/porte-essai` | La porte elle-même |
| `/sante` | Surveillance externe ; ne renvoie que `{ "statut": "ok" }` |
| `/paiements/avis/` et tout ce qui suit | Avis des prestataires, déjà protégés par leur signature |
| `/manifest.json`, `/icone.svg` | Chargés sans cookie par le navigateur pour l'application installable ; sans donnée |
| `/robots.txt` | Renvoie `User-agent: *` et `Disallow: /` |

### `GET /porte-essai`

Page HTML en français, sans script en ligne (politique de sécurité du contenu inchangée) : titre « Essai privé de SMARTE », phrase « Données fictives seulement. Accès réservé aux testeurs. », champ « Identifiant d'accès », bouton « Entrer ». Le paramètre `retour` est repris dans un champ caché.

### `POST /porte-essai`

- Corps `application/x-www-form-urlencoded` : `identifiant`, `retour`. Le lecteur de ce format est déclaré dans la portée de la porte seulement, sans nouvelle dépendance.
- Débit : 10 essais par minute et par adresse, sinon `429` avec la page et le message « Trop d'essais. Réessayez dans une minute. ».
- Identifiant comparé en temps constant (empreintes HMAC de même longueur).
- **Juste** : `303` vers `retour` s'il s'agit d'un chemin local qui commence par `/` sans `//`, sinon vers `/`. En-tête `Set-Cookie: smarte_essai=<expiration>.<signature>; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`.
- **Faux** : `401` avec la page et le message « Identifiant incorrect. ».

### Cookie `smarte_essai`

- `expiration` : instant d'expiration en secondes Unix (30 jours).
- `signature` : HMAC-SHA256, avec `cleSecrets`, de `porte-essai:<expiration>:<SHA-256 de ERP_ESSAI_PORTE>`, en hexadécimal.
- Valide si la signature correspond (comparaison en temps constant) et que l'expiration n'est pas passée. Changer `ERP_ESSAI_PORTE` invalide tous les cookies.

## `GET /environnement`

Sans authentification ; derrière la porte en essai.

```json
{ "essai": true }
```

`essai` vaut `true` seulement si `ERP_ENVIRONNEMENT=essai`. `public/app.js` l'appelle au chargement et affiche alors le bandeau « Essai, données fictives », fixe et lisible au clavier comme au lecteur d'écran.

## `POST /paiements-en-ligne/:id/essai`

Confirme ou refuse un paiement Mobile Money factice. Concerne une commande en ligne comme un acompte de précommande.

**Corps**

```json
{ "verdict": "reussi" }
```

`verdict` : `reussi` ou `echoue`.

**Règles, dans l'ordre**

1. Sans prestataire factice actif : `404 introuvable`.
2. Session exigée (`protege`). Paiement introuvable dans l'organisation : `404 introuvable`.
3. Droit `entites.gerer` sur la branche de la commande (`commandes_web.entite_id`) ou de la campagne (`campagnes_arrivage.entite_id`) : sinon `403 permission_refusee`.
4. Paiement d'un autre prestataire que `factice`, ou déjà sorti du statut `lance` : `409 paiement_deja_traite`.
5. La transaction de lecture se termine. Le serveur construit le corps `{ reference_prestataire, statut: verdict, montant }`, le signe avec `signerAvisFactice`, puis appelle `POST /paiements/avis/factice/:org` par `app.inject` avec l'en-tête `x-signature`. La suite (vérification de la signature, facture, stock, colis, acompte) est celle de la route d'avis, sans copie de code.
6. L'acte va au journal (`paiement.essai`, avec le verdict et l'auteur).

**Réponse `200`**

```json
{ "paiement": { "id": "…", "statut": "reussi" }, "issue": "traite" }
```

Le statut est relu après l'avis ; `issue` est celle de la route d'avis (`traite`, `deja_traite`…). Le prestataire factice signe l'avis par `signerAvisEssai`, une méthode facultative de `PrestatairePaiement` qu'aucun prestataire réel n'implémente. Un avis refusé par la route d'avis renvoie l'erreur de cette route telle quelle.

**Écran** — Dans « Paiements en ligne » (`public/canalenligne.js`), une ligne `lance` du prestataire `factice` montre « Confirmer (essai) » et « Refuser (essai) » quand `/environnement` dit `essai`. Le serveur reste seul juge du droit.

## Codes d'erreur nouveaux

| Code | Message proposé pour `MESSAGES` |
| --- | --- |
| `porte_essai` | « L'accès d'essai a expiré. Rechargez la page pour saisir de nouveau l'identifiant. » |
| `paiement_deja_traite` | « Ce paiement a déjà été traité. » |

Avant d'ajouter un code, vérifier qu'un code de même sens n'existe pas déjà dans `MESSAGES`.
