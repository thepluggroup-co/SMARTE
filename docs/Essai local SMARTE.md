# Essai local SMARTE

Ouvrir [SMARTE Démonstration](http://127.0.0.1:3100/?organisation=demo) dans le navigateur de ce poste. Le lien remplit le champ Organisation avec `demo`. L’aperçu utilise l’application complète et une base PostgreSQL dédiée, avec des données fictives pour GTA et GLOMARI.

## Lancer ou relancer

Depuis la racine du dépôt, dans PowerShell.

```powershell
npm.cmd run apercu
```

Attendre que le terminal affiche l’adresse, puis ouvrir le lien. Si SMARTE répond déjà, la commande affiche l’adresse de l’instance en cours. Au premier lancement, la commande prépare PostgreSQL, applique les migrations et crée les données de démonstration. Les essais sont conservés sous `.apercu/` pour les lancements suivants. Depuis le terminal qui exécute l’aperçu, `Ctrl+C` l’arrête.

```mermaid
flowchart LR
    A["npm.cmd run apercu"] --> B["PostgreSQL de démonstration"]
    B --> C["SMARTE sur 127.0.0.1:3100"]
    C --> D["Espace GTA"]
    C --> E["Espace GLOMARI"]
```

Node.js 22 ou ultérieur et PostgreSQL 16 sont nécessaires. Sur ce poste, le lanceur détecte PostgreSQL installé dans SmarteBase. Sur un autre poste, utiliser les programmes PostgreSQL présents dans le chemin système, ou renseigner `SMARTE_APERCU_PG_BIN` avec leur dossier `bin`. Le serveur local utilise le port 3100 et PostgreSQL le port 55421.

## Comptes de démonstration

L’organisation est `demo`. Le mot de passe initial de ces quatre comptes fictifs est `Smarte-Demo-3100`.

| Compte | Parcours |
| --- | --- |
| `direction@demo.test` | Accès aux espaces GTA et GLOMARI |
| `formateur@demo.test` | Sessions et appel GTA |
| `magasinier@demo.test` | Achats et stocks GLOMARI |
| `service.client@demo.test` | Tickets et suivi client GLOMARI |

### Premiers parcours à essayer

1. Avec le compte Direction, passer de GTA à GLOMARI avec le sélecteur d’espace. Comparer les deux tableaux de bord, puis ouvrir deux modules successivement pour voir le menu repliable.
2. Dans **Ventes et marketing → Commandes en ligne**, ouvrir la commande Démo Akwa. Puis consulter **Précommandes** pour retrouver l’arrivage de robots pâtissiers.
3. Dans **Achats et logistique → Stocks**, comparer les deux magasins préchargés. Ouvrir le bon de commande depuis **Achats**.
4. Dans GTA, ouvrir **Formation et scolarité → Formations**. Ouvrir la session `ECOM-DLA`, saisir l’appel et vérifier le retour à la liste.
5. Refaire une partie du parcours avec les comptes Formateur, Magasinier ou Service client. Le menu et les actions disponibles varient selon le rôle.

## État des travaux

Ce relevé s’appuie sur le cahier des charges, les lots du dépôt et les demandes de refonte de la conversation.

| Périmètre | État documenté |
| --- | --- |
| Socle et canal de vente | Lieux, catalogue, stock, commandes et traitement interne disponibles. La recette manuelle T032 du canal de vente reste ouverte. [Lot canal de vente](../specs/001-glomari-plateforme-commerce/tasks.md) |
| Paiement, précommandes et achats | Tâches des spécifications 002 à 004 cochées. Le paiement est simulé dans l’aperçu. |
| Messages, comptes clients et Care | Tâches des spécifications 005 à 007 cochées. Les messages et paiements de démonstration utilisent des prestataires factices. La recette Care avec une IA réelle et les écrans de la Marketplace dans le dépôt `glomari-web` figurent dans le suivi projet. [Suivi projet](../CLAUDE.md) |
| Interface GTA et GLOMARI | Navigation par service, bandeau GLOMARI et tableaux de bord avec accès rapides. Les vérifications de toutes les variantes GTA et GLOMARI et la recette utilisateurs restent ouvertes sous T021, T026 et T036. [Tâches de la refonte](../specs/008-refonte-interface-smarte/tasks.md) |
| Phases d’expansion | Les lots Réseau et indicateurs de phase 2, puis Innovation, ont leur feuille de route dans la fiche d’ajustement. [Feuille de route](<Fiche technique d ajustement GLOMARI.md>) |

Pour demander un ajustement, indiquer l’espace, le rôle, l’écran, le résultat attendu et ce qui est apparu. Une capture suffit pour une remarque visuelle.
