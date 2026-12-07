import { createHash } from "node:crypto";
import { publierEvenement } from "./base.js";
import type { Client } from "./base.js";
import type { DonneesCatalogue, FicheCatalogue } from "./cataloguefiches.js";
import { verrouillerCatalogue } from "./cataloguefiches.js";
import { installerTaxonomie } from "./cataloguetaxonomie.js";
import { canonique, controlerLot, type DiagnosticCatalogue } from "./cataloguevalidation.js";
import { ErreurApi, type Contexte } from "./serveur.js";

type Cible = { cle: string; revision: number | null };
type Effet = { id: string; cle: string; revision: number; avant: FicheCatalogue | null };
type Recu = { id: string; etat: string; parents: number; variantes: number; inchanges: number };
export interface CorpsLot {
  versionSchema: 1;
  origine: string;
  fiches: unknown[];
}
interface LotCatalogue {
  id: string;
  empreinte: string;
  etat: "valide" | "invalide" | "applique" | "annule";
  contenu: { lot: CorpsLot; cibles: Cible[] };
  diagnostics: DiagnosticCatalogue[];
  effets: Effet[] | null;
  recu: Recu | null;
}

function apercu(lot: LotCatalogue, page = 1, limite = 100) {
  const { id, empreinte, etat, diagnostics, recu } = lot;
  const lignesEnErreur = new Set(diagnostics.filter((d) => d.gravite === "erreur").map((d) => d.ligne)).size;
  return { id, empreinte, etat, diagnostics: diagnostics.slice((page - 1) * limite, page * limite), recu,
    pagesDiagnostics: Math.max(1, Math.ceil(diagnostics.length / limite)), pageDiagnostics: page,
    compteurs: { recues: lot.contenu.lot.fiches.length, erreurs: lignesEnErreur } };
}

async function lireLot(c: Client, branche: string, id: string): Promise<LotCatalogue> {
  const { rows: [lot] } = await c.query<LotCatalogue>(
    "select * from catalogue_lots where id = $1 and branche_id = $2", [id, branche],
  );
  if (!lot) throw new ErreurApi(404, "introuvable");
  return lot;
}

export async function lireApercu(c: Client, branche: string, id: string, page?: number, limite?: number) {
  return apercu(await lireLot(c, branche, id), page, limite);
}

export async function preparerLot(ctx: Contexte, branche: string, corps: CorpsLot) {
  const c = ctx.client;
  const empreinte = createHash("sha256").update(JSON.stringify(canonique(corps))).digest("hex");
  await verrouillerCatalogue(c, branche);
  const { rows: [connu] } = await c.query<LotCatalogue>(
    "select * from catalogue_lots where branche_id = $1 and version_schema = $2 and empreinte = $3", [branche, corps.versionSchema, empreinte],
  );
  if (connu) return apercu(connu);
  const { diagnostics, cibles } = await controlerLot(c, branche, corps.fiches);
  const etat = diagnostics.some((d) => d.gravite === "erreur") ? "invalide" : "valide";
  const { rows: [lot] } = await c.query<LotCatalogue>(
    `insert into catalogue_lots (organisation_id, branche_id, auteur_id, version_schema, empreinte, etat, contenu, diagnostics)
     values (org_courante(), $1, $2, $3, $4, $5, $6, $7) returning *`,
    [branche, ctx.utilisateurId, corps.versionSchema, empreinte, etat, JSON.stringify({ lot: corps, cibles }), JSON.stringify(diagnostics)],
  );
  return apercu(lot!);
}

export async function appliquerLot(c: Client, branche: string, id: string, empreinte: string) {
  await verrouillerCatalogue(c, branche);
  const lot = await lireLot(c, branche, id);
  if (lot.empreinte !== empreinte) throw new ErreurApi(409, "catalogue_revision");
  if (lot.etat === "applique") return lot.recu;
  if (lot.etat === "invalide") throw new ErreurApi(422, "catalogue_lot_invalide", lot.diagnostics);
  if (lot.etat !== "valide") throw new ErreurApi(409, "catalogue_revision");
  const fiches = lot.contenu.lot.fiches as DonneesCatalogue[];
  const { diagnostics, cibles } = await controlerLot(c, branche, fiches);
  if (diagnostics.some((d) => d.gravite === "erreur")) throw new ErreurApi(409, "catalogue_revision", diagnostics);
  const attendues = new Map(lot.contenu.cibles.map((x) => [x.cle, x.revision]));
  if (cibles.some((x) => x.revision !== attendues.get(x.cle))) throw new ErreurApi(409, "catalogue_revision");
  await installerTaxonomie(c, branche);
  const { rows } = await c.query<FicheCatalogue>(
    `select id, cle, slug, famille, revision, statut, donnees, publication, revision_publiee
     from catalogue_fiches where branche_id = $1 and cle = any($2::text[])`,
    [branche, fiches.map((f) => f.cle)],
  );
  const precedentes = new Map(rows.map((f) => [f.cle, f]));
  const effets: Effet[] = [];
  for (const f of fiches) {
    const avant = precedentes.get(f.cle) ?? null;
    if (avant && JSON.stringify(canonique(avant.donnees)) === JSON.stringify(canonique(f))) continue;
    if (f.demo && avant?.publication) throw new ErreurApi(409, "catalogue_revision");
    const { rows: [e] } = await c.query<{ id: string; revision: number }>(
      `insert into catalogue_fiches (organisation_id, branche_id, cle, slug, famille, statut, donnees)
       values (org_courante(), $1, $2, $3, $4, $5, $6)
       on conflict (organisation_id, branche_id, cle) do update
       set slug = excluded.slug, famille = excluded.famille, statut = excluded.statut, donnees = excluded.donnees,
           revision = catalogue_fiches.revision + 1, maj_le = now()
       returning id, revision`,
      [branche, f.cle, f.slug, f.famille, f.demo ? "demo" : "brouillon", JSON.stringify(f)],
    );
    effets.push({ ...e!, cle: f.cle, avant });
  }
  const recu: Recu = { id, etat: "applique", parents: fiches.length, variantes: fiches.reduce((n, f) => n + f.variantes.length, 0),
    inchanges: fiches.length - effets.length };
  await c.query("update catalogue_lots set etat = 'applique', effets = $2, recu = $3 where id = $1", [id, JSON.stringify(effets), recu]);
  await publierEvenement(c, "catalogue.lot_applique", { id, branche, parents: recu.parents });
  return recu;
}

export async function annulerLot(c: Client, branche: string, id: string, option: { apercu?: boolean; empreinte?: string }) {
  await verrouillerCatalogue(c, branche);
  const lot = await lireLot(c, branche, id);
  if (lot.etat === "annule") return { id, etat: lot.etat, conflits: [] };
  if (lot.etat !== "applique" || (!option.apercu && option.empreinte !== lot.empreinte)) throw new ErreurApi(409, "catalogue_revision");
  const effets = lot.effets ?? [];
  const ids = effets.map((e) => e.id);
  const { rows } = await c.query<{ id: string; revision: number }>(
    "select id, revision from catalogue_fiches where id = any($1::uuid[])", [ids],
  );
  const versions = new Map(rows.map((r) => [r.id, r.revision]));
  const conflits = effets.filter((e) => versions.get(e.id) !== e.revision).map((e) => e.cle);
  const crees = effets.filter((e) => !e.avant).map((e) => e.cle);
  const { rows: dependances } = await c.query<{ cle: string }>(
    `select cle from catalogue_fiches where branche_id = $1 and not (id = any($2::uuid[]))
     and exists (select 1 from jsonb_array_elements(coalesce(donnees->'relations', '[]'::jsonb)
       || coalesce(publication->'relations', '[]'::jsonb)) relation
       where coalesce(relation->>'cible', relation #>> '{}') = any($3::text[]))`,
    [branche, ids, crees],
  );
  conflits.push(...dependances.map((e) => e.cle));
  if (option.apercu) return { id, etat: lot.etat, conflits, fiches: effets.length };
  if (conflits.length) throw new ErreurApi(409, "catalogue_revision", { conflits });
  for (const e of effets) {
    if (!e.avant) {
      await c.query("delete from catalogue_fiches where id = $1", [e.id]);
      continue;
    }
    await c.query(
      `update catalogue_fiches set slug = $2, famille = $3, statut = $4, donnees = $5,
       publication = $6, revision_publiee = $7, revision = revision + 1, maj_le = now() where id = $1`,
      [e.id, e.avant.slug, e.avant.famille, e.avant.statut, e.avant.donnees, e.avant.publication, e.avant.revision_publiee],
    );
  }
  await c.query("update catalogue_lots set etat = 'annule' where id = $1", [id]);
  await publierEvenement(c, "catalogue.lot_annule", { id, branche });
  return { id, etat: "annule", conflits };
}
