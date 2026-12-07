# Recette : cartes produits interactives

Données fictives uniquement.

## Préparer

1. Dans SMARTE, sur la branche de cette fonctionnalité : `npm ci`.
2. Lancer la vitrine de démonstration : `npm run apercu:vitrines` (configuration de la demande n° 22), puis ouvrir `/marketplaces/glomari.html`.
3. Vérifications automatiques :

   ```sh
   npx tsc --noEmit
   TEST_ADMIN_URL=postgres://erp_proprio:erp_proprio@localhost:5432/postgres npm test
   npm run test:parcours
   ```

## Scénarios

| N° | Scénario | Résultat attendu |
| --- | --- | --- |
| C1 | Téléphone, mode Essential : toucher une carte, puis une autre, puis une zone vide | la première s'active (lumière, photo soulevée), se referme quand la seconde s'active ; tout revient au repos au toucher dans le vide |
| C2 | Ordinateur, mode Immersive : passer la souris sur une carte | inclinaison légère vers le pointeur, lumière qui suit, ondes et indicateur ; retour en place à la sortie |
| C3 | Comparer trois cartes avec SMARTE | nom, prix TTC et note identiques ; un article sans avis publié n'affiche aucune note |
| C4 | « Ajouter » depuis une carte au repos, puis depuis une carte active | l'article entre dans le panier, le compteur augmente, le message est annoncé ; aucune commande dans SMARTE ; la carte ne change pas d'état |
| C5 | Clavier seul : tabuler jusqu'à une carte, Entrée, Tab vers « Ajouter », Échap | focus visible ; la carte s'active, le bouton est atteint, Échap la referme |
| C6 | Réglage « réduire les animations » (système ou bouton de la vitrine), dans chaque mode | aucun mouvement ; l'état actif se voit par la bordure et la lumière |
| C7 | Articles de deux univers (par exemple ELM et TEL) | couleurs d'accent différentes, texte du bouton lisible |
| C8 | Article sans photo, nom très long | vignette « Photo à venir », texte coupé sans chevauchement |
| C9 | Écran de 320 pixels de large | une seule colonne |
| C10 | Vitrine GTA | cartes de cours inchangées |
| C11 | Profil mobile de mesure (4G lente) sur la liste du catalogue | contenu principal en moins de 2,5 s ; au plus 30 Ko compressés ajoutés |

## Contrôles automatiques attendus

- Liste publique : `univers`, `accroche`, `avis` présents ; avis non publiés ignorés ; `null` sans donnée ([contrat](contracts/listepublique.md)).
- Parcours : C1, C4, C5, C6 et C9 automatisés ; contrôle d'accessibilité sans violation grave sur la page des cartes.
