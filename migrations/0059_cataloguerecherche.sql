create extension if not exists pg_trgm;

create function catalogue_texte(p_texte text) returns text
language sql immutable strict parallel safe
as $$
  select replace(translate(lower(p_texte),
    'àâäáãåçéèêëíìîïñóòôöõúùûüýÿ',
    'aaaaaaceeeeiiiinooooouuuuyy'), 'œ', 'oe')
$$;

create index catalogue_produits_entite on produits (organisation_id, entite_id, id)
  where actif and type = 'produit' and suivi_stock;

-- Une unité, sans tarif négocié. Les premiers paliers peuvent être fractionnaires.
create function catalogue_prix_unitaire(p_produit uuid, p_prix bigint, p_taxe numeric, p_tranches boolean)
returns bigint language sql stable set search_path = public, pg_temp as $$
  with intervalles as (
    select quantite_min - 1 as debut, lead(quantite_min - 1, 1, 1::numeric) over (order by quantite_min) as fin, prix
    from paliers_prix where p_tranches and produit_id = p_produit and quantite_min < 2
  ), ligne as (
    select round(p_prix * coalesce(min(debut), 1) + coalesce(sum((fin - debut) * prix), 0)) as ht from intervalles
  ), promotion as (
    select type, valeur from promotions where produit_id = p_produit and actif
      and (now() at time zone 'Africa/Douala')::date between debut and fin order by cree_le desc, id desc limit 1
  ), montant as (
    select case promotion.type when 'pourcentage' then round(ht * (100 - valeur) / 100)
       when 'montant' then greatest(ht - valeur, 0) else ht end as ht from ligne left join promotion on true
  )
  select (ht + round(ht * p_taxe / 100))::bigint from montant
$$;
