create function catalogue_preuve_valide(p_publication jsonb, p_type text)
returns boolean language sql stable set search_path = public, pg_temp as $$
  select exists (
    select 1 from jsonb_array_elements(p_publication->'preuves') p
    cross join lateral (select (now() at time zone 'Africa/Douala')::date::text as jour) date_locale
    where p->>'type' = p_type and p->>'date' <= date_locale.jour
      and (p->>'expireLe' is null or p->>'expireLe' >= date_locale.jour)
  )
$$;

create or replace function catalogue_visible(p_produit uuid, p_branche uuid) returns boolean
language sql stable set search_path = public, pg_temp as $$
  select coalesce(
    (select s.visible and f.publication is not null
      and catalogue_preuve_valide(f.publication, 'identite')
      and catalogue_preuve_valide(f.publication, 'prix')
      and catalogue_preuve_valide(f.publication, 'fournisseur')
      and catalogue_preuve_valide(f.publication, 'remise')
      and (f.publication->>'famille' not like 'ALI-%' or catalogue_preuve_valide(f.publication, 'conformite'))
      and (f.publication #>> '{details,chaineDuFroid}' is distinct from 'true' or catalogue_preuve_valide(f.publication, 'chaine_du_froid'))
      and (not exists (select 1 from jsonb_array_elements(f.publication->'variantes') v where v ? 'gtin')
        or catalogue_preuve_valide(f.publication, 'gtin'))
     from catalogue_skus s join catalogue_fiches f on f.id = s.fiche_id
     where s.produit_id = p_produit and s.branche_id = p_branche),
    not exists (select 1 from catalogue_adoptions a where a.branche_id = p_branche)
    or exists (select 1 from catalogue_cohorte c where c.branche_id = p_branche and c.produit_id = p_produit)
  )
$$;

create function catalogue_media_visible(p_produit uuid) returns boolean
language sql stable set search_path = public, pg_temp as $$
  select coalesce(
    (select catalogue_preuve_valide(f.publication, 'media')
     from catalogue_skus s join catalogue_fiches f on f.id = s.fiche_id
     where s.produit_id = p_produit),
    true
  )
$$;
