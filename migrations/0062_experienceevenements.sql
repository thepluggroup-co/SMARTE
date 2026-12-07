create table catalogue_experience_compteurs (
  organisation_id uuid not null,
  branche_id uuid not null,
  jour date not null,
  action text not null check (action in ('recherche','fiche','comparaison','panier','suivi','favori','pack')),
  environnement text not null check (environnement in ('recette','reel')),
  nombre bigint not null default 1 check (nombre > 0),
  primary key (organisation_id, branche_id, jour, action, environnement),
  foreign key (organisation_id, branche_id) references entites(organisation_id, id)
);
alter table catalogue_experience_compteurs enable row level security;
alter table catalogue_experience_compteurs force row level security;
create policy cloison on catalogue_experience_compteurs using (organisation_id = org_courante()) with check (organisation_id = org_courante());
grant select, insert, update on catalogue_experience_compteurs to erp_app;
