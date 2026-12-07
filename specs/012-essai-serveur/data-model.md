# Modèle de données : essai privé de SMARTE sur un serveur

**Aucune nouvelle table, aucune migration.** Les entités de la [spécification](spec.md) sont des fichiers, des réglages ou des lignes de tables existantes.

| Entité de la spécification | Où elle vit | Champs | Règles |
| --- | --- | --- | --- |
| Serveur d'essai | Fiche du serveur, gardée hors du dépôt | `hébergeur` (OVHcloud), `centre de données`, `taille`, `sous-domaine`, `commit` (de `main`, installé), `date d'installation` | Une seule instance de l'application. Fuseau du système `Africa/Douala`. |
| Compte de recette | Tables existantes `utilisateurs` et rôles par entité | `nom`, `e-mail`, `rôle`, `branche`, `double authentification` | Créé par le super administrateur depuis l'écran des accès. Mot de passe saisi sur le serveur, jamais transmis. Aucun compte de GTA n'a de droit sur le stock. Double authentification obligatoire pour le super administrateur. |
| Sauvegarde | Fichiers de `sauvegardes/` et du stockage objet | `horodatage` (`AAAAMMJJHHMM`), `type` (`erp`, `medias` ou `comptes`), `taille`, `présence hors serveur` | Toujours chiffrée par `age` avec la clé publique. 14 jours sur place, 30 jours hors serveur. `taille` jamais nulle. |
| Comptes de contrôle | Fichier `comptesAAAAMMJJHHMM.txt.age` | `table` (liste de [configuration.md](contracts/configuration.md)), `nombre` (entier positif ou nul) | Une ligne `table;nombre` par table, triée par nom. Pris avant et après le `pg_dump` : égaux, ils valent pour son instantané ; sinon la sauvegarde recommence, trois fois au plus. Une restauration est conforme si chaque nombre est égal. |
| Résultat de recette | Feuille de recette des testeurs (`docs/Feuille de recette SMARTE.xlsx`, hors Git) | `parcours`, `testeur`, `date`, `verdict` (réussi, échec ou bloqué), `anomalie`, `demande de fusion` | Ne pas écraser la feuille ; ajouter les lignes du serveur d'essai. |
| Paiement factice simulé | Tables existantes `paiements_en_ligne`, `avis_paiement`, `journal_audit` | `paiement`, `verdict` (`reussi` ou `echoue`), `auteur`, `date` | Statut `lance` → `reussi` ou `echoue` par la route d'avis. Avis tracé dans `avis_paiement`, acte au journal sous `paiement.essai`. |
| Porte d'essai | Cookie `smarte_essai`, sans stockage côté serveur | `expiration` (secondes Unix, 30 jours après l'entrée), `signature` (HMAC-SHA256 en hexadécimal) | Signature calculée avec `cleSecrets` et l'empreinte de l'identifiant commun. Voir [routes.md](contracts/routes.md). |

## Transitions

### Paiement factice simulé

```text
lance ──(essai : reussi)──► reussi ──► facture émise, stock sorti, colis (ou acompte validé)
lance ──(essai : echoue)──► echoue
reussi | echoue | a_rembourser ──(essai)──► refusé : 409 paiement_deja_traite
```

Le cas « payé après expiration ou annulation » donne `a_rembourser`, comme avec un vrai prestataire : la route d'avis décide, pas l'outil d'essai.

### Sauvegarde

```text
comptes écrits → base chiffrée → médias chiffrés → copie hors serveur → purge → battement « succès »
chaque étape en échec → battement « échec », code de sortie non nul, purge non faite
```
