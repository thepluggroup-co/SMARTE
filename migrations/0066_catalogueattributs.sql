create table catalogue_attributs (
  organisation_id uuid not null,
  branche_id uuid not null,
  famille text not null,
  nom text not null check (length(nom) between 1 and 80),
  type text not null check (type in ('texte','nombre','booleen')),
  unite text check (length(unite) between 1 and 30),
  multiple boolean not null default false,
  obligatoire boolean not null default false,
  filtrable boolean not null default false,
  public boolean not null default false,
  primary key (organisation_id, branche_id, famille, nom),
  foreign key (organisation_id, branche_id, famille) references catalogue_taxonomie(organisation_id, branche_id, code),
  check (not filtrable or public)
);
alter table catalogue_attributs enable row level security;
alter table catalogue_attributs force row level security;
create policy cloison on catalogue_attributs using (organisation_id = org_courante()) with check (organisation_id = org_courante());
grant select, insert, update on catalogue_attributs to erp_app;
