# Modèle de données : boutique en ligne GLOMARI Marketplace (glomari-web)

glomari-web n'a **aucune base de données** (FR-001). Ce document décrit les formes de données qu'il manipule : vues des réponses de SMARTE, état gardé dans le navigateur, entrées de cache et états des parcours. Les formes exactes des réponses de SMARTE sont dans [contracts/smarte.md](./contracts/smarte.md).

## Vues des réponses de SMARTE

Validées à l'entrée par des schémas (`lib/smarte/types.ts`). Une réponse non conforme est refusée (`reponse_invalide`) au lieu d'afficher une donnée fausse.

### Article

| Champ | Type | Règle |
| --- | --- | --- |
| `id` | UUID | identifiant SMARTE, fait foi dans les adresses |
| `code` | texte | référence unique dans la branche |
| `nom` | texte | nom ERP ; le titre de vente le remplace à l'affichage s'il existe |
| `parentId` | UUID ou nul | modèle d'une variante |
| `attributs` | dictionnaire texte → texte | valeurs de variante (Couleur : violet) |
| `categorie` | `{ id, nom, parent }` ou nul | |
| `marque` | texte ou nul | |
| `photos` | liste de `{ position 1 à 4, version }` | adresse : `…/produits/:id/photos/:position?v=version` |
| `prixTtc` | entier FCFA ≥ 0 | prix d'une unité, promotion comprise |
| `promotion` | `{ type: pourcentage ou montant, valeur, fin }` ou nul | badge seulement |
| `avis` | `{ moyenne, nombre }` ou nul | affichage prévu à W8 |
| `vente` | `{ titre, description, pointsCles[] }` ou nul | texte publié par le marketing |

Jamais de coût, de marge, de fournisseur ni de quantité.

### Groupe d'articles (calculé)

Un modèle et ses variantes (`parentId`). Une fiche affiche un groupe ; la variante choisie se lit dans `?variante=`. Chaque article du groupe garde son prix, ses photos et sa disponibilité. Un article sans parent ni enfant forme un groupe à lui seul.

### Catégorie

`{ id, nom, parentId }`, deux niveaux. La page d'une catégorie du premier niveau inclut ses sous-catégories.

### Lieu, zone, point relais

- Lieu : `{ id, nom }` (Mall de Douala, Yaoundé), lieux servis en ligne.
- Zone : `{ id, nom, frais, delaiJours }`, frais en FCFA entiers.
- Point relais : `{ id, nom, adresse }`, actifs seulement.

### Disponibilité

`{ produitId, lieux: { [lieuId]: quantité vendable ≥ 0 } }`. Affichée seulement en « disponible » (> 0) ou non ; la quantité borne le panier.

### Devis

`{ fraisLivraison, totalTtc, lignes: [{ produitId, nom, quantite, prixUnitaireTtc, totalTtc }] }`. Toujours calculé par SMARTE. Le total attendu de la commande et de chaque ligne vient du dernier devis affiché.

### Commande

Telle que le client la voit.

| Champ | Règle |
| --- | --- |
| `reference` | `WEB-AAAA-NNNNNN` |
| `statut` | voir les états ci-dessous |
| `moyenPaiement` | `orange_money`, `mtn_momo` ou `a_la_livraison` |
| `expireLe` | fin de la réservation |
| `totalTtc`, `fraisLivraison`, `montantAPayer` | FCFA entiers |
| `lignes` | nom, quantité, prix unitaire TTC, total TTC |
| `colis` | `{ statut, lienSuivi }` ou nul |
| `jeton` | 43 caractères ; seulement dans l'adresse de confirmation et de suivi, jamais gardé par glomari-web |

## État gardé dans le navigateur

| Donnée | Où | Contenu | Durée |
| --- | --- | --- | --- |
| Panier | stockage local, clé `glomari.panier` | `{ version: 1, lignes: [{ produitId, quantite }] }`, 50 lignes au plus, quantités entières de 1 à 10 000 | jusqu'à la commande réussie ou au vidage |
| Référence de tentative | stockage de session, clé `glomari.tentative` | UUID de la tentative de commande en cours | jusqu'à la commande réussie |
| Magasin choisi | cookie fonctionnel `magasin` | identifiant du lieu | 1 an |
| Langue | cookie de next-intl | `fr` ou `en` | selon next-intl |

Aucun prix, nom, téléphone, adresse, jeton ni donnée de paiement n'est gardé dans le navigateur (FR-005, FR-018). Les coordonnées saisies vivent dans le formulaire le temps de la commande.

**Règles du panier** : une ligne par article ; ajouter un article déjà présent augmente sa quantité ; à l'ouverture, les articles absents du catalogue sont retirés avec un message ; la quantité est ramenée au disponible du magasin choisi, avec un message.

## Cache du serveur (Next.js)

| Entrée | Étiquettes | Durée maximale | Invalidée par |
| --- | --- | --- | --- |
| Catalogue complet | `catalogue` | 5 minutes | `catalogue.article_modifie` |
| Instantané de disponibilité (tout le catalogue, lots de 100) | `disponibilite` | 30 secondes | `stock.disponibilite_modifiee`, `catalogue.article_modifie` |
| Zones, lieux, points relais | `zones` | 5 minutes | (pas d'événement : délai seulement) |
| Campagnes ouvertes | `campagnes` | 5 minutes | (délai seulement) |
| Images optimisées | adresse avec version | selon l'optimiseur | nouvelle version de la photo |

Jamais en cache : devis, commande, paiement, suivi.

## Mémoire des événements reçus

Ensemble borné d'identifiants d'événements déjà traités : 10 000 au plus, chacun gardé 24 heures, en mémoire du processus. Sa perte au redémarrage est sans danger : l'invalidation est idempotente.

## États

### Commande (lus dans SMARTE, jamais décidés par glomari-web)

```text
reservee ──(avis de paiement signé reçu par SMARTE)──► payee ──► facturee ──► expediee ──► livree
    ├──(fin de réservation)──► expiree
    └──(annulation dans SMARTE)──► annulee
```

Paiement reçu = `payee`, `facturee`, `expediee` ou `livree`. Pour un paiement à la livraison, la commande reste `reservee` jusqu'à sa confirmation interne.

### Tentative de commande (navigateur)

```text
saisie ──► devis demandé ──► récapitulatif ──► envoi ──► réservée (panier et référence effacés)
                │                                 ├──► prix changé ──► récapitulatif (nouveau total)
                │                                 ├──► stock insuffisant ──► panier (quantité ramenée)
                │                                 ├──► conflit de référence ──► nouvelle référence, récapitulatif
                └──► refus de livraison ou de téléphone ──► saisie
```

Une coupure pendant l'envoi garde la même référence : le renvoi ne crée pas de doublon.

### Attente du paiement (navigateur)

```text
prêt ──(lancer)──► lancé ──(statut lu : payée ou suivant)──► reçu
  │                  ├──(10 minutes sans confirmation)──► délai dépassé (lien de suivi)
  │                  └──(statut lu : expirée ou annulée)──► refusé (refaire la commande)
  └──(paiement impossible ou indisponible)──► refusé ou réessayer
```

Une lecture toutes les 5 secondes, suspendue quand la page est cachée. Aucun état « reçu » sans statut lu dans SMARTE.

### Événement de webhook

```text
reçu ──► signature vérifiée ──► date vérifiée ──► déjà vu ? ── oui ──► 200 doublon
                                                       └── non ──► invalidation ──► 200
```
