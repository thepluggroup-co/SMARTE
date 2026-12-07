import { readFile } from "node:fs/promises";
import type { Client } from "./base.js";

export interface NoeudCatalogue {
  code: string;
  nom: string;
  parent: string | null;
  rang: number;
  actif?: boolean;
}

const dossier = new URL("../integrations/glomari/catalogue/", import.meta.url);
const lire = async (nom: string) => JSON.parse(await readFile(new URL(nom, dossier), "utf8")) as NoeudCatalogue[];
const [univers, familles] = await Promise.all([lire("categories.json"), lire("families.json")]);
const standard = [...univers, ...familles];

export async function taxonomieCatalogue(c: Client, branche: string): Promise<NoeudCatalogue[]> {
  const noeuds = new Map(standard.map((n) => [n.code, n]));
  const { rows } = await c.query<NoeudCatalogue>(
    "select code, nom, parent, rang, actif from catalogue_taxonomie where branche_id = $1 order by rang, code", [branche],
  );
  for (const n of rows) noeuds.set(n.code, n);
  return [...noeuds.values()];
}

export async function installerTaxonomie(c: Client, branche: string): Promise<void> {
  for (const groupe of [univers, familles]) {
    await c.query(
      `insert into catalogue_taxonomie (organisation_id, branche_id, code, nom, parent, rang)
       select org_courante(), $1, t.code, t.nom, t.parent, t.rang
       from jsonb_to_recordset($2) as t(code text, nom text, parent text, rang integer)
       on conflict do nothing`,
      [branche, JSON.stringify(groupe)],
    );
  }
}
