alter table commandes_web
  add column reprise_vitrine_hache text,
  add check (reprise_vitrine_hache is null or (
    reference_vitrine is not null and reprise_vitrine_hache ~ '^[a-f0-9]{64}$'
  ));

alter table lignes_commande_web
  add column garantie_mois integer check (garantie_mois >= 0);

create function enregistrer_garantie_commande_web() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  select p.garantie_mois into new.garantie_mois
  from produits p where p.organisation_id = new.organisation_id and p.id = new.produit_id;
  return new;
end
$$;

create trigger garantie_commande_web before insert on lignes_commande_web
for each row execute function enregistrer_garantie_commande_web();
