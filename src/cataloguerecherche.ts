import { createHash } from "node:crypto";
import type { Client } from "./base.js";
import { ARTICLE_EN_LIGNE } from "./canalenligne.js";
import { taxonomieCatalogue } from "./cataloguetaxonomie.js";
import { ErreurApi } from "./serveur.js";

export type TriCatalogue = "pertinence" | "prix_asc" | "prix_desc" | "nom";
export interface FiltreCatalogue {
  q?: string; categorie?: string; marque?: string; usage?: string; attribut?: string;
  prixMin?: number; prixMax?: number; lieu?: string; disponible?: boolean;
  tri?: TriCatalogue; limite?: number; curseur?: string;
}

export interface OffreCatalogue {
  id: string;
  parent: string;
  slug: string;
  titre: string;
  nom: string;
  code: string;
  marque: string | null;
  categorie: string | null;
  famille_catalogue: string | null;
  categorie_erp: string | null;
  qualifie: boolean;
  accroche: string | null;
  prix: number;
  unite: string;
  dimensions: { largeurMm: number; profondeurMm: number; hauteurMm: number } | null;
  attributs: Record<string, string | number | boolean>;
  garantie: number | null;
  version: string | null;
  photo: number | null;
  photos: { position: number; version: string }[] | null;
  type_colis: string | null;
  modele_3d: string | null;
}

const synonymes: Record<string, string[]> = {
  telephone: ["smartphone", "mobile"], smartphone: ["telephone", "mobile"],
  refrigerateur: ["frigo"], frigo: ["refrigerateur"], ordinateur: ["laptop", "pc"], laptop: ["ordinateur"],
};

const normalise = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("œ", "oe");

function recherche(q: string, plafond?: number) {
  const normalisee = normalise(q);
  const motif = /\b(moins de|jusqu['’]?a|maximum|max)\s+(\d+(?:[ .\u00a0\u202f]\d{3})*)\s*(?:fcfa|xaf)?\b/u;
  const budget = normalisee.match(motif);
  const somme = budget ? Number(budget[2]!.replace(/\D/g, "")) : undefined;
  const max = somme !== undefined && Number.isSafeInteger(somme)
    ? Math.min(plafond ?? somme, somme - (budget?.[1] === "moins de" ? 1 : 0))
    : plafond;
  const mots = [...new Set(normalisee.replace(motif, " ").match(/[a-z0-9]+/g) ?? [])].slice(0, 12);
  return { mots: mots.map((m) => [m, ...(Object.hasOwn(synonymes, m) ? synonymes[m]! : [])]), max };
}

const colonnes = `p.id, p.code, p.nom,
  case when f.publication is null then p.attributs else coalesce(attributs_publics.valeurs, '{}'::jsonb) end as attributs,
  p.garantie_mois as garantie,
  coalesce(s.fiche_id, p.parent_id, p.id) as parent,
  coalesce(f.publication->>'slug', coalesce(p.parent_id, p.id)::text) as slug,
  coalesce(f.publication->>'nom', modele.nom, p.nom) as titre,
  coalesce(m.nom, f.publication->>'marque') as marque,
  coalesce(f.publication->>'famille', famille.code, g.nom) as categorie,
  coalesce(f.publication->>'description', v.description) as accroche,
  gp.nom as univers_erp,
  g.id as categorie_erp, gp.id as univers_id`;
const prixUnitaire = "catalogue_prix_unitaire(p.id, p.prix_vente, p.taux_taxe, p.paliers_actif and p.mode_palier = 'tranches')";
const jointures = `from produits p
  left join produits modele on modele.id = p.parent_id
  left join catalogue_skus s on s.produit_id = p.id and s.branche_id = $1
  left join catalogue_fiches f on f.id = s.fiche_id
  left join marques m on m.id = coalesce(p.marque_id, modele.marque_id) and m.actif
  left join categories_articles g on g.id = coalesce(p.categorie_id, modele.categorie_id) and g.actif and g.branche_id = $1
  left join categories_articles gp on gp.id = g.parent_id and gp.actif
  left join lateral (
    select code from catalogue_taxonomie t where t.branche_id = $1 and t.categorie_erp_id = g.id and t.actif order by t.rang desc, t.code limit 1
  ) famille on f.publication is null and g.id is not null
  left join lateral (
    select jsonb_object_agg(d.nom, a.valeur) as valeurs,
      jsonb_object_agg(d.nom, a.valeur) filter (where d.filtrable) as filtres
    from jsonb_array_elements(f.publication->'variantes') v(objet)
    cross join lateral jsonb_each(v.objet->'attributs') a(nom, valeur)
    join catalogue_attributs d on d.branche_id = $1 and d.famille = f.publication->>'famille' and d.nom = a.nom and d.public
    where lower(v.objet->>'produitId') = p.id::text
  ) attributs_publics on f.publication is not null
  left join textes_vente v on v.produit_id = p.id and v.statut = 'publie'`;
const photo = `left join lateral (
    select position as photo, (extract(epoch from maj_le) * 1000000)::bigint::text as version
    from photos_produits where produit_id = x.id and catalogue_media_visible(x.id) order by position limit 1
  ) media on true`;

export async function offresCatalogue(c: Client, branche: string, cible: { ids?: string[]; slug?: string }): Promise<OffreCatalogue[]> {
  const { rows } = await c.query<OffreCatalogue>(
    `with x as (
      select ${colonnes}, p.unite, p.type_colis, ${prixUnitaire} as prix,
        coalesce(f.publication->>'famille', famille.code) as famille_catalogue, (f.publication is not null) as qualifie,
        (select v->'modele3d'->>'fichier' from jsonb_array_elements(f.publication->'variantes') v
         where lower(v->>'produitId') = p.id::text and exists (
           select 1 from jsonb_array_elements(f.publication->'preuves') preuve
           where preuve->>'type' = 'media' and preuve->>'reference' = v->'modele3d'->>'preuve'
             and preuve->>'date' <= (now() at time zone 'Africa/Douala')::date::text
             and coalesce(preuve->>'expireLe', '9999-12-31') >= (now() at time zone 'Africa/Douala')::date::text
         ) limit 1) as modele_3d,
        (select jsonb_build_object('largeurMm', d->'largeurMm', 'profondeurMm', d->'profondeurMm', 'hauteurMm', d->'hauteurMm')
         from jsonb_array_elements(f.publication->'variantes') v, lateral (select v->'dimensions' as d) dims
         where lower(v->>'produitId') = p.id::text and jsonb_typeof(d) = 'object' and exists (
           select 1 from jsonb_array_elements(f.publication->'preuves') preuve
           where preuve->>'type' = 'dimensions' and preuve->>'reference' = d->>'preuve'
             and preuve->>'date' <= (now() at time zone 'Africa/Douala')::date::text
             and coalesce(preuve->>'expireLe', '9999-12-31') >= (now() at time zone 'Africa/Douala')::date::text
         ) limit 1) as dimensions ${jointures}
      where ${ARTICLE_EN_LIGNE} and entite_branche(p.entite_id) = $1
        and ($2::uuid[] is null or p.id = any($2))
        and ($3::text is null or f.publication->>'slug' = $3 or coalesce(p.parent_id, p.id)::text = $3
          or exists (select 1 from catalogue_alias a where a.branche_id = $1 and a.fiche_id = f.id and a.slug = $3))
    ) select x.*, media.* from x left join lateral (
      select (array_agg(position order by position))[1] as photo, (array_agg(version order by position))[1] as version,
        json_agg(m order by position) as photos
      from (
        select position, (extract(epoch from maj_le) * 1000000)::bigint::text as version
        from photos_produits where produit_id = x.id and catalogue_media_visible(x.id)
      ) m
    ) media on true order by x.prix, x.id limit 100`,
    [branche, cible.ids ?? null, cible.slug ?? null],
  );
  return rows;
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
type Ancre = { id: string; cle: string; contexte: string };

function lireAncre(curseur: string | undefined, contexte: string): Ancre | undefined {
  if (!curseur) return undefined;
  let ancre: Ancre;
  try { ancre = JSON.parse(Buffer.from(curseur, "base64url").toString("utf8")); }
  catch { throw new ErreurApi(400, "donnees_invalides"); }
  if (ancre?.contexte !== contexte) throw new ErreurApi(409, "curseur_perime");
  if (!uuid.test(ancre.id) || typeof ancre.cle !== "string" || ancre.cle.length > 200) throw new ErreurApi(400, "donnees_invalides");
  return ancre;
}

export async function chercherParents(c: Client, branche: string, filtre: FiltreCatalogue) {
  const { q = "", tri = "pertinence", limite = 24, curseur, prixMin, prixMax, categorie, marque, usage, attribut, lieu, disponible } = filtre;
  if (disponible && !lieu) throw new ErreurApi(400, "donnees_invalides");
  if (lieu) {
    const r = await c.query(`select 1 from lieux_canal l join config_canal k on k.id = l.config_id
      join entites e on e.id = l.entite_id where k.entite_id = $1 and k.actif and e.id = $2 and e.actif and l.actif`, [branche, lieu]);
    if (!r.rowCount) throw new ErreurApi(400, "lieu_invalide");
  }
  const { mots, max } = recherche([q, usage].filter(Boolean).join(" "), prixMax);
  const { rows: [d] } = await c.query<{ jour: string }>("select (now() at time zone 'Africa/Douala')::date::text as jour");
  const contexte = createHash("sha256").update(JSON.stringify([branche, d!.jour, q, tri, prixMin, max, categorie, marque, usage, attribut, lieu, disponible])).digest("hex");
  const ancre = lireAncre(curseur, contexte);
  let attributs: Record<string, string | number | boolean> | null = null;
  if (attribut) {
    try {
      const a = JSON.parse(attribut);
      if (!a || typeof a !== "object" || Array.isArray(a) || Object.keys(a).length > 12
        || Object.values(a).some((x) => !["string", "number", "boolean"].includes(typeof x))) {
        throw new Error();
      }
      attributs = a;
    } catch { throw new ErreurApi(400, "donnees_invalides"); }
  }
  const cle = tri === "nom" ? "lower(titre)" : tri === "prix_desc" || tri === "prix_asc" ? "prix" : "ordre";
  const montant = cle !== "lower(titre)";
  if (ancre && montant && !/^\d{1,16}$/.test(ancre.cle)) throw new ErreurApi(400, "donnees_invalides");
  const sens = tri === "prix_desc" ? "desc" : "asc";
  const comparaison = sens === "desc" ? "<" : ">";
  const { rows } = await c.query<{
    parent: string; slug: string; titre: string; marque: string | null; categorie: string | null; prix: number;
    sku_ids: string[]; id_photo: string; photo: number | null; version: string | null; cle: string; invalide: boolean;
    accroche: string | null; avis: { moyenne: number; nombre: number } | null;
  }>(
    `with recursive perimetre as (
      select id from entites where id = $1
      union all select e.id from entites e join perimetre p on p.id = e.parent_id
    ), bascule as (
      select exists (select 1 from catalogue_adoptions where branche_id = $1) as active
    ), promotions_courantes as (
      select distinct on (produit_id) produit_id, type, valeur from promotions where actif
        and (now() at time zone 'Africa/Douala')::date between debut and fin order by produit_id, cree_le desc, id desc
    ), x as (
      select ${colonnes},
        catalogue_ttc(p.prix_vente * coalesce(tarif.coefficient_base, 1) + coalesce(tarif.prix_paliers, 0),
          p.taux_taxe, promo.type, promo.valeur) as prix,
        catalogue_texte(concat_ws(' ', p.code, p.nom, modele.nom, f.publication->>'nom', m.nom, g.nom, gp.nom,
          (case when f.publication is null then p.attributs else attributs_publics.valeurs end)::text,
          f.publication->'usages', v.titre)) as texte,
        case when catalogue_texte(p.code) = catalogue_texte($10) then 0 else 1 end as ordre
      ${jointures}
      join perimetre e on e.id = p.entite_id
      cross join bascule
      left join catalogue_cohorte cohorte on cohorte.produit_id = p.id and cohorte.branche_id = $1
      left join promotions_courantes promo on promo.produit_id = p.id
      left join catalogue_paliers_unitaires tarif on tarif.organisation_id = p.organisation_id and tarif.produit_id = p.id
        and p.paliers_actif and p.mode_palier = 'tranches'
      where p.actif and p.type = 'produit' and p.suivi_stock
        and case when s.produit_id is not null then s.visible and catalogue_visible(p.id, $1)
          else not bascule.active or cohorte.produit_id is not null end
        and ($2::text is null or f.publication->>'famille' = $2 or split_part(f.publication->>'famille', '-', 1) = $2
          or famille.code = $2 or split_part(famille.code, '-', 1) = $2
          or (f.publication->'categoriesSecondaires') ? $2
          or exists (select 1 from jsonb_array_elements_text(f.publication->'categoriesSecondaires') categorie_secondaire
            where split_part(categorie_secondaire, '-', 1) = $2)
          or g.id::text = $2 or gp.id::text = $2)
        and ($3::text is null or catalogue_texte(coalesce(m.nom, f.publication->>'marque')) = catalogue_texte($3))
        and ($4::jsonb is null or (case when f.publication is null then p.attributs else attributs_publics.filtres end) @> $4)
        and (not $6::boolean or quantite_vendable($5, p.id) > 0)
    ), groupes as (
      select parent, min(slug) as slug, min(titre) as titre, min(marque) as marque, min(categorie) as categorie,
        min(prix) as prix, min(ordre) as ordre,
        (array_agg(id order by prix, id))[1:6] as sku_ids, array_agg(id) as tous_ids,
        (array_agg(accroche order by prix, id) filter (where accroche is not null))[1] as accroche
      from x where ($7::bigint is null or prix >= $7) and ($8::bigint is null or prix <= $8)
        and not exists (select 1 from jsonb_array_elements($9::jsonb) groupe
          where not exists (select 1 from jsonb_array_elements_text(groupe) mot
            where strpos(x.texte, mot) > 0 or (length(mot) >= 5 and word_similarity(mot, x.texte) >= 0.53)))
      group by parent
    ), ancre as (
      select $11::uuid is not null and not exists (select 1 from groupes where parent = $11 and ${cle}::text = $12) as invalide
    ), page as (
      select *, ${cle}::text as cle from groupes
      where $11::uuid is null or (${cle}, parent) ${comparaison} ($12::${montant ? "bigint" : "text"}, $11)
      order by ${cle} ${sens}, parent ${sens} limit $13
    )
    select page.*, x.id as id_photo, media.*, ancre.invalide, notes.avis
    from ancre
    left join page on true
    left join lateral (select page.sku_ids[1] as id) x on true
    -- Avis publiés de tous les SKU du produit ; aucun avis masqué ni en attente.
    left join lateral (
      select case when count(*) > 0 then json_build_object('moyenne', round(avg(r.note), 1)::float, 'nombre', count(*)::int) end as avis
      from retours_clients r where r.produit_id = any(page.tous_ids) and r.statut = 'publie'
    ) notes on true
    ${photo}
    order by ${montant ? "page.cle::bigint" : "page.cle"} ${sens}, page.parent ${sens}`,
    [branche, categorie ?? null, marque ?? null, attributs ? JSON.stringify(attributs) : null, lieu ?? null, disponible ?? false,
      prixMin ?? null, max ?? null, JSON.stringify(mots), q.trim(), ancre?.id ?? null, ancre?.cle ?? null, limite + 1],
  );
  if (rows[0]?.invalide) throw new ErreurApi(409, "curseur_perime");
  const lignes = rows.filter((p) => p.parent).slice(0, limite);
  // Univers : nœud de premier niveau de la taxonomie de la branche (standard et lignes propres), null sans rattachement.
  const noeuds = lignes.length ? new Map((await taxonomieCatalogue(c, branche)).map((n) => [n.code, n])) : new Map();
  const universDe = (code: string | null) => {
    let noeud = code ? noeuds.get(code) : undefined;
    for (let niveau = 0; noeud?.parent && niveau < 4; niveau += 1) noeud = noeuds.get(noeud.parent);
    return noeud && !noeud.parent ? noeud.code : null;
  };
  const page = lignes.map((p) => ({ ...p, univers: universDe(p.categorie) }));
  const dernier = rows.length > limite ? page.at(-1) : undefined;
  return { page, curseurSuivant: dernier ? Buffer.from(JSON.stringify({ id: dernier.parent, cle: dernier.cle, contexte })).toString("base64url") : null };
}
