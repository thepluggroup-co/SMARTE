# Guide de vérification : boutique en ligne GLOMARI Marketplace (glomari-web)

Scénarios qui prouvent W1 à W5 de bout en bout, sur un poste avec des données fictives. Les formes de données sont dans [contracts/](./contracts/) et [data-model.md](./data-model.md).

## Prérequis

- Node.js 22, Git, PostgreSQL 16 (sur ce poste : celui de SmarteBase).
- Dépôt SMARTE à jour (aucune modification de son code n'est nécessaire).
- Dépôt `glomari-web` créé par W1.
- La boutique Bagisto locale peut continuer de tourner : elle utilise le même SMARTE de démonstration sans gêner glomari-web.
- Données fictives seulement. Le paiement passe par le prestataire factice de SMARTE, jamais avec de vraies données.

## 1. Lancer le SMARTE de test

Dans le dépôt SMARTE, première fenêtre PowerShell :

```powershell
$env:SMARTE_APERCU_GLOMARI = "1"
npm.cmd run apercu
```

SMARTE répond sur `http://127.0.0.1:3101` avec la boutique GLOMARI ouverte, deux lieux (GLOMARI Mall Douala, Agence de Yaoundé), le mixeur compact et sa variante violette, une zone Akwa à 1 000 FCFA et le paiement factice. Le fichier `.glomari-local/smarte/glomari.json` contient l'organisation, le jeton de service et l'adresse. Si SMARTE tourne déjà sur ce port, la commande l'indique et il suffit de l'utiliser.

## 2. Configurer et lancer glomari-web

Dans `glomari-web`, copier `.env.example` vers `.env.local`, puis renseigner `SMARTE_URL` (`http://127.0.0.1:3101`), `SMARTE_ORG` (organisation du fichier), `SMARTE_CLE_API` (jeton du fichier), `SMARTE_SECRET_WEBHOOK` (une valeur de test quelconque sur le poste), `GLOMARI_URL_SITE=http://127.0.0.1:3103` et `GLOMARI_RELAIS_SMARTE=1` (Next.js relaie alors les lectures `/marketplace/*` vers SMARTE, comme Caddy le fera sur le serveur). Le script `npm run configurer:local` le fait à partir de `glomari.json`, sans afficher les secrets.

```powershell
npm.cmd ci
npm.cmd run dev
```

Ouvrir `http://127.0.0.1:3103/fr`.

## 3. Scénarios

| N° | Parcours | Résultat attendu |
| --- | --- | --- |
| S1 | Accueil, puis Boutique, catégorie Maison puis Cuisine, recherche « mixeur », tri par prix | Le mixeur et sa variante apparaissent ; chaque prix égale `prix_ttc` du catalogue de SMARTE |
| S2 | Fiche du mixeur, choix de la variante violette | Prix de la variante (47 500 FCFA dans les données de démonstration), photos, « Disponible au Mall de Douala » ; aucune quantité affichée |
| S3 | Choisir le magasin de Yaoundé sur un article absent de Yaoundé | Bouton « Ajouter au panier » désactivé, lien vers le magasin qui l'a |
| S4 | Ajouter au panier, monter la quantité au delà du stock du Mall | La quantité s'arrête au disponible, avec un message |
| S5 | Commander : domicile, zone Akwa, adresse, Orange Money, récapitulatif | Total = article + 1 000 FCFA, identique au devis de SMARTE |
| S6 | Confirmer | Référence `WEB-…`, fin de réservation à 30 minutes, lien de suivi ; dans SMARTE, commande `reservee` et réservation du stock |
| S7 | Payer avec Orange Money, puis envoyer l'avis factice signé (`npm run essai:avis -- WEB-…`) | La page passe à « Paiement reçu » ; dans SMARTE, commande `facturee`, facture émise, stock diminué |
| S8 | Lancer un paiement sans envoyer d'avis, attendre la fin du délai (horloge avancée dans le test) | La page n'annonce jamais de paiement et donne le lien de suivi |
| S9 | Commande au paiement à la livraison avec retrait au Mall, puis dans SMARTE (3101) **Ventes et marketing → Commandes en ligne**, ouvrir la commande et **Encaisser et remettre** ; rejouer la remise | Confirmation avec le montant à remettre ; commande `reservee` pour 24 heures. Après la remise : un règlement, une facture et une seule sortie de stock ; la remise rejouée rend la même facture ; le lien de suivi affiche « Facturée » (parcours déjà vérifié avec la boutique Bagisto, research.md D23) |
| S10 | Ouvrir le lien de suivi | Statut et lignes, sans nom, téléphone ni adresse |
| S11 | Changer le prix du mixeur dans SMARTE entre le récapitulatif et la confirmation | Refus, nouveau total affiché, confirmation demandée |
| S12 | Deux navigateurs commandent la dernière pièce en même temps | Une seule commande ; l'autre reçoit « Il ne reste que 0 pièce » |
| S13 | Arrêter SMARTE, ouvrir une fiche puis confirmer une commande | Bandeau « Service momentanément indisponible », aucune commande |
| S14 | Envoyer un webhook `catalogue.article_modifie` signé (`npm run essai:webhook`), deux fois, puis un mal signé | Premier : catalogue relu ; second : `doublon` ; mal signé : 401 |
| S15 | Passer en anglais | Interface en anglais, noms d'articles inchangés |
| S16 | Installer la boutique depuis Chrome sur Android et depuis Safari sur iPhone (Partager, puis « Sur l'écran d'accueil »), couper le réseau | Icône GLOMARI sur les deux téléphones ; hors connexion, page d'information et aucune commande |
| S17 | (W2) Envoyer « Devenir revendeur » sans consentement, puis avec | Refus, puis prospect et opportunité dans le suivi commercial de SMARTE |

## 4. Vérifications avant toute demande de fusion

Dans `glomari-web` :

```powershell
npm.cmd ci
npx tsc --noEmit
npm.cmd run lint
npx vitest run
npm.cmd run build
npm.cmd run verifier:secrets
npx playwright test
```

Attendu : 0 erreur de types et de lint, tous les tests verts, `verifier:secrets` sans aucune occurrence de `SMARTE_CLE_API`, `SMARTE_SECRET_WEBHOOK` ni de leurs valeurs dans `.next/static` et le HTML rendu.

Mesure de poids (SC-002) : Lighthouse, profil mobile, sur l'accueil, une catégorie et la fiche du mixeur, construction de production : contenu principal en moins de 2,5 secondes, 150 Ko de JavaScript compressé au plus.

## 5. Sur le serveur d'essai, au même endroit que SMARTE (P1)

- Dans SMARTE, `docker compose -f docker-compose.production.yml config` ne signale aucune erreur ; le service `boutique` n'a aucun port publié.
- Ouvrir `https://<GLOMARI_DOMAINE>/fr` : la boutique s'affiche ; `https://<GLOMARI_DOMAINE>/marketplace/<organisation>/zones` répond par SMARTE ; un `POST` sur la même adresse est refusé par Caddy.
- Déclarer dans SMARTE le webhook `https://<GLOMARI_DOMAINE>/api/webhooks/smarte` pour `catalogue.article_modifie` et `stock.disponibilite_modifiee`, et reporter le secret remis dans `SMARTE_SECRET_WEBHOOK`.
- Modifier un prix dans SMARTE : la fiche change dans la minute (SC-005). Si l'essai est fermé par un réseau privé et que SMARTE refuse l'adresse du webhook, la fiche change dans les 5 minutes (délai de secours).
- Deux visiteurs d'adresses différentes sont comptés à part par SMARTE (journal des limites) : l'adresse du visiteur est bien transmise.
- Dérouler S1 à S10 sur le serveur, avec des données fictives et le prestataire factice.
