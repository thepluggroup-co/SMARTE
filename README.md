# Smarte Solutions

ERP SaaS du Groupe Smart Global Concepts : système de gestion intégré, modulaire et multi locataire pour GLOMARI, GTA et les activités du groupe.
La référence fonctionnelle est le cahier des charges version 3.0 du 2 novembre 2026.
Les choix techniques sont expliqués dans [le dossier d'architecture](<docs/Dossier d architecture.md>).

**État actuel :** socle et module Formations, avec des écrans provisoires. Ce code n'a pas encore été relu par le responsable technique ni soumis à une revue de sécurité.

## Démarrer en local

Pour essayer les deux espaces avec des données fictives sur ce poste Windows, lancer `npm.cmd run apercu` puis ouvrir [SMARTE Démonstration](http://127.0.0.1:3100/?organisation=demo). [Comptes et parcours de démonstration](<docs/Essai local SMARTE.md>)

Le [guide historique du pilote Bagisto](<docs/GLOMARI et SMARTE en local.md>) documente les essais de l’ancienne intégration GLOMARI.

Pour lancer les vitrines connectées et la redirection des anciennes adresses GLOMARI, exécuter `npm.cmd run apercu:vitrines`. Cette commande réutilise la base GLOMARI de démonstration. Les anciennes adresses répondent sur le port 3103 et les vitrines sur le port 3104.

Les vitrines publiques sont accessibles dans SMARTE sous `/marketplaces/glomari.html` et `/marketplaces/gta.html`. Elles utilisent l’organisation réglée par `ERP_ORGANISATION_VITRINES`. Les liens des écrans Boutique en ligne et Pédagogie transmettent l’identifiant de l’organisation courante. Pour revoir les catalogues illustratifs, ajouter `?apercu=1`.

- **GLOMARI** affiche le catalogue, les prix TTC, les photos et le stock du canal de vente. Le panier, la remise, le paiement et le suivi se font dans la même vitrine, via les routes publiques de SMARTE. [Ouvrir la vitrine GLOMARI de démonstration](http://127.0.0.1:3104/marketplaces/glomari.html)
- **GTA** affiche les cours en ligne publiés et mis en boutique dans le module Pédagogie. Une demande publique crée une opportunité dans le suivi commercial de GTA. L’équipe confirme l’inscription, le paiement le cas échéant et l’accès au cours. [Ouvrir l’aperçu GTA](http://127.0.0.1:3104/marketplaces/gta.html)

Prérequis : Node.js 22 et Docker.

```bash
npm ci
cp .env.example .env      # puis remplacer les mots de passe
docker compose up -d
npm run migrer
npm run provisionner:sgc  # crée le groupe SGC et son administrateur
npm run dev               # puis ouvrir http://localhost:3000
```

## Vérifier

```bash
npm run verifier-types
TEST_ADMIN_URL=postgres://postgres:postgres@localhost:5432/postgres npm test
```

Les tests utilisent une vraie base PostgreSQL et recréent la base `erp_test` à chaque lancement.

## Règles à respecter

- GTA gère les formations et GLOMARI les stocks. Un droit ne vaut que si le module de l'entité est actif, et le domaine de l'entité interdit d'activer le module de l'autre branche.
- Seul le super administrateur, sur toute l'organisation, donne et retire les accès.
- Toute nouvelle table de client porte `organisation_id`, active le cloisonnement et utilise des clés étrangères composites.
- L'application se connecte toujours avec le compte `erp_app`, jamais avec le compte d'administration.
- Toute requête authentifiée passe par `protege()`.
- Aucun secret dans le dépôt. Les comptes, clés et domaines restent au nom de SGC.
