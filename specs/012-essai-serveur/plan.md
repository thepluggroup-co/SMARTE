# Plan de mise en œuvre : essai privé de SMARTE sur un serveur

**Branche** — `012-essai-serveur` | **Date** — 5 décembre 2026 | **Spécification** — [spec.md](spec.md)

## Résumé

Installer SMARTE sur un VPS OVHcloud en France avec la composition Docker déjà prévue (base, application, Caddy), puis prouver ce qui n'a jamais été essayé : l'image, le HTTPS, les tâches planifiées, les sauvegardes et leur restauration. L'accès est réservé aux testeurs par une porte d'essai dans SMARTE : un identifiant commun dépose un cookie signé. L'authentification HTTP de base de Caddy est écartée, car elle entrerait en conflit avec l'en-tête `Authorization: Bearer` de l'application.

Peu de code s'ajoute : la porte d'essai, la mention d'essai, l'outil qui simule un paiement factice par le circuit d'avis signé, et le garde-fou qui interdit les prestataires factices hors essai. Le reste est de la configuration, des scripts, le guide et le contrôle GitHub. Il n'y a **aucune migration, aucune nouvelle table et aucune dépendance npm**. Décisions détaillées : [research.md](research.md).

## Contexte technique

| Élément | Valeur |
| --- | --- |
| Langage | TypeScript (Node 22, exécuté par `tsx`), shell POSIX pour les scripts du serveur, `Caddyfile` |
| Dépendances | Existantes : Fastify 5, `@fastify/static`, `@fastify/rate-limit`, `@fastify/helmet`. Sur le serveur : Docker Engine et Compose v2, `age`, `rclone`, `ufw` (paquets Ubuntu ou dépôt officiel de Docker) |
| Stockage | PostgreSQL 16 (volume `donnees`), médias (volume `medias`), `sauvegardes/` sur le serveur, stockage objet OVHcloud dans une autre région |
| Tests | Vitest avec le rôle restreint (`TEST_ADMIN_URL=… npm test`) pour la porte, l'environnement, la simulation et le garde-fou. Contrôle GitHub : construction de l'image, `docker compose config`, `caddy validate`, `shellcheck`. Sur le serveur : [quickstart.md](quickstart.md) |
| Plateforme | VPS OVHcloud en France, Ubuntu Server 24.04 LTS, au moins 2 vCPU, 4 Go de mémoire et 40 Go de disque |
| Type | Monolithe web existant et son exploitation |
| Performance | Page de connexion en moins de 3 s sur 4G depuis Douala ; disponibilité d'au moins 99 % de 7 h à 21 h |
| Contraintes | Une seule instance de l'application ; données fictives seulement ; aucun mot de passe transmis ; prestataires factices seulement sur un serveur déclaré d'essai |
| Ampleur | Une dizaine de testeurs, 4 semaines, base de moins de 1 Go, médias de quelques Go |

## Vérification des règles du projet

`.specify/memory/constitution.md` n'est pas rempli : les règles sont celles de `CLAUDE.md`.

| Règle de CLAUDE.md | Application dans ce plan | Statut |
| --- | --- | --- |
| GTA sans stock, GLOMARI pour les stocks, branches séparées | Aucun changement métier ; E2 vérifie qu'un compte de GTA n'atteint pas le stock | Respectée |
| Seul le super administrateur accède à tout et donne les accès | Il crée les comptes de recette depuis l'écran des accès ; le script de données ne crée aucun compte | Respectée |
| Titres et fichiers sans tiret ni tiret bas | `src/porteessai.ts`, `scripts/donneesessai.ts`, `scripts/donneesfictives.ts`, `scripts/restauration.sh`, `scripts/comptescontrole.sql`, `public/maintenance.html`, `tests/porteessai.test.ts`. Le dossier `specs/012-essai-serveur` suit le format imposé par l'outil de spécification | Respectée |
| Comptabilité, paie et DSF : pas un expert agréé | Rappel dans la spécification ; rien de comptable ne change | Respectée |
| Ne jamais demander de mot de passe | Identifiant commun, mots de passe, clés et identifiants de stockage saisis sur le serveur par le responsable technique ou chaque testeur | Respectée |
| Ne jamais modifier une migration appliquée | Aucune migration | Respectée |
| Toute nouvelle table : RLS forcée, `cloison`, droits `erp_app` | Aucune nouvelle table | Sans objet |
| Tout droit vérifié côté serveur | La simulation exige `entites.gerer` sur la branche dans la route ; les boutons de l'écran n'en dispensent pas | Respectée |
| Tout code d'erreur a son message dans `MESSAGES` | `porte_essai`, `paiement_deja_traite` ajoutés ([routes.md](contracts/routes.md)) | Respectée |
| Une sortie d'argent exige `tresorerie.gerer` | La simulation ne fait qu'un encaissement fictif par la route d'avis ; les remboursements ne changent pas | Respectée |
| Paiements, factures et billets figés par déclencheurs | Inchangés ; la simulation passe par la route d'avis existante | Respectée |
| Branche, demande de fusion, contrôles GitHub au vert | Branche `012-essai-serveur` ; le contrôle gagne la construction de l'image | Respectée |
| Tester avec le rôle restreint | Les nouveaux tests tournent avec `erp_proprio` sans super utilisateur, comme le contrôle GitHub | Respectée |

Revue après la conception : aucune entorse. Le tableau « Suivi de la complexité » reste vide.

## Lots d'exécution

| Lot | Contenu | Qui | Histoires |
| --- | --- | --- | --- |
| A. Dans le dépôt | Porte d'essai et ses tests ; `GET /environnement` et bandeau ; garde-fou des prestataires factices ; route et boutons de simulation du paiement ; réglages transmis, image unique `smarte/application:courante`, `ACME_EMAIL`, page de maintenance ; `sauvegarde.sh` chiffrée et copiée, `restauration.sh`, `comptescontrole.sql` ; extraction de `donneesfictives.ts` et `donneesessai.ts` ; contrôle GitHub de l'image ; guide de mise en ligne mis à jour (sans Bagisto ni glomari-web). Une demande de fusion par parcours ou paire de parcours (voir [tasks.md](tasks.md), « Livraison par parcours »), chacune avec le contrôle au vert | Développeur, avec Claude | US1 à US6 (préparation) |
| B. Commandes et comptes | Commander le VPS et le stockage objet chez OVHcloud ; créer le sous-domaine ; ouvrir les comptes de surveillance et d'IA (plafond de dépense) ; créer la clé `age` | Direction (paiement), responsable technique | US1, US2, US5 |
| C. Installation | Durcir le serveur, installer Docker, suivre le guide, peupler les données fictives, créer les comptes de recette, régler la surveillance et le `cron` | Responsable technique, sur le serveur | US1, US2, US3 |
| D. Preuves techniques | Vérifications E1 à E6 et E9 de [quickstart.md](quickstart.md) : accès, réseau, tâches, sept nuits de sauvegarde, restauration, paiement simulé, mise à jour et retour arrière | Responsable technique | US1, US2, US3, US6 |
| E. Recette | Parcours E7, assistant Care avec l'IA réelle E8, disponibilité et vitesse E10, puis bilan de fin d'essai | Testeurs, équipe Care, responsable technique | US4, US5 |

Le lot A peut commencer tout de suite. Le lot B peut se faire en même temps, car il ne dépend pas du code. Les lots C, D et E suivent dans l'ordre.

## Structure du projet

### Documentation de la fonctionnalité

```text
specs/012-essai-serveur/
├── spec.md                  # Spécification
├── plan.md                  # Ce plan
├── research.md              # Phase 0 : décisions
├── data-model.md            # Phase 1 : aucune table, artefacts
├── quickstart.md            # Phase 1 : vérifications E1 à E10
├── contracts/
│   ├── routes.md            # Porte d'essai, environnement, simulation du paiement
│   └── configuration.md     # Variables, scripts, services externes
├── checklists/
│   └── requirements.md      # Qualité de la spécification
└── tasks.md                 # Phase 2 : /speckit-tasks (pas encore créé)
```

### Fichiers du dépôt touchés

```text
src/
├── porteessai.ts            # Nouveau : filtre, page et cookie de la porte d'essai
├── serveur.ts               # Enregistre la porte en premier ; GET /environnement ; X-Robots-Tag
├── index.ts                 # ERP_ENVIRONNEMENT, ERP_ESSAI_PORTE ; garde-fou des prestataires factices
└── paiementenligne.ts       # POST /paiements-en-ligne/:id/essai

public/
├── app.js                   # Bandeau d'essai ; MESSAGES porte_essai et paiement_deja_traite
├── canalenligne.js          # Boutons « Confirmer (essai) » et « Refuser (essai) »
├── maintenance.html         # Nouveau : page servie par Caddy pendant un redémarrage
└── sw.js                    # Nouvelle version du cache (app.js change)

scripts/
├── sauvegarde.sh            # Chiffrement age, copie rclone, disque, comptes, battement
├── restauration.sh          # Nouveau : restauration dans erp_restauration et comparaison
├── comptescontrole.sql      # Nouveau : comptes de contrôle
├── donneesfictives.ts       # Nouveau : données métier extraites de apercu.ts
├── donneesessai.ts          # Nouveau : peuplement du serveur d'essai, sans compte
└── apercu.ts                # Utilise donneesfictives.ts

tests/
├── porteessai.test.ts       # Nouveau : exemptions, cookie, redirection, débit, retour local
└── (fichier des paiements en ligne)  # Simulation : droit, statut, factice absent, circuit d'avis

Caddyfile                    # email ACME, handle_errors 502 503
docker-compose.production.yml  # Image unique, réglages transmis, ACME_EMAIL, page de maintenance
.env.production.exemple      # Nouvelles variables
.github/workflows/verification.yml  # Construction de l'image et validation de la configuration
docs/Guide de mise en ligne.md      # Serveur OVHcloud, porte, sauvegardes, restauration, mise à jour, sans Bagisto
```

**Choix de structure** — Monolithe existant : un module serveur de plus (`src/porteessai.ts`), comme les autres modules de `src/`. Les scripts d'exploitation restent dans `scripts/`, à côté de `sauvegarde.sh`.

## Risques et points d'attention

| Risque | Parade |
| --- | --- |
| Les demandes n° 21 et n° 22 changent aussi la version du cache de `public/sw.js` (v26) | Prendre la version libre suivante au moment de la fusion |
| La vitrine (n° 22) n'est pas fusionnée à l'installation | Elle arrive par une mise à jour (E9) ; son bandeau d'essai s'ajoute à ce moment |
| Sur iPhone, l'application installée garde ses propres cookies | L'identifiant se saisit une fois de plus dans l'application installée ; noté dans le guide (E2) |
| Après un redémarrage, la boucle horaire attend une heure | Accepté pour l'essai ; un calcul de nuit peut avoir jusqu'à une heure de retard (R7) |
| Formules gratuites de surveillance et prix OVHcloud changeants | À vérifier à l'inscription et à la commande |
| Perte de la clé privée `age` ou de `ERP_CLE_SECRETS` | Chacune gardée en deux lieux hors du serveur, vérifié avant la première nuit |
| La demande n° 20 (hébergement de glomari-web) reste ouverte | Sans objet depuis le 5 décembre 2026 ; à fermer sur décision de la direction, son idée de contrôle est reprise (R11) |

## Suivi de la complexité

Aucune entorse aux règles du projet.
