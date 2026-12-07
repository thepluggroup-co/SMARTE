create function catalogue_ttc(p_ht numeric, p_taxe numeric, p_type text, p_valeur numeric)
returns bigint language sql immutable parallel safe as $$
  select (ht + round(ht * p_taxe / 100))::bigint
  from (select case p_type when 'pourcentage' then round(round(p_ht) * (100 - p_valeur) / 100)
    when 'montant' then greatest(round(p_ht) - p_valeur, 0) else round(p_ht) end as ht) calc
$$;

create view catalogue_paliers_unitaires with (security_invoker = true) as
select organisation_id, produit_id, min(debut) as coefficient_base, sum((fin - debut) * prix) as prix_paliers
from (
  select organisation_id, produit_id, quantite_min - 1 as debut, prix,
    lead(quantite_min - 1, 1, 1::numeric) over (partition by organisation_id, produit_id order by quantite_min) as fin
  from paliers_prix where quantite_min < 2
) tranches
group by organisation_id, produit_id;
grant select on catalogue_paliers_unitaires to erp_app;

create or replace function catalogue_prix_unitaire(p_produit uuid, p_prix bigint, p_taxe numeric, p_tranches boolean)
returns bigint language sql stable set search_path = public, pg_temp as $$
  select catalogue_ttc(p_prix * coalesce(l.coefficient_base, 1) + coalesce(l.prix_paliers, 0), p_taxe, p.type, p.valeur)
  from (select true) calcul
  left join catalogue_paliers_unitaires l on p_tranches and l.produit_id = p_produit and l.organisation_id = org_courante()
  left join lateral (
    select type, valeur from promotions where produit_id = p_produit and actif
      and (now() at time zone 'Africa/Douala')::date between debut and fin order by cree_le desc, id desc limit 1
  ) p on true
$$;
