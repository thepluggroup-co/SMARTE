create table catalogue_lots (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null,
  branche_id uuid not null,
  auteur_id uuid not null,
  version_schema integer not null check (version_schema > 0),
  empreinte text not null check (empreinte ~ '^[0-9a-f]{64}$'),
  etat text not null check (etat in ('invalide','valide','applique','annule')),
  contenu jsonb not null,
  diagnostics jsonb not null,
  effets jsonb,
  recu jsonb,
  cree_le timestamptz not null default now(),
  unique (organisation_id, branche_id, version_schema, empreinte),
  foreign key (organisation_id, branche_id) references entites(organisation_id, id),
  foreign key (organisation_id, auteur_id) references utilisateurs(organisation_id, id)
);

alter table catalogue_lots enable row level security;
alter table catalogue_lots force row level security;
create policy cloison on catalogue_lots using (organisation_id = org_courante()) with check (organisation_id = org_courante());
grant select, insert, update on catalogue_lots to erp_app;
