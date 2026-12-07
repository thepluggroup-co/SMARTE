import type { Client } from "./base.js";
import { definitionsCatalogue } from "./catalogueattributs.js";
import type { DonneesCatalogue } from "./cataloguefiches.js";
import { taxonomieCatalogue } from "./cataloguetaxonomie.js";

export async function exporterCatalogue(c: Client, branche: string, filtre: { famille?: string; statut?: string }) {
  const { rows: produits } = await c.query<{ id: string; statut: string; revision: number; donnees: DonneesCatalogue }>(
    `select id, statut, revision, donnees from catalogue_fiches where branche_id = $1
      and ($2::text is null or famille = $2 or split_part(famille, '-', 1) = $2)
      and ($3::text is null or statut = $3) order by cle`,
    [branche, filtre.famille ?? null, filtre.statut ?? null],
  );
  const taxonomie = await taxonomieCatalogue(c, branche);
  const variantes = produits.flatMap(({ id, donnees }) => donnees.variantes.map((v) => ({ parent: id, ...v })));
  const sources = produits.flatMap(({ id, donnees }) => (donnees.preuves ?? []).map((p) => ({ produit: id, ...p })));
  const relations = produits.flatMap(({ id, donnees }) => (donnees.relations ?? []).map((r) =>
    ({ ...(typeof r === "string" ? { cible: r } : r), produit: id })));
  const couverture = taxonomie.filter((n) => n.rang === 1).map((n) => {
    const fiches = produits.filter((p) => p.donnees.famille.startsWith(n.code + "-"));
    return { code: n.code, familles: taxonomie.filter((f) => f.parent === n.code).length,
      chargees: fiches.length, demo: fiches.filter(({ statut }) => statut === "demo").length,
      publiees: fiches.filter(({ statut }) => statut === "publie").length };
  });
  const colonnes = ["Cle", "Slug", "Nom", "Famille", "SKU", "Produit ERP", "GTIN", "Marque", "Modele",
    "Description", "Attributs JSON", "Preuves JSON", "Relations JSON", "Statut", "Dimensions JSON"];
  const lignes = produits.flatMap(({ statut, donnees: p }) => p.variantes.map((v) => [
    p.cle, p.slug, p.nom, p.famille, v.code, v.produitId ?? "", v.gtin ?? "", p.marque ?? "", p.modele ?? "",
    p.description ?? "", JSON.stringify(v.attributs ?? {}), JSON.stringify(p.preuves ?? []), JSON.stringify(p.relations ?? []), statut,
    v.dimensions ? JSON.stringify(v.dimensions) : "",
  ]));
  const fichiers = {
    "categories.json": taxonomie.filter((n) => n.rang === 1),
    "families.json": taxonomie.filter((n) => n.rang >= 2),
    "brands.json": [...new Set(produits.flatMap(({ donnees }) => donnees.marque ? [donnees.marque] : []))].sort(),
    "attributes.json": { definitions: await definitionsCatalogue(c, branche),
      observes: [...new Set(variantes.flatMap((v) => Object.keys(v.attributs ?? {})))].sort() },
    "products.json": produits,
    "product-variants.json": variantes,
    "product-relations.json": relations,
    "product-prices.json": sources.filter((p) => p.type === "prix" || p.type === "prix_observe"),
    "product-trends.json": sources.filter((p) => p.type === "tendance"),
    "product-sources.json": sources,
    "catalogue-validation-report.json": { parents: produits.length, variantes: variantes.length, couverture },
  };
  return { fichiers, tableur: [colonnes, ...lignes] };
}
