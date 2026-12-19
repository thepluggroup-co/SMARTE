# Parcours GTA et GLOMARI

Depuis un cours public GTA, le visiteur ouvre les équipements associés, passe à la vitrine GLOMARI puis configure le pack. Depuis un pack, il peut ouvrir le cours GTA et ses modalités. Le lien transmet seulement les références publiques nécessaires. L’inscription est traitée par le parcours GTA.

Une passerelle relie un cours publié à la compétence visée (`competence`) et au slug d’un pack GLOMARI publié (`cible`). Depuis le cours, « Équipements associés » mène à ce pack. Si le pack est archivé ou hors période, la passerelle reste lisible mais ne propose plus de lien.

La recette de contrat associe un cours publié à un pack, vérifie les deux projections et contrôle un SKU retiré. Dans Chrome, le test publie un pack de recette, sauvegarde et reprend son budget, ouvre la fiche GTA, revient par les équipements associés et ajoute le SKU au panier. Le pack est archivé à la fin du test. [Parcours automatisé](../../tests/parcours/packs.spec.ts)
