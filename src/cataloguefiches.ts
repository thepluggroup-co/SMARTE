import type { Client } from "./base.js";
import { ErreurApi } from "./serveur.js";

export interface PreuveCatalogue {
  type: string;
  reference: string;
  date: string;
  expireLe?: string;
  montant?: number;
  devise?: "XAF";
  nature?: "observe" | "estime" | "valide";
  canal?: string;
  unite?: string;
  zone?: string;
}

export interface VarianteCatalogue {
  code: string;
  attributs?: Record<string, string | number | boolean | (string | number | boolean)[]>;
  produitId?: string;
  gtin?: string;
  dimensions?: { largeurMm: number; profondeurMm: number; hauteurMm: number; preuve: string };
  modele3d?: { fichier: string; preuve: string };
  notice?: { fichier: string; preuve: string };
}

export const fichierModeleCatalogue = /^[a-z0-9][a-z0-9_-]{0,99}\.glb$/;
export const fichierNoticeCatalogue = /^[a-z0-9][a-z0-9_-]{0,99}\.pdf$/;

export const typesRelationCatalogue = ["complement", "alternative", "compatibilite"] as const;
export interface RelationCatalogue {
  cible: string;
  type: typeof typesRelationCatalogue[number];
  preuve: string;
  justification: string;
  skuSource?: string;
  skuCible?: string;
}

export interface DonneesCatalogue {
  cle: string;
  slug: string;
  nom: string;
  famille: string;
  marque?: string;
  modele?: string;
  description?: string;
  usages?: string[];
  categoriesSecondaires?: string[];
  relations?: (string | RelationCatalogue)[];
  variantes: VarianteCatalogue[];
  preuves?: PreuveCatalogue[];
  details?: Record<string, unknown>;
  demo?: boolean;
}

export interface FicheCatalogue {
  id: string;
  cle: string;
  slug: string;
  famille: string;
  revision: number;
  statut: string;
  donnees: DonneesCatalogue;
  publication: DonneesCatalogue | null;
  revision_publiee: number | null;
}

export async function verrouillerCatalogue(c: Client, branche: string) {
  await c.query("select pg_advisory_xact_lock(hashtextextended('catalogue:' || $1::text, 0))", [branche]);
}

export async function lireFiche(c: Client, branche: string, id: string, verrou = false): Promise<FicheCatalogue> {
  const { rows: [fiche] } = await c.query<FicheCatalogue>(
    `select id, cle, slug, famille, revision, statut, donnees, publication, revision_publiee
     from catalogue_fiches where id = $1 and branche_id = $2 ${verrou ? "for update" : ""}`,
    [id, branche],
  );
  if (!fiche) throw new ErreurApi(404, "introuvable");
  return fiche;
}

export async function rectifierNom(c: Client, branche: string, id: string, revision: number, nom: string): Promise<FicheCatalogue> {
  await verrouillerCatalogue(c, branche);
  const fiche = await lireFiche(c, branche, id, true);
  if (fiche.revision !== revision) throw new ErreurApi(409, "catalogue_revision");
  if (!nom.trim() || fiche.statut === "demo" || fiche.statut === "archive") throw new ErreurApi(400, "donnees_invalides");
  const { rows: [miseAJour] } = await c.query<FicheCatalogue>(
    `update catalogue_fiches set donnees = jsonb_set(donnees, '{nom}', to_jsonb($2::text)),
       revision = revision + 1, statut = 'brouillon', maj_le = now()
     where id = $1 returning id, cle, slug, famille, revision, statut, donnees, publication, revision_publiee`,
    [id, nom.trim()],
  );
  return miseAJour!;
}
