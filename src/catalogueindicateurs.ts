import type { Client } from "./base.js";
import type { DonneesCatalogue, PreuveCatalogue } from "./cataloguefiches.js";
import { preuvesManquantes } from "./cataloguepreuves.js";
import { qualificationTendance } from "./cataloguetendances.js";
import { taxonomieCatalogue } from "./cataloguetaxonomie.js";

export async function calculerIndicateurs(c: Client, branche: string, univers?: string) {
  const { rows: [d] } = await c.query<{ jour: string }>("select (now() at time zone 'Africa/Douala')::date::text as jour");
  const jour = d!.jour;
  const { rows: lieux } = await c.query<{ id: string; nom: string }>(
    `select l.entite_id as id, l.nom_public as nom from lieux_canal l
     join config_canal k on k.id = l.config_id and k.actif join entites e on e.id = l.entite_id and e.actif
     where k.entite_id = $1 and l.actif order by l.nom_public, l.entite_id`, [branche],
  );
  const { rows } = await c.query<{ id: string; statut: string; publication: DonneesCatalogue | null; lieux: string[]; donnees: DonneesCatalogue }>(
    `select f.id, f.statut, f.publication, f.donnees,
       array(select distinct e.id::text from catalogue_skus s join produits p on p.id = s.produit_id and p.actif and p.suivi_stock
         join config_canal k on k.entite_id = s.branche_id and k.actif
         join lieux_canal l on l.config_id = k.id and l.actif
         join entites e on e.id = l.entite_id and e.actif
         where s.fiche_id = f.id and s.visible and catalogue_visible(p.id, s.branche_id) and quantite_vendable(e.id, p.id) > 0) as lieux
     from catalogue_fiches f where f.branche_id = $1 and ($2::text is null or split_part(f.famille, '-', 1) = $2)
     order by f.cle`, [branche, univers ?? null],
  );
  const valide = (p: PreuveCatalogue) => p.date <= jour && (!p.expireLe || p.expireLe >= jour);
  const familles = (await taxonomieCatalogue(c, branche)).filter((n) => n.rang === 2 && (!univers || n.parent === univers));
  const parFamille = new Map<string, { chargees: number; aQualifier: number; publiees: number; pretes: number }>();
  const prix = { valides: 0, observes: 0, estimes: 0, sansPrix: 0 };
  let aQualifier = 0, publiees = 0, pretes = 0, demos = 0, archivees = 0, fournisseurs = 0;
  const dossiers = [];
  for (const d of rows) {
    if (d.statut === "demo") { demos++; continue; }
    if (d.statut === "archive") { archivees++; continue; }
    const f = d.donnees;
    const preuves = preuvesManquantes(f, jour);
    const courantes = (f.preuves ?? []).filter(valide);
    const medias = courantes.some((p) => p.type === "media");
    const stock = d.lieux.length > 0;
    const qualite = {
      identification: f.marque && f.modele ? 20 : 10,
      classement: f.famille ? 15 : 0,
      presentation: f.description ? 15 : 0,
      attributs: f.variantes.every((v) => Object.keys(v.attributs ?? {}).length > 0) ? 15 : 0,
      preuves: Math.round(20 / Math.max(4, preuves.length + 1) * Math.max(0, 4 - preuves.length)),
      medias: medias ? 15 : 0,
    };
    const recommandations = [...preuves.map((p) => `Compléter la preuve « ${p} »`),
      ...(!medias ? ["Vérifier les droits du média"] : []), ...(!stock ? ["Vérifier la disponibilité par lieu"] : [])];
    // Prix : le plus sûr des prix en cours compte (validé, puis observé, puis estimé).
    const prixObserves = courantes.filter((p) => p.type === "prix" && Number.isInteger(p.montant))
      .map(({ montant, nature, canal, unite, zone, date }) => ({ montant, nature: nature ?? "observe", canal, unite, zone, date }));
    const natures = new Set(prixObserves.map((p) => p.nature));
    prix[natures.has("valide") ? "valides" : natures.has("observe") ? "observes" : natures.has("estime") ? "estimes" : "sansPrix"]++;
    const fournisseur = courantes.some((p) => p.type === "fournisseur");
    if (fournisseur) fournisseurs++;
    const enLigne = !!d.publication && stock && !preuvesManquantes(d.publication, jour).length;
    const famille = parFamille.get(f.famille) ?? { chargees: 0, aQualifier: 0, publiees: 0, pretes: 0 };
    famille.chargees++;
    if (preuves.length) { aQualifier++; famille.aQualifier++; }
    if (d.publication) { publiees++; famille.publiees++; }
    if (enLigne) { pretes++; famille.pretes++; }
    parFamille.set(f.famille, famille);
    if (dossiers.length < 100) dossiers.push({ id: d.id, nom: f.nom, famille: f.famille, statut: d.statut,
      scoreQualite: Math.min(100, Object.values(qualite).reduce((n, v) => n + v, 0)), qualite,
      scorePreparation: Math.max(0, 100 - preuves.length * 15 - (stock ? 0 : 25)), manquants: preuves,
      preparation: { enLigne, lieux: lieux.map((l) => ({ ...l, disponible: d.lieux.includes(l.id) })) },
      prixObserves, fournisseur, tendance: qualificationTendance(f, jour), recommandations });
  }
  const noms = new Map(familles.map((n) => [n.code, n.nom]));
  const ventilation = [...parFamille].map(([code, v]) => ({ code, nom: noms.get(code) ?? code, ...v }))
    .sort((a, b) => a.code.localeCompare(b.code));
  const qualifiees = rows.length - demos - archivees;
  return { version: 1, jour, chargees: rows.length, demonstrations: demos, archivees, aQualifier, publiees, pretes,
    lacunes: familles.filter((f) => !parFamille.has(f.code)).map(({ code, nom }) => ({ code, nom })), ventilation,
    lieux, prix, sourcing: { avecFournisseur: fournisseurs, sansFournisseur: qualifiees - fournisseurs }, dossiers };
}
