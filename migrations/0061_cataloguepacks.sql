create table catalogue_contenus (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null,
  branche_id uuid not null,
  auteur_id uuid not null,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
  type text not null check (type in ('collection','pack','world','explore','passerelle')),
  etat text not null default 'brouillon' check (etat in ('brouillon','approuve','publie','archive')),
  revision integer not null default 1 check (revision > 0),
  donnees jsonb not null check (jsonb_typeof(donnees) = 'object'),
  publication jsonb check (publication is null or jsonb_typeof(publication) = 'object'),
  maj_le timestamptz not null default now(),
  unique (organisation_id, branche_id, slug),
  foreign key (organisation_id, branche_id) references entites(organisation_id, id),
  foreign key (organisation_id, auteur_id) references utilisateurs(organisation_id, id),
  check (etat <> 'publie' or publication is not null)
);
alter table catalogue_contenus enable row level security;
alter table catalogue_contenus force row level security;
create policy cloison on catalogue_contenus using (organisation_id = org_courante()) with check (organisation_id = org_courante());
grant select, insert, update on catalogue_contenus to erp_app;
