import type { Client } from "./base.js";
import type { OffreCatalogue } from "./cataloguerecherche.js";

export interface DefinitionCatalogue {
  famille: string;
  nom: string;
  type: "texte" | "nombre" | "booleen";
  unite?: string;
  multiple?: boolean;
  obligatoire?: boolean;
  filtrable?: boolean;
  comparable?: boolean;
  public?: boolean;
}

export async function definitionsCatalogue(c: Client, branche: string): Promise<DefinitionCatalogue[]> {
  return (await c.query<DefinitionCatalogue>(
    "select famille, nom, type, unite, multiple, obligatoire, filtrable, comparable, public from catalogue_attributs where branche_id = $1 order by famille, nom",
    [branche],
  )).rows;
}

export function criteresComparaison(sku: OffreCatalogue, definitions: DefinitionCatalogue[]) {
  const famille = sku.famille_catalogue ?? sku.categorie_erp ?? sku.parent;
  const schema = definitions.filter((d) => d.famille === sku.famille_catalogue);
  if (schema.length || sku.qualifie) return { famille, criteres: schema.filter((d) => d.public && d.comparable !== false)
    .map((d) => {
      const valeur = Object.hasOwn(sku.attributs ?? {}, d.nom) ? sku.attributs?.[d.nom] : undefined;
      return { nom: d.nom, unite: d.unite || null, valeur: validerValeurCatalogue(d, valeur) ? valeur ?? null : null };
    }) };
  return { famille, criteres: Object.entries(sku.attributs ?? {}).map(([nom, valeur]) => ({ nom, unite: null, valeur })) };
}

export function validerValeurCatalogue(definition: DefinitionCatalogue, valeur: unknown): boolean {
  if (valeur === undefined) return !definition.obligatoire;
  const valeurs = definition.multiple && Array.isArray(valeur) ? valeur : [valeur];
  if (Boolean(definition.multiple) !== Array.isArray(valeur) || !valeurs.length || valeurs.length > 20) return false;
  return valeurs.every((v) =>
    definition.type === "nombre" ? typeof v === "number" && Number.isFinite(v)
      : definition.type === "booleen" ? typeof v === "boolean" : typeof v === "string" && v.trim().length > 0 && v.length <= 200);
}
