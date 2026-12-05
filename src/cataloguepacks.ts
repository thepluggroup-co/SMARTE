import type { Client } from "./base.js";
import { offresCatalogue } from "./cataloguerecherche.js";

export interface ComposantPack { sku: string; quantite: number; essentiel?: boolean; alternatives?: string[] }

export async function composantsPublies(c: Client, branche: string, composants: ComposantPack[]) {
  const ids = [...new Set(composants.flatMap((p) => [p.sku, ...(p.alternatives ?? [])]).map((sku) => sku.toLowerCase()))];
  if (!ids.length) return [];
  const refs = await offresCatalogue(c, branche, { ids });
  const parId = new Map(refs.map((p) => [p.id, p]));
  const { rows } = await c.query<{ id: string }>(
    `select distinct p.id from produits p cross join lieux_canal l
     join config_canal k on k.id = l.config_id and k.actif
     join entites e on e.id = l.entite_id and e.actif
     where k.entite_id = $1 and l.actif and p.id = any($2::uuid[])
       and quantite_vendable(e.id, p.id) > 0`, [branche, refs.map((r) => r.id)],
  );
  const stock = new Set(rows.map((p) => p.id));
  const publicSku = (valeur: string) => {
    const sku = valeur.toLowerCase();
    const p = parId.get(sku);
    if (!p) return null;
    return { sku, slug: p.slug, nom: p.nom, prixTtc: p.prix, unite: p.unite, ...(p.dimensions && { dimensions: p.dimensions }), disponible: stock.has(sku) };
  };
  return composants.map((p) => {
    const article = publicSku(p.sku);
    const base = { sku: p.sku.toLowerCase(), essentiel: p.essentiel === true, quantite: p.quantite };
    if (!article) return { ...base, indisponible: true };
    return { ...base, ...article, alternatives: (p.alternatives ?? []).flatMap((a) => {
      const alternative = publicSku(a);
      return alternative ? [alternative] : [];
    }) };
  });
}
