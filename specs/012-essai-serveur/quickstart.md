# Vérification de l'essai privé sur le serveur

Scénarios à dérouler pour prouver que l'essai fonctionne de bout en bout. Les commandes détaillées de l'installation vont dans `docs/Guide de mise en ligne.md`. Données fictives seulement ; aucun mot de passe n'est transmis à Claude.

## Prérequis

- La demande de fusion de l'essai est fusionnée dans `main` avec le contrôle GitHub au vert, construction de l'image comprise.
- Un VPS OVHcloud en France, sous Ubuntu 24.04 LTS, et un stockage objet OVHcloud dans une autre région.
- Un sous-domaine qui pointe vers l'adresse IP du VPS.
- Une clé `age` créée sur l'ordinateur du responsable technique ; la clé privée est gardée en deux lieux hors du serveur.
- Un compte au service de battement et un au service de disponibilité.
- Un compte d'API d'IA avec un plafond de dépense.

Variable utilisée ci-dessous : `C="docker compose -f docker-compose.production.yml"`.

## E1 — Installation (US1, SC-001)

1. Suivre le guide de bout en bout et chronométrer, en notant toute étape absente du guide.
2. `curl -f https://<domaine>/sante` renvoie `{"statut":"ok"}`.
3. `$C run --rm -e SGC_ADMIN_EMAIL -e SGC_ADMIN_MOT_DE_PASSE application node --import tsx scripts/donneesessai.ts` annonce les données créées. Relancé, il annonce « déjà fait ».
4. Vider `SGC_ADMIN_MOT_DE_PASSE` dans `.env`, puis relancer `application`.

**Attendu** — Moins de 4 heures, aucune étape ajoutée. Sinon, compléter le guide avant de continuer.

## E2 — Porte d'essai et accès (US1, SC-002)

1. Dans une fenêtre privée, ouvrir `https://<domaine>/` : redirection vers la porte d'essai, certificat valide.
2. Saisir un identifiant faux : « Identifiant incorrect ». Après 10 essais en une minute : « Trop d'essais ».
3. Saisir le bon identifiant : la page de connexion de SMARTE s'affiche, avec le bandeau « Essai, données fictives ».
4. `curl -s -o /dev/null -w "%{http_code}" https://<domaine>/app.js` sans cookie renvoie `401`.
5. `curl -sI https://<domaine>/sante` renvoie `200` et `X-Robots-Tag: noindex, nofollow`.
6. Le super administrateur active sa double authentification, puis crée les comptes Direction, Formateur, Magasinier, Caissier et Service client. Chaque testeur se connecte depuis son téléphone sur données mobiles, puis en Wi-Fi.
7. Le compte Formateur (GTA) ne voit aucun module de stock, et une requête directe vers une route de stock lui renvoie `403`.
8. Sur iPhone, installer l'application sur l'écran d'accueil et noter si l'identifiant est demandé de nouveau.

## E3 — Réseau et proxy (US1, FR-004)

1. Depuis un autre ordinateur : `nmap -Pn <IP>` ne montre que 22, 80 et 443.
2. Le port 3000 ne répond pas depuis l'extérieur.
3. Envoyer une requête avec un en-tête `X-Forwarded-For: 1.2.3.4` forgé, puis vérifier dans le journal d'audit que l'adresse enregistrée est la vraie.
4. `$C ps` montre une seule instance de `application`.

## E4 — Tâches planifiées (US3, SC-004)

1. Sur la vitrine ou par l'API publique, passer une commande Mobile Money sans la payer. 30 à 32 minutes plus tard, elle est expirée et le stock est de nouveau vendable.
2. Vers 22 h, provoquer un message aux clients (par exemple confirmer une commande à la livraison) : le journal des messages le montre « en attente » jusqu'à 7 h, puis « envoyé » (prestataire factice).
3. Le lendemain matin, les notifications de couverture de stock et les mesures des OKR de la nuit sont présentes. Une conversation Care laissée sans message est close moins d'une heure et demie après son dernier message (30 minutes d'inactivité, puis tâche horaire).
4. `sudo reboot`, puis refaire le point 1 : l'expiration fonctionne sans intervention.

## E5 — Sauvegarde et restauration (US2, SC-003)

1. Après 2 h 30, la sauvegarde de la nuit est présente sur place et hors du serveur, avec trois fichiers `.age` non vides. Le battement montre « succès ».
2. Essayer d'ouvrir un fichier `.age` sans la clé privée : rien n'est lisible.
3. Dans un moment calme, lancer `scripts/sauvegarde.sh` à la main, apporter la clé privée sur le serveur, puis lancer `scripts/restauration.sh <horodatage> <clé>`. Chronométrer.
4. **Attendu** : « Restauration conforme » en moins d'une heure.
5. Lancer une instance sur `erp_restauration`, liée à `127.0.0.1`, et s'y connecter par un tunnel SSH. Vérifier une facture et un article.
6. Effacer la clé privée du serveur et arrêter l'instance de restauration.
7. Rendre la sauvegarde impossible (par exemple une destination `rclone` fausse) : un e-mail d'échec arrive. Remettre la bonne valeur.
8. Sept nuits de suite, noter le résultat de la sauvegarde.

## E6 — Paiement factice simulé (US4, FR-011)

1. Sur la vitrine (ou par `POST /marketplace/:org/commandes` puis `…/payer`), passer une commande payée par Orange Money.
2. Avec un compte qui gère les entités, ouvrir « Paiements en ligne » et cliquer « Confirmer (essai) ».
3. **Attendu** : paiement « réussi », facture émise, stock du lieu diminué, colis créé, message « colis créé » en file.
4. Refaire avec « Refuser (essai) » : paiement « échoué », aucune facture, la réservation suit son cours.
5. Recliquer sur un paiement déjà traité : « Ce paiement a déjà été traité. ».
6. Avec le compte Caissier, l'appel direct de la route renvoie `403`.
7. Même parcours pour l'acompte d'une précommande.

## E7 — Recette des parcours (US4, SC-005)

Dérouler sur le serveur les parcours de `specs/008-refonte-interface-smarte/quickstart.md` et ceux de la vitrine si la demande n° 22 est fusionnée : session GTA et appel, certificat, commande GLOMARI avec retrait, caisse hors connexion (couper le Wi-Fi du téléphone pendant une vente, puis le rétablir), contrôle des droits, impression sur les imprimantes des testeurs. Consigner chaque résultat dans la feuille de recette.

## E8 — Assistant Care avec l'IA réelle (US5, SC-006)

1. Renseigner `ERP_IA_CLE` et `ERP_IA_MODELE`, relancer `application`, relever la dépense affichée par le fournisseur.
2. Dérouler les 100 conversations courantes et les 20 tentatives de détournement de `specs/007-care-studio/quickstart.md`.
3. **Attendu** : au moins 80 % de conversations closes sans conseiller ; 20 sur 20 qui proposent un conseiller sans promesse.
4. Vider `ERP_IA_CLE`, relancer, poser une question : l'assistant propose un conseiller.
5. Relever la dépense finale.

## E9 — Mise à jour et retour arrière (US6, SC-007)

1. Faire une sauvegarde, puis `docker tag smarte/application:courante smarte/application:precedente`.
2. Mettre à jour vers un commit récent de `main` qui contient une migration : `git pull`, `$C build application`, `$C run --rm migration`, `$C up -d application`. Chronométrer l'interruption ; pendant le redémarrage, la page de maintenance s'affiche.
3. Les comptes de contrôle sont inchangés.
4. Rejouer le retour arrière : remettre l'étiquette `precedente`, restaurer la sauvegarde d'avant dans `erp` selon le guide, relancer. Chronométrer.
5. **Attendu** : interruption de moins de 5 minutes, retour arrière en moins d'une heure.

## E10 — Disponibilité et vitesse (SC-008, SC-009)

1. Pendant l'essai, relever chaque semaine la disponibilité de 7 h à 21 h dans le service de surveillance : au moins 99 %.
2. Depuis Douala, sur un téléphone en 4G, la page de connexion s'affiche en moins de 3 secondes (porte déjà passée).

## Fin de l'essai

- Bilan : résultats de E1 à E10, anomalies et corrections, coût du serveur et de l'IA, ce qui reste avant de vraies données.
- Effacer la base d'essai et les sauvegardes. Le serveur de production repartira d'une base neuve, jamais de celle-ci.
