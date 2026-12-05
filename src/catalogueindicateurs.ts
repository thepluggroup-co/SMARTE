import type { Client } from "./base.js";
import type { DonneesCatalogue } from "./cataloguefiches.js";
import { preuvesManquantes } from "./cataloguepreuves.js";
import { qualificationTendance } from "./cataloguetendances.js";
import { taxonomieCatalogue } from "./cataloguetaxonomie.js";

export async function calculerIndicateurs(c: Client, branche: string, univers?: string) {
  const { rows: [d] } = await c.query<{ jour: string }>("select (now() at time zone 'Africa/Douala')::date::text as jour");
  const jour = d!.jour;
  const { rows } = await c.query<{ id: string; statut: string; publication: DonneesCatalogue | null; stock: boolean; donnees: DonneesCatalogue }>(
    `select f.id, f.statut, f.publication, f.donnees,
       exists (select 1 from catalogue_skus s join produits p on p.id = s.produit_id and p.actif and p.suivi_stock
         join config_canal k on k.entite_id = s.branche_id and k.actif
         join lieux_canal l on l.config_id = k.id and l.actif
         join entites e on e.id = l.entite_id and e.actif
         where s.fiche_id = f.id and s.visible and catalogue_visible(p.id, s.branche_id) and quantite_vendable(e.id, p.id) > 0) as stock
     from catalogue_fiches f where f.branche_id = $1 and ($2::text is null or split_part(f.famille, '-', 1) = $2)
     order by f.cle`, [branche, univers ?? null],
  );
  const parFamille: Record<string, number> = {};
  let aQualifier = 0, publiees = 0, pretes = 0, demos = 0, archivees = 0;
  const dossiers = [];
  for (const d of rows) {
    if (d.statut === "demo") { demos++; continue; }
    if (d.statut === "archive") { archivees++; continue; }
    const f = d.donnees;
    const preuves = preuvesManquantes(f, jour);
    const medias = f.preuves?.some((p) => p.type === "media" && p.date <= jour && (!p.expireLe || p.expireLe >= jour));
    const qualite = {
      identification: f.marque && f.modele ? 20 : 10,
      classement: f.famille ? 15 : 0,
      presentation: f.description ? 15 : 0,
      attributs: f.variantes.every((v) => Object.keys(v.attributs ?? {}).length > 0) ? 15 : 0,
      preuves: Math.round(20 / Math.max(4, preuves.length + 1) * Math.max(0, 4 - preuves.length)),
      medias: medias ? 15 : 0,
    };
    const recommandations = [...preuves.map((p) => `Compléter la preuve « ${p} »`),
      ...(!medias ? ["Vérifier les droits du média"] : []), ...(!d.stock ? ["Vérifier la disponibilité par lieu"] : [])];
    parFamille[f.famille] = (parFamille[f.famille] ?? 0) + 1;
    if (preuves.length) aQualifier++;
    if (d.publication) publiees++;
    if (d.publication && d.stock && !preuvesManquantes(d.publication, jour).length) pretes++;
    if (dossiers.length < 100) dossiers.push({ id: d.id, nom: f.nom, famille: f.famille, statut: d.statut,
      scoreQualite: Math.min(100, Object.values(qualite).reduce((n, v) => n + v, 0)), qualite,
      scorePreparation: Math.max(0, 100 - preuves.length * 15 - (d.stock ? 0 : 25)), tendance: qualificationTendance(f, jour), recommandations });
  }
  const familles = (await taxonomieCatalogue(c, branche)).filter((n) => n.rang === 2 && (!univers || n.parent === univers));
  return { version: 1, jour, chargees: rows.length, demonstrations: demos, archivees, aQualifier, publiees, pretes,
    lacunes: familles.filter((f) => !parFamille[f.code]).map(({ code, nom }) => ({ code, nom })), dossiers };
}
