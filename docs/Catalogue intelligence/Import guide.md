# Importer et vérifier un lot GLOMARI

Dans Stocks, ouvrir **Qualification catalogue**. Déposer un manifeste JSON ou un tableur, examiner les diagnostics et cliquer sur **Appliquer en brouillon**. Depuis un dossier, soumettre, vérifier et approuver le dossier avant publication. Chaque transition demande un motif.

Le formulaire **Consulter un lot** rouvre les diagnostics avec la référence du lot. Le filtre **Univers des indicateurs** actualise les scores et couvre les familles du périmètre choisi.

Les colonnes obligatoires du tableur sont Cle, Slug, Nom, Famille et SKU. Une ligne correspond à un SKU. Pour plusieurs variantes d’un parent, répéter la clé et les informations du parent. L’export Excel ou CSV fournit l’ordre des colonnes. Le manifeste JSON accepte un maximum de 500 parents et une taille de 5 Mio par lot.

Le terminal peut préparer, appliquer, exporter et prévisualiser ou exécuter l’annulation. Renseigner localement `SMARTE_CATALOGUE_JETON` pour un compte habilité et `SMARTE_CATALOGUE_URL` pour la cible.

```powershell
node --import tsx scripts/catalogueimport.ts preparer integrations/glomari/catalogue/lotpilote.json
node --import tsx scripts/catalogueimport.ts appliquer ID_LOT EMPREINTE
node --import tsx scripts/catalogueimport.ts exporter DOSSIER_EXPORT
node --import tsx scripts/catalogueimport.ts apercu-annulation ID_LOT
node --import tsx scripts/catalogueimport.ts annuler ID_LOT EMPREINTE
```

L’interface télécharge le classeur Excel. L’exécuteur produit JSON et CSV. L’annulation refuse les conflits de révision et les dépendances apparues après l’application.

Le pilote Samsung et le lot `lotunivers.json` ont été importés dans l’aperçu local. Le rejeu de chacun rend le même reçu. Le dossier `integrations/glomari/catalogue/exports` contient la photographie commune des neuf parents en brouillon et de leurs dix lignes de variante. [Rapprochement des lots](<Validation report.md>)
