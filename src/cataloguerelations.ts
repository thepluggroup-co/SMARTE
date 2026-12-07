import type { Client } from "./base.js";
import { ARTICLE_EN_LIGNE } from "./canalenligne.js";
import type { RelationCatalogue } from "./cataloguefiches.js";

export async function relationsPubliees(c: Client, branche: string, parent: string, sources: { id: string; code: string }[]) {
  const ids = new Map(sources.map(({ id, code }) => [code.toUpperCase(), id]));
  const { rows } = await c.query<{ slug: string; nom: string; type: RelationCatalogue["type"] | null; motif: string | null;
    source: string | null; cible: string | null }>(
    `select distinct f.publication->>'slug' as slug, f.publication->>'nom' as nom, r->>'type' as type,
       r->>'justification' as motif, upper(r->>'skuSource') as source,
       case when r ? 'skuCible' then offre.id end as cible
     from catalogue_fiches origine
     cross join lateral jsonb_array_elements(origine.publication->'relations') r
     join catalogue_fiches f on f.branche_id = origine.branche_id and f.cle = coalesce(r->>'cible', r #>> '{}')
     join lateral (
       select p.id from catalogue_skus s join produits p on p.id = s.produit_id
       where s.fiche_id = f.id and s.visible and ${ARTICLE_EN_LIGNE} and entite_branche(p.entite_id) = $1
         and (r->>'skuCible' is null or upper(p.code) = upper(r->>'skuCible'))
       order by p.id limit 1
     ) offre on true
     where origine.id = $2 and origine.branche_id = $1 and f.publication is not null
       and (r->>'skuSource' is null or upper(r->>'skuSource') = any($3::text[]))
       and (jsonb_typeof(r) = 'string' or exists (
         select 1 from jsonb_array_elements(origine.publication->'preuves') p
         where p->>'type' = 'relation' and p->>'reference' = r->>'preuve'
           and p->>'date' <= (now() at time zone 'Africa/Douala')::date::text
           and coalesce(p->>'expireLe', '9999-12-31') >= (now() at time zone 'Africa/Douala')::date::text
       ))
     order by nom, slug, type, source, cible, motif limit 50`,
    [branche, parent, [...ids.keys()]],
  );
  return rows.map(({ slug, nom, type, motif, source, cible }) => ({ slug, nom,
    ...(type && { type }), motif: motif ?? "Référence associée dans le catalogue",
    ...(source && { skuSource: ids.get(source) }), ...(cible && { skuCible: cible }),
  }));
}
