# Recherche : boutique en ligne GLOMARI Marketplace (glomari-web, W1 à W5)

**Date** : 2026-11-29 · **Plan** : [plan.md](./plan.md) · **Spécification** : [spec.md](./spec.md)

Chaque décision s'appuie sur le code de SMARTE lu le 29 novembre 2026 (`src/canalenligne.ts`, `src/paiementenligne.ts`, `src/controle.ts`, `src/precommandes.ts`, `src/prospection.ts`, `scripts/apercu.ts`) et sur les versions publiées sur npm le même jour. Aucune inconnue ne reste ouverte. Les décisions d'Achille du 29 novembre 2026 (magasin qui sert la commande, contenus fournis progressivement, hébergement commun, boutique Bagisto conservée) sont intégrées en D4, D9, D20, D21 et D22, et dans l'ordre de livraison du plan pour les contenus. D23 fait le point sur ce qui est repris de la boutique Bagisto, et sur le refus d'une commande quand SMARTE est arrêté.

## D1 · Cadre de l'application

- **Décision** : Next.js 16.4 (App Router), React 19, TypeScript 5.9, Node.js 22. Construction `output: "standalone"` pour une image Docker.
- **Raison** : choix recommandé par la fiche (section 1.1) pour le rendu côté serveur des fiches et la réutilisation en React Native (W10). Next.js 16.4.6 exige Node.js 20.9 ou plus, compatible avec le Node.js 22 de SMARTE. TypeScript 5.9 est la version de SMARTE. TypeScript 7 (nouveau compilateur) est écarté tant que l'outillage Next.js et ESLint ne l'a pas adopté.
- **Alternatives** : Astro (plus léger, mais pas de reprise React Native), React Router en mode serveur (moins d'outils intégrés pour le manifeste, le plan du site et les images).

## D2 · Interface et charte

- **Décision** : Tailwind CSS 4, couleurs de la charte déclarées comme jetons de thème (`indigo`, `violet`, `orange`, `lavande`). Aucune bibliothèque de composants. Icônes dessinées en SVG dans le dépôt. Composants serveur par défaut ; composants navigateur seulement pour le panier, la galerie, le choix des quantités, le formulaire de commande et l'attente du paiement.
- **Raison** : poids minimal pour la 3G (SC-002) ; aucun fichier ni composant de la vitrine Bagisto ne peut être repris (clarification du 29 novembre 2026). La disposition et le parcours sont décrits dans [contracts/ecrans.md](./contracts/ecrans.md) et écrits pour glomari-web.
- **Alternatives** : Headless UI ou Radix (JavaScript en plus pour deux tiroirs et un menu), copie de `bagisto/nextjs-commerce` (interdite).

## D3 · Langues

- **Décision** : next-intl 4 (compatible Next.js 16), segment `[locale]` avec `fr` par défaut et `en`, fichiers `messages/fr.json` et `messages/en.json`, aiguillage dans `proxy.ts` (nom du middleware depuis Next.js 16). Balises `hreflang` sur chaque page.
- **Raison** : routage par langue, formats de date et de nombre (FCFA) et métadonnées traduites sans code maison.
- **Langue d'arrivée** (choix d'Achille du 30 novembre 2026) : elle suit la langue du téléphone (en-tête `Accept-Language`, détection de next-intl) ; le français s'applique quand le navigateur n'en indique aucune des deux, puis le choix du visiteur est gardé dans le cookie de langue.
- **Limite** : les noms et textes de vente des articles restent ceux de SMARTE, en français.

## D4 · Accès du navigateur à SMARTE

- **Constat** : SMARTE n'envoie aucun en-tête CORS : un navigateur ne peut pas lire ses réponses JSON depuis une autre adresse. Les limites de débit de SMARTE sont comptées par adresse IP. En production, SMARTE est derrière Caddy et lit l'adresse du visiteur dans `X-Forwarded-For` (`ERP_DERRIERE_PROXY=oui`).
- **Décision** (hébergement commun, choix d'Achille du 29 novembre 2026) : la boutique et SMARTE tournent sur le même serveur, derrière le même Caddy. Sur le domaine de la boutique, Caddy envoie à SMARTE les lectures publiques `GET /marketplace/*` et tout le reste à glomari-web. Le navigateur lit donc SMARTE **à la même adresse que la boutique** : ni CORS, ni modification du code de SMARTE. Les écritures (devis, commande, paiement) passent par les routes serveur de glomari-web. Sur un poste et en intégration continue, une réécriture de Next.js (`GLOMARI_RELAIS_SMARTE=1`) joue le rôle de Caddy.
- **Raison** : la disponibilité en direct et l'attente du paiement (une lecture toutes les 5 secondes) restent comptées par visiteur, puisque Caddy transmet sa vraie adresse. Passées par le serveur de glomari-web, elles partageraient une seule adresse et épuiseraient la limite de 60 lectures par minute avec cinq clients en attente de paiement.
- **Alternatives** : en-têtes CORS dans SMARTE (modification du code, inutile avec un même domaine) ; tout faire passer par le serveur Next.js (limite de débit partagée).

## D5 · Clé de service

- **Décision** : `SMARTE_CLE_API` contient le jeton de service que SMARTE lit dans `ERP_GLOMARI_JETON`, envoyé en `Authorization: Bearer …` avec le bloc `glomari` de `POST /marketplace/:org/commandes`. Il n'ouvre que le mode serveur de cette route : devis, référence d'origine rejouable, refus d'un prix changé (`prix_modifie`).
- **Raison** : ce mode existe et est testé depuis le 29 novembre 2026 (`tests/commandesglomari.test.ts`). Il est limité à l'organisation configurée (`ERP_GLOMARI_ORGANISATION`) et ne donne accès à aucune route interne.
- **Alternatives** : une clé d'API d'utilisateur (`/cles-api`), qui agit au nom d'un employé sur les routes internes : trop large pour une boutique publique.
- **Note** : les noms de SMARTE gardent « glomari » (`reference_glomari`, `reference_glomari_en_conflit`) ; ils désignent la boutique de GLOMARI, pas Bagisto.

## D6 · Cache

- **Décision** : cache des données de Next.js (`fetch` avec étiquettes), sans autre stockage.
  - Catalogue : étiquette `catalogue`, invalidée par webhook, relu au plus toutes les 5 minutes en secours (webhook perdu, poste de développement sans webhook).
  - Disponibilité côté serveur : un seul instantané pour tout le catalogue, lu par lots de 100 articles, gardé 30 secondes au plus, étiquette `disponibilite` invalidée par webhook. Côté navigateur, la fiche et le panier relisent la disponibilité en direct.
  - Zones et points relais : étiquette `zones`, relus toutes les 5 minutes.
- **Raison** : FR-004 et SC-005. Un instantané unique borne les appels du serveur : 20 lots par 30 secondes pour le plafond de 2 000 articles, 1 seul pour le catalogue d'essai.
- **Vérifié à W1** (Next.js 16.4.6) : `revalidateTag(etiquette, profil)` prend un profil `cacheLife` ou `{ expire }` ; `{ expire: 0 }` expire l'étiquette tout de suite, ce que fait la route des webhooks.
- **Alternatives** : Redis (infrastructure en plus), aucun cache (limites de débit de SMARTE).

## D7 · Webhooks

- **Décision** : route `POST /api/webhooks/smarte`, corps lu brut, signature HMAC SHA-256 de ce corps avec `SMARTE_SECRET_WEBHOOK`, comparée en temps constant à l'en-tête `x-smarte-signature: sha256=<hex>`. Corps : `{ id, type, cree_le, donnees }`. Refus d'un événement de plus de 24 heures. Dédoublonnage par `id` dans une mémoire bornée (10 000 identifiants, 24 heures). Réponse 200 pour un type ignoré.
- **Raison** : format réel de SMARTE (`src/controle.ts`). SMARTE réessaie pendant environ 15 heures (1, 5, 30, 120 puis 720 minutes). L'invalidation est idempotente : une mémoire perdue au redémarrage ne cause qu'une invalidation de plus.
- **Contrainte** : SMARTE n'envoie de webhook qu'à une adresse HTTPS publique. Sur un poste ou en intégration continue, les tests signent eux-mêmes les événements. La livraison réelle se vérifie sur le serveur d'essai.

## D8 · Panier et magasin choisi

- **Décision** : panier dans le stockage local du navigateur, clé `glomari.panier`, version 1, liste `{ produitId, quantite }`, synchronisé entre onglets. Magasin choisi dans un cookie fonctionnel `magasin` (identifiant du lieu), lu par le serveur pour afficher la disponibilité.
- **Raison** : FR-005 ; aucun stockage côté serveur. Le cookie ne contient aucune donnée personnelle ; ce n'est pas un cookie publicitaire.
- **Repli** : si le stockage local est indisponible (navigation privée), le panier vit le temps de la page et un message le signale.

## D9 · Un seul lieu par commande

- **Constat** : une commande SMARTE porte sur un seul lieu (`lieuId`), et le stock est compté par lieu.
- **Décision** : le visiteur choisit son magasin (Mall de Douala ou Mall de Yaoundé) dans l'en-tête ; la disponibilité affichée, le panier et la commande portent sur ce lieu, quel que soit le mode de livraison, agence de voyage comprise (choix d'Achille du 29 novembre 2026 : l'un ou l'autre Mall expédie vers les autres villes). Si le magasin choisi n'a pas tout le panier et que l'autre l'a, la boutique propose de changer de magasin. Magasin affiché avant tout choix : le Mall de Douala (choix d'Achille du 30 novembre 2026), réglé par `GLOMARI_MAGASIN_PAR_DEFAUT` (`npm run configurer:local` le remplit sur le poste) ; sans ce réglage, le premier lieu renvoyé par `GET /zones`.

## D10 · Validation de la commande

- **Décision** : deux appels serveur. Le récapitulatif demande un devis (`glomari.devis = true`). La validation envoie la commande avec `glomari.reference` (UUID) et `totalAttenduTtc` par ligne et au total. La référence est créée dans le navigateur pour chaque tentative, gardée en stockage de session jusqu'au succès, puis effacée avec le panier.
- **Raison** : SMARTE recalcule tout, verrouille la référence et les articles, puis réserve. Un renvoi identique rend la même commande (201) ; un corps différent avec la même référence donne 409 `reference_glomari_en_conflit`. Le devis vérifie aussi le stock (`stock_insuffisant` avec la quantité disponible).
- **Cas du conflit** : il ne survient que si une première tentative a réussi sans que le client reçoive la réponse. La page l'explique et propose de recommencer avec une nouvelle référence ; le cas est rare et reste visible dans SMARTE.

## D11 · Paiement et attente

- **Décision** : route serveur `POST /api/commandes/:reference/payer`, qui transmet le jeton de suivi à SMARTE et renvoie l'instruction de l'opérateur. La page d'attente lit `GET /marketplace/:org/commandes/:reference?jeton=…` depuis le navigateur toutes les 5 secondes, 10 minutes au plus. Statuts qui valent paiement reçu : `payee`, `facturee`, `expediee`, `livree`. La page de retour d'un opérateur, s'il en a une, est cette même page d'attente.
- **Raison** : FR-010 et principe 1.3.3. Le prestataire factice de SMARTE renvoie `{ type: "telephone", texte }` ; un prestataire réel pourra renvoyer un autre type d'instruction, affiché sans changer la règle.

## D12 · Images

- **Décision** : composant d'image de Next.js, adresse de photo `/marketplace/:org/produits/:id/photos/:position?v=<version>` (versions du catalogue) sur le domaine de la boutique, largeurs 256 et 600 pixels, formats AVIF et WebP. L'optimiseur lit les photos par l'adresse publique de la boutique (donc par Caddy), seule source d'image permise.
- **Raison** : SMARTE garde des photos de 600 pixels et jusqu'à 512 Ko, trop lourdes en 3G pour une grille. La version dans l'adresse renouvelle l'image quand elle change. Chaque photo n'est lue qu'une fois par version et par largeur, sous la limite de 120 lectures par minute de SMARTE.
- **Vérifié à W3** (Next.js 16.4.6) : l'optimiseur refuse les images d'une adresse locale (`images.dangerouslyAllowLocalIP` désactivé par défaut), et sur le serveur il ne passerait pas par Caddy pour atteindre SMARTE. Repli appliqué : les photos de SMARTE (600 pixels au plus) s'affichent telles quelles (`unoptimized`), en chargement différé, à la même adresse que la boutique. Une optimisation reste possible plus tard en activant le relais vers SMARTE dans l'image de production, à décider à la mise en ligne (P1). `images.remotePatterns` a été retiré (T083) : `GLOMARI_URL_SITE` n'est plus lu à la construction.

## D13 · Application installable

- **Décision** : manifeste par `app/manifest.ts`, petit service worker écrit dans le dépôt (`public/sw.js`) : mise en cache des fichiers statiques et d'une page hors connexion ; jamais de cache des pages de prix, des routes `/api` ni des réponses de SMARTE.
- **Raison** : FR-015 sans extension. Une page de prix servie hors connexion pourrait afficher un prix périmé.
- **Alternatives** : Serwist ou next-pwa (extension de construction en plus, compatibilité avec Turbopack à suivre).

## D14 · Tests

- **Décision** :
  - Vitest : `lib/smarte` (validation des réponses, codes d'erreur), panier, regroupement des variantes, recherche et tri, signature et dédoublonnage des webhooks, routes serveur avec SMARTE simulé.
  - Playwright, sur un SMARTE de test lancé par `SMARTE_APERCU_GLOMARI=1 npm run apercu` dans le dépôt SMARTE, qui écrit l'organisation, le jeton de service et l'adresse dans `.glomari-local/smarte/glomari.json`. Écran de téléphone, Chromium.
  - Paiement : le test lit la référence du prestataire dans la base de test de SMARTE, puis envoie un avis factice signé à `POST /paiements/avis/factice/:org`. Le test vérifie dans SMARTE la commande, la réservation, puis la facture, pas seulement l'écran.
  - Secrets : après `next build`, recherche des valeurs et des noms `SMARTE_CLE_API` et `SMARTE_SECRET_WEBHOOK` dans `.next/static` et dans le HTML rendu.
- **Raison** : FR-021, SC-003, SC-004, SC-006, et les scénarios I1 à I3 de la fiche, limités à W1 à W5.

## D15 · Intégration continue

- **Décision** : `.github/workflows/verification.yml` dans glomari-web : types, lint, Vitest, construction et test des secrets. Une seconde tâche installe PostgreSQL 16, récupère SMARTE (dépôt public, commit épinglé), lance le SMARTE de test, puis Playwright.
- **Raison** : section 12 de la fiche ; même exigence de contrôles au vert que SMARTE.

## D16 · Sécurité du navigateur

- **Décision** : `Content-Security-Policy` posée par `proxy.ts` avec un jeton (nonce) par requête pour les scripts de Next.js (`connect-src` et `img-src` limités à soi, puisque SMARTE est servi à la même adresse ; les pages lisent déjà le cookie `magasin`, donc le rendu dynamique ne coûte rien de plus), `Referrer-Policy: no-referrer` (le jeton de suivi est dans l'adresse), `X-Content-Type-Options: nosniff`. Aucun script tiers, aucun cookie publicitaire. Module `server-only` dans le client serveur.
- **Raison** : principe 1.3.2 et section 4.3 de la fiche.

## D17 · Formulaires du site (W2)

- **Décision** : actions serveur qui appellent `POST /capture/:code` (un code par formulaire, dans les variables d'environnement), consentement obligatoire, champ piège `site`. Les formulaires marchent sans JavaScript.
- **Débit** : SMARTE accepte 10 envois par minute et par adresse IP sur `/capture`. L'action transmet l'adresse du visiteur (D20), donc ce plafond vaut par visiteur en production.

## D18 · Catalogue, recherche, variantes et adresses

- **Recherche et tri** : faits par le serveur sur le catalogue en cache (2 000 articles au plus), sans accents ni casse, sur le nom, le code, la marque, la catégorie et le titre de vente. Tris : pertinence, prix croissant, prix décroissant, nom. 24 articles par page.
- **Variantes** : regroupées par `parent_id`. La fiche du modèle propose chaque article du groupe par ses `attributs` (par exemple Couleur : violet) ; chacun garde son prix et sa disponibilité.
- **Promotion** : SMARTE renvoie le prix déjà remisé et la promotion (`type` `pourcentage` ou `montant`, `valeur`, `fin`). La fiche affiche un badge (« −10 % », ou « Promotion » pour un montant, exprimé hors taxe dans SMARTE) et la date de fin, sans prix barré (SMARTE ne renvoie pas le prix d'avant).
- **« Sur précommande »** : affiché quand l'article n'est disponible dans aucun lieu et qu'une campagne ouverte le concerne (`GET /campagnes`). L'inscription viendra avec W7.
- **Adresses** : `/{locale}/produits/{nom-simplifié}-{uuid}` et `/{locale}/boutique/{catégorie-simplifiée}-{uuid}`, l'identifiant faisant foi ; une adresse dont le nom a changé redirige vers la bonne.

## D19 · Noms de fichiers

- **Décision** : aucun tiret ni tiret bas dans les noms de fichiers créés (`tiroirpanier.tsx`, `attentepaiement.tsx`, `lib/smarte/serveur.ts`), sauf ceux imposés par les outils (`next.config.ts`, `next-env.d.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.mjs`, `not-found.tsx`).
- **Raison** : règle de CLAUDE.md, reprise dans glomari-web.

## D20 · Débits partagés

- **Constat** : toutes les écritures passent par le serveur de glomari-web. Sans précaution, SMARTE les compterait pour une seule adresse : 20 commandes par minute pour toute la boutique (`ERP_CANAL_COMMANDES_PAR_MINUTE`), de même pour les paiements (`ERP_CANAL_PAIEMENTS_PAR_MINUTE`).
- **Décision** : sur le serveur commun, glomari-web appelle SMARTE par le réseau interne (`http://application:3000`) et transmet l'adresse du visiteur reçue de Caddy dans `X-Forwarded-For`. SMARTE (`ERP_DERRIERE_PROXY=oui`) compte alors chaque visiteur à part. glomari-web garde son propre débit par visiteur (contracts/routesweb.md). Le catalogue et les zones, lus par le serveur pour tous, restent comptés pour l'adresse de glomari-web, sous la limite de 60 par minute grâce au cache (D6).
- **Condition** : comme SMARTE, glomari-web n'est joignable que par Caddy (aucun port publié), sinon un visiteur pourrait choisir l'adresse transmise. Sur un poste, SMARTE ignore cet en-tête et tout compte pour une adresse, ce qui suffit aux tests.
- La boutique affiche « Réessayez dans une minute » sur `trop_de_tentatives`.

## D21 · Boutique Bagisto locale

- **Constat** : `integrations/glomari` et ses scripts (demande n° 13) font tourner une boutique Bagisto sur le poste.
- **Décision** (Achille, 29 novembre 2026) : elle reste en place et continue de tourner ; cette fonctionnalité n'y touche pas. glomari-web n'en dépend pas, réutilise le même mode serveur de la route de commande et peut partager le même SMARTE de démonstration (port 3101). Son éventuel retrait se décidera plus tard, par une demande séparée.

## D23 · Acquis de la boutique GLOMARI sur Bagisto

- **Repris tel quel, côté SMARTE** (demande n° 13) : le devis calculé par SMARTE, la référence d'origine rejouable sans doublon (empreinte, `reference_glomari_en_conflit`), le refus d'un prix changé (`prix_modifie` avec le nouveau devis), le catalogue enrichi (variantes par `parent_id` et `attributs`, catégories de la branche, `photos_versions`), la remise d'une commande en retrait dans SMARTE (« Encaisser et remettre », `POST /commandes-web/:id/remettre` : règlement, facture et sortie de stock uniques), le SMARTE de démonstration relié (`SMARTE_APERCU_GLOMARI=1`, port 3101, mixeur et variante violette, catégories Maison puis Cuisine), le logo `public/glomari.png`.
- **Repris comme parcours vérifié** : achat, retrait au magasin, paiement au retrait, remise dans SMARTE, puis suivi « Facturée » (WEB-2026-000004 et WEB-2026-000007). Scénario S9 de quickstart.md et essais G01 et G02 du cahier de recette.
- **Non repris, volontairement** :
  - Commande gardée puis transmise plus tard quand SMARTE est arrêté : la nouvelle boutique refuse la commande avec un message clair, comme le demande la fiche (I2) et sans aucune commande gardée chez elle (choix d'Achille du 29 novembre 2026).
  - Rapprochement des commandes (`glomari:rapprocher`, `GET /marketplace/:org/commandes/glomari`) : inutile, la boutique ne garde aucune commande.
  - Couleurs de `boutique.css` : la boutique suit la charte de la fiche (indigo, violet, orange, lavande).
  - Code PHP et Blade de `integrations/glomari` : la boutique est écrite en Next.js ; la boutique Bagisto reste en place (D21).

## D22 · Hébergement

- **Décision** (choix d'Achille du 29 novembre 2026) : la boutique est hébergée au même endroit que SMARTE. Elle s'ajoute comme service `boutique` (image Docker Node.js 22, `output: "standalone"`, construite depuis le dépôt `glomari-web`) dans `docker-compose.production.yml` de SMARTE, sur le même réseau interne, derrière le même Caddy, avec un second domaine (`GLOMARI_DOMAINE`). Aucun port publié pour la boutique.
- **Raison** : connexion directe et rapide entre la boutique et SMARTE par le réseau interne ; une seule adresse pour le navigateur (D4) ; un seul certificat HTTPS géré par Caddy ; une seule machine à surveiller et à sauvegarder.
- **Précision** : le monolithe modulaire décrit l'intérieur de SMARTE (des modules dans un même serveur Fastify). La boutique reste une application à part, comme le prévoit la fiche (section 1.1), écrite en Next.js : elle tourne à côté de SMARTE, pas dedans.
- **Webhooks** : SMARTE n'envoie qu'à une adresse HTTPS publique ; il appelle `https://<GLOMARI_DOMAINE>/api/webhooks/smarte`, qui repasse par Caddy. Pendant l'essai privé fermé par un réseau privé, si ce domaine résout vers une adresse interne, SMARTE refuse l'envoi : la boutique se met alors à jour par le délai de secours de 5 minutes (D6).
