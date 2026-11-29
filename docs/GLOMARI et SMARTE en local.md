# GLOMARI et SMARTE en local

| Application | URL locale | Base |
| --- | --- | --- |
| GLOMARI | [Boutique](http://127.0.0.1:3102) · [Administration](http://127.0.0.1:3102/admin/login) | PostgreSQL 16.15, base `glomari`, port 55423 |
| SMARTE pour GLOMARI | [ERP de démonstration](http://127.0.0.1:3101/?organisation=demo) | PostgreSQL 16.15, cluster de démonstration dédié, port 55424 |

La base de démonstration ordinaire de SMARTE reste accessible sur le port 3100. La boutique utilise Bagisto v2.5.1 au commit `b740b83719bd698c93a07c4bc1c1f21f2cc169f1`, Laravel 13, PHP 8.4.28 et Composer 2.11.3. Le dépôt SMARTE était sur `008-refonte-interface-smarte` au commit `b3d5d73` au démarrage. Les adaptations Bagisto se trouvent dans `integrations/glomari`. Le seul raccord dans le clone est l’inscription du fournisseur d’extension Laravel dans `bootstrap/providers.php`. Les fichiers et bases d’exécution sont dans `.glomari-local`, ignoré par Git. [Version Bagisto](https://github.com/bagisto/bagisto/releases/tag/v2.5.1)

## Relancer depuis CMD

Ouvrir CMD à la racine du dépôt. Dans une première fenêtre, démarrer l’ERP de démonstration.

```bat
set "SMARTE_APERCU_GLOMARI=1"
npm.cmd run apercu
```

Dans une deuxième fenêtre, démarrer GLOMARI.

```bat
cd /d "C:\Users\anaky\SMARTE CLONE 01\SMARTE\.glomari-local\glomari"
"%LOCALAPPDATA%\SmarteBase\pgsql\bin\pg_ctl.exe" -D "..\postgres" status || "%LOCALAPPDATA%\SmarteBase\pgsql\bin\pg_ctl.exe" -D "..\postgres" -l "..\postgres\postgres.log" -o "-h 127.0.0.1 -p 55423" -w start
..\runtime\php\php.exe artisan serve --host=127.0.0.1 --port=3102 --tries=1
```

Dans une troisième fenêtre, lancer le planificateur de la boutique. Il transmet les demandes toutes les dix secondes et actualise le catalogue toutes les minutes.

```bat
cd /d "C:\Users\anaky\SMARTE CLONE 01\SMARTE\.glomari-local\glomari"
..\runtime\php\php.exe artisan schedule:work
```

L’organisation SMARTE est `demo`. Utiliser `direction@demo.test` et `Smarte-Demo-3100`. Le compte d’administration Bagisto de l’installation locale est `admin@example.com` et son mot de passe fictif est `admin123`. L’achat se fait aussi en invité avec une adresse et un téléphone fictifs. Choisir **Retrait en magasin**, puis **Paiement au retrait**. Dans SMARTE, ouvrir **Ventes et marketing → Commandes en ligne**, puis la commande et **Encaisser et remettre**. Recharger le suivi signé dans GLOMARI pour voir l’état de la commande.

## Installer dans une nouvelle base de développement

1. Installer Node.js 22 ou supérieur et lancer `npm ci` côté SMARTE. Le script d’aperçu utilise PostgreSQL 16 dans le `PATH`, une installation portable locale ou le répertoire `SMARTE_APERCU_PG_BIN`.
2. Télécharger [PHP 8.4 Windows x64 NTS](https://www.php.net/downloads.php?os=windows&version=8.4) et [Composer 2.11.3](https://getcomposer.org/download/). Vérifier leurs SHA-256 avant extraction. Sur ce poste, `.glomari-local/runtime/php` contient PHP et `.glomari-local/runtime/composer.phar` contient Composer. Activer `curl`, `fileinfo`, `gd`, `intl`, `mbstring`, `openssl`, `pdo_mysql`, `pdo_pgsql`, `pgsql` et `zip`. Le manifeste de Bagisto exige aussi `pdo_mysql` même si le projet utilise PostgreSQL.
3. Cloner avec `git clone --depth 1 --branch v2.5.1 https://github.com/bagisto/bagisto.git .glomari-local/glomari`. Dans le clone, lancer `..\runtime\php\php.exe ..\runtime\composer.phar install --no-interaction --prefer-dist --no-progress`. Le tag contient les ressources compilées dans `public/themes`. Sur ce poste, la commande réutilise ces fichiers.
4. Créer la base PostgreSQL vide `glomari` et un rôle qui en est propriétaire. Copier le `.env.example` de Bagisto vers son `.env`, puis renseigner `DB_CONNECTION=pgsql`, `DB_HOST=127.0.0.1`, `DB_PORT`, `DB_DATABASE=glomari`, `DB_USERNAME` et `DB_PASSWORD`. Définir `APP_NAME=GLOMARI`, `APP_ENV=local`, `APP_DEBUG=false`, `APP_URL=http://127.0.0.1:3102`, `APP_TIMEZONE=Africa/Douala`, `APP_LOCALE=fr`, `APP_CURRENCY=XAF`, `SESSION_ENCRYPT=true` et `MAIL_MAILER=log`. Les e-mails fictifs sont capturés dans `storage/logs`. Le mode de travail Bagisto reste `QUEUE_CONNECTION=sync`. Le planificateur s’occupe de la table des transmissions.
5. Sur cette **nouvelle base vide**, lancer `..\runtime\php\php.exe artisan bagisto:install --no-interaction`. L’installateur génère la clé, migre, initialise la boutique et lie le stockage. Pour une base existante, employer `artisan migrate`.
6. Démarrer la copie SMARTE pour GLOMARI, puis depuis la racine SMARTE exécuter `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/glomari-extension.ps1 -ConnecterDemo`. Le script copie les ressources et lit la configuration privée de l’ERP local. Avec un ERP de développement différent, renseigner les quatre paramètres de [l’exemple d’environnement](../integrations/glomari/.env.example) et configurer `ERP_GLOMARI_ORGANISATION` et `ERP_GLOMARI_JETON` du côté ERP.
7. Dans le clone Bagisto, lancer successivement `artisan migrate`, `artisan glomari:configurer-demo` et `artisan glomari:catalogue` avec le PHP local. Le logo se modifie dans le canal Bagisto. L’accueil et le carrousel se modifient dans Apparence. Le style se trouve dans `integrations/glomari/public/glomari/boutique.css`. Le script copie le PNG du logo GLOMARI et le JPEG de fond fournis.

## Contrats du premier parcours

| Flux | Entrée | Décision et résultat |
| --- | --- | --- |
| Catalogue | `GET /marketplace/:org/catalogue` | Route publique. L’UUID ERP identifie le produit, la variante et la catégorie. Bagisto reprend le SKU unique, le titre, le texte publié, le TTC unitaire, le classement à deux niveaux et les attributs visibles des variantes. Chaque variante ERP est un produit Bagisto distinct. La présentation et les médias additionnels se gèrent dans Bagisto. Désactivation locale à partir d’un inventaire ERP complet, borné à 2 000 articles dans l’API actuelle. |
| Disponibilité | `GET /marketplace/:org/disponibilite?produits=…` | Lots de 100 UUID. L’ERP calcule physique moins réservé et avarié. L’intégration lit le lieu sélectionné et l’inventaire Bagisto tient compte des commandes locales en attente. |
| Devis avant validation | `POST /marketplace/:org/commandes` avec `glomari: {version: 1, devise: "XAF", devis: true}` | Jeton Bearer de l’organisation. Le client fournit le lieu, le mode de remise, les coordonnées et les lignes avec quantité entière. Retour 200 avec TTC par ligne, livraison et total calculés par l’ERP. Un prix modifié invite le client à revoir le panier. |
| Commande | Même route avec `glomari: {version: 1, devise: "XAF", reference: "<UUID>", totalAttenduTtc: 46000}` et `totalAttenduTtc` sur chaque ligne | Le crochet Bagisto `checkout.order.save.after` enregistre le message chiffré dans la transaction de la commande. L’ERP verrouille la référence et les produits, vérifie les montants puis réserve. Réponse 201 initiale et au rejeu identique. Une modification du corps avec le même UUID donne 409. Les erreurs 400, 403, 404 et 409 demandent une vérification. Une indisponibilité, 429 ou 5xx retente après 5 secondes, avec doublement jusqu’à 10 minutes. |
| Retrait | `POST /commandes-web/:id/remettre` avec `{montant: 46000}` | Permissions de gestion et d’encaissement de la branche. Le total doit correspondre à la commande. Une transaction produit un règlement en espèces, une facture et une sortie de stock. Un rejeu renvoie la même facture. |
| Suivi | `GET /marketplace/:org/commandes/:reference?jeton=…` | Jeton de suivi distinct, chiffré côté Bagisto. Le client visite un lien signé GLOMARI depuis sa confirmation ou son compte. Avant transmission, la commande attend sa confirmation. Après transmission, le suivi charge l’état ERP et conserve le dernier état connu en cas d’indisponibilité. |
| Rapprochement | `GET /marketplace/:org/commandes/glomari?apres=…` | Bearer de service. Pages de 250 paires référence GLOMARI et référence SMARTE, sans coordonnées clients. `artisan glomari:rapprocher` signale les commandes absentes ou orphelines et les différences de stock. |

Le XAF est un entier de bout en bout. Le TTC exact qui a servi à la commande et les détails HT, taxe et livraison sont conservés par SMARTE. Le compte client authentifié et l’adresse de facturation sont gérés par Bagisto. SMARTE connaît la fiche de retrait via le téléphone de la branche et le nom. Le retrait transmet ces deux champs. Les coordonnées supplémentaires restent dans Bagisto. Les règles de taxes et promotions appartiennent à l’ERP. Les tarifs par quantités doivent correspondre au devis ERP pour permettre la confirmation.

## Exploitation et vérification

- `artisan glomari:etat` affiche les références, la dernière erreur et les tentatives. Passer une des références pour retrouver une commande précise.
- `artisan glomari:rejouer <référence GLOMARI>` remet en file une demande à vérifier ou en attente. Conserver la référence et le corps d’origine. Si l’accord du client est nécessaire pour un nouveau prix, annuler la demande par le circuit métier et faire confirmer un nouveau panier.
- `artisan glomari:transmettre` exécute un passage immédiat. `artisan glomari:catalogue` rafraîchit le stock et le prix. `artisan glomari:rapprocher` procède en lecture seule.
- Depuis SMARTE, `node scripts/glomari-essai.ts --terminer` traverse le catalogue public, la fiche, le panier, l’adresse, le retrait, le paiement fictif à la remise, le suivi puis le règlement dans SMARTE. Attendre que les transmissions précédentes aient abouti et arrêter momentanément le planificateur pour ce test qui pilote ses propres passages. La variante `--hors-ligne` couvre l’enregistrement avec l’ERP arrêté. La variante `--prix-modifie` vérifie le nouveau montant et restaure le prix fictif. Le lien signé du dernier achat est dans `.glomari-local/dernier-suivi.txt`.
- Pour la non-régression, lancer `npm.cmd run verifier-types`. Dans PowerShell, pour utiliser le PostgreSQL local dédié, charger son URL privée avec `$env:TEST_ADMIN_URL=(Get-Content -Raw .glomari-local/postgres-admin.json | ConvertFrom-Json).adminUrl`. Lancer ensuite `npm.cmd test -- tests/commandesglomari.test.ts tests/canalcatalogue.test.ts tests/canalcommandes.test.ts tests/canalgestion.test.ts tests/canalexpiration.test.ts tests/paiementvente.test.ts`. Le lanceur recrée la base `erp_test`. Il teste les références rejouées, le dernier article concurrent, la modification de prix, l’annulation et la sortie physique unique.

## Matrice des modules SMARTE

Les fichiers sont sous `src`. Les identifiants et déclencheurs ci-dessous désignent les modèles existants ou les points de raccord à évaluer. La colonne de vérification indique le test attendu pour les flux suivants.

| Service et fichiers | Données et propriétaire | Échange, déclencheur et identifiant | Échec et vérification |
| --- | --- | --- | --- |
| Catalogue et médias · `articles.ts`, `fichesvente.ts`, `images.ts`, `catalogue.ts`, `manifestations.ts` | SMARTE pour l’article, sa catégorie, ses variantes et le texte publié. Bagisto pour la présentation et les médias ajoutés en boutique. | SMARTE → GLOMARI. Lecture planifiée, UUID article et catégorie, et SKU. La variante garde son prix et son stock propres. Les photos ERP restent à importer. | Collision SKU signalée, la correspondance existante est conservée. Classement Maison → Cuisine et variante violette testés localement. |
| Prix et taxes · `commerce.ts`, `facturation.ts`, `fiscalite.ts` | Prix TTC, promotions, paliers, taxes en XAF sous autorité SMARTE. | SMARTE → GLOMARI, lecture catalogue et devis au panier. Instantané sur commande. | 409 si le total a changé. Vérifier les paliers, les remises, le cumul de taxe et la conservation du prix de la facture. |
| Stocks et entrepôts · `stocks.ts`, `magasins.ts`, `entrepots.ts`, `depotvente.ts`, `couverture.ts` | Stock par lieu, réservations, avaries, mouvements SMARTE. | SMARTE → GLOMARI, via disponibilité. La remise déclenche la sortie physique, UUID lieu et produit, référence de facture. | Concurrence et rupture traitées par l’ERP. Tester deux lieux et le réapprovisionnement. |
| Clients et compte · `tiers.ts`, `comptesclients.ts`, `relation.ts` | Authentification et adresse de checkout dans Bagisto, client métier et téléphone dans SMARTE. | GLOMARI → SMARTE à la commande. Téléphone normalisé et branche. | Refus du téléphone invalide, pas de rapprochement GTA. Tester un client revenant avec le même numéro. |
| Commandes et caisse · `canalenligne.ts`, `caisse.ts`, `mall.ts`, `precommandes.ts`, `acomptes.ts` | Bagisto enregistre la demande. SMARTE réserve et traite. Caisse et précommandes restent dans leur circuit ERP. | GLOMARI → SMARTE par l’UUID d’origine. SMARTE → GLOMARI par le jeton de suivi. | Rejeu et attente de réponse tracés. Vérifier un acompte et un solde en dehors de ce premier parcours. |
| Paiements et finance · `paiementenligne.ts`, `tresorerie.ts`, `recouvrement.ts`, `comptabilite.ts`, `plan_comptable.ts`, `etats.ts` | ERP responsable du règlement, de la facture émise et des écritures. | Encaissement au retrait depuis SMARTE. Relier référence WEB, facture, reçu. Les avis Mobile Money signés sont déjà gérés dans l’ERP. | Refuser les montants différents. Vérifier le rapprochement du portefeuille, la politique de remboursement et les écritures comptables. |
| Expédition et réception · `pilotage.ts`, `logistique.ts`, `magasins.ts` | SMARTE gère zones, relais, colis et étapes. | Suivi lu depuis SMARTE. UUID colis, référence WEB. Le premier lot sélectionne le retrait en magasin. | Tester les adresses non desservies, l’expédition et la remise avec code. |
| SAV · `retours.ts`, `relation.ts`, `care.ts`, `avis.ts`, `messages.ts`, `studio.ts` | Tickets, retours, avoirs, avis et messages métier dans SMARTE. | Flux à raccorder sur référence de commande, tiers et facture. | Vérifier retour partiel, relivraison, remboursement, suppression des données et permission de consultation. |
| Achats et fournisseurs · `achats.ts`, `fournisseurs.ts`, `entrepots.ts` | Bons, réception et coûts côté ERP. | Impact indirect via l’entrée de stock SMARTE qui actualise la disponibilité. | Vérifier la réception partielle puis l’augmentation en boutique, sans exposition du coût. |
| Prospection, marketing et événements · `prospection.ts`, `manifestations.ts`, `impact.ts`, `fiches.ts` | Prospects et événements métier dans SMARTE, bannières et catalogue de présentation dans Bagisto. | Aucun flux requis pour le retrait. Affiliation et attribution à concevoir après validation métier. | Vérifier l’attribution à une campagne et le cloisonnement. |
| Direction, rapports et automatisations · `controle.ts`, `rapports.ts`, `indicateurs.ts`, `tableau.ts`, `automatisation.ts`, `finitions.ts` | Indicateurs de vente et journal métier dans SMARTE, santé de la transmission dans GLOMARI. | Projection sur les écritures de vente et agrégats ERP. Référence WEB et facture. | Vérifier une seule vente dans les rapports après rejeu. |
| RH, tâches, documents · `rh.ts`, `portail_rh.ts`, `paie.ts`, `documents.ts`, `performance.ts`, `okr.ts` | Données internes SMARTE. | Accès interne aux fonctions métier selon rôle. | Vérifier les rôles GLOMARI et l’absence de données RH dans les réponses commerce. |
| GTA, formation et IP2EL · `formations.ts`, `apprentissage.ts`, `pedagogie.ts`, `scolarite.ts`, `universite.ts`, `coaching.ts` | Inscriptions, cours, certificats et scolarité dans SMARTE. | Circuit indépendant de la vente GLOMARI. | Vérifier qu’un produit ou un client GTA ne remonte pas dans la boutique. |
| Socle et accès · `socle.ts`, `base.ts`, `permissions.ts`, `securite.ts`, `provisionnement.ts`, `serveur.ts`, `migrations.ts`, `index.ts` | Organisation, utilisateurs, droits et journal ERP. | Accès de service limité à l’organisation configurée. Transactions RLS, jeton Bearer et jeton de suivi séparés. | 403 pour un jeton ou une organisation différente. Vérifier l’isolation des rôles et la reprise après redémarrage. |

Les prochains raccords portent sur les photos, le choix des variantes sur une même fiche, la livraison, le paiement en ligne de test, les retours et les remboursements. Les tests de paiement Mobile Money portent sur SMARTE seul.

## Résultats observés

- L’accueil GLOMARI et l’administration Bagisto ont répondu. Le compte d’administration a ouvert le tableau de bord. [Capture ordinateur](<../output/Aperçu GLOMARI/Boutique locale ordinateur.png>) · [Capture mobile](<../output/Aperçu GLOMARI/Boutique locale mobile.png>)
- La commande Bagisto a créé `WEB-2026-000004` à 46 000 FCFA, puis `FAC-GLOMARI-2026-000002` au retrait. La disponibilité du mixeur a évolué de 20 à 19 et le rejeu du retrait a renvoyé la même facture. Le suivi signé a affiché « Facturée ».
- Avec SMARTE arrêté, la commande locale est restée en attente après un passage du transmetteur. Après le redémarrage, la transmission a abouti au deuxième passage. Le rapprochement a vérifié les références et le stock.
- Une hausse de 46 000 à 47 000 FCFA pendant le checkout a entraîné un refus 409 avec le nouveau total, avant enregistrement. Le prix de démonstration a été rétabli.
- Les six suites PostgreSQL ciblées ont exécuté 22 tests avec succès.
