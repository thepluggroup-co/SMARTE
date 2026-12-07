create table catalogue_taxonomie (
  organisation_id uuid not null,
  branche_id uuid not null,
  code text not null check (code ~ '^[A-Z][A-Z0-9-]{1,119}$'),
  nom text not null check (length(nom) between 1 and 200),
  parent text,
  rang integer not null check (rang between 1 and 4),
  actif boolean not null default true,
  categorie_erp_id uuid,
  primary key (organisation_id, branche_id, code),
  foreign key (organisation_id, branche_id) references entites(organisation_id, id),
  foreign key (organisation_id, branche_id, parent) references catalogue_taxonomie(organisation_id, branche_id, code),
  foreign key (organisation_id, categorie_erp_id) references categories_articles(organisation_id, id),
  check ((rang = 1) = (parent is null)),
  check (parent is null or parent <> code)
);

alter table catalogue_taxonomie enable row level security;
alter table catalogue_taxonomie force row level security;
create policy cloison on catalogue_taxonomie
  using (organisation_id = org_courante()) with check (organisation_id = org_courante());
grant select, insert, update on catalogue_taxonomie to erp_app;
