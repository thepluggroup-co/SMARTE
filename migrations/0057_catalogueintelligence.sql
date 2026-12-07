create table catalogue_fiches (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null,
  branche_id uuid not null,
  cle text not null check (cle ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
  famille text not null,
  revision integer not null default 1 check (revision > 0),
  statut text not null default 'brouillon'
    check (statut in ('demo','brouillon','non_verifie','verifie','approuve','publie','archive')),
  donnees jsonb not null check (jsonb_typeof(donnees) = 'object'),
  publication jsonb check (publication is null or jsonb_typeof(publication) = 'object'),
  revision_publiee integer check (revision_publiee between 1 and revision),
  maj_le timestamptz not null default now(),
  unique (organisation_id, branche_id, id),
  unique (organisation_id, branche_id, cle),
  unique (organisation_id, branche_id, slug),
  foreign key (organisation_id, branche_id, famille) references catalogue_taxonomie(organisation_id, branche_id, code),
  check ((publication is null) = (revision_publiee is null)),
  check (statut <> 'publie' or publication is not null),
  check (statut <> 'demo' or publication is null)
);

create table catalogue_skus (
  organisation_id uuid not null,
  branche_id uuid not null,
  produit_id uuid not null,
  fiche_id uuid not null,
  visible boolean not null default false,
  primary key (organisation_id, produit_id),
  foreign key (organisation_id, produit_id) references produits(organisation_id, id),
  foreign key (organisation_id, branche_id, fiche_id) references catalogue_fiches(organisation_id, branche_id, id)
);
create index catalogue_skus_fiche on catalogue_skus(organisation_id, branche_id, fiche_id);

create table catalogue_adoptions (
  organisation_id uuid not null,
  branche_id uuid not null,
  auteur_id uuid not null,
  cree_le timestamptz not null default now(),
  primary key (organisation_id, branche_id),
  foreign key (organisation_id, branche_id) references entites(organisation_id, id),
  foreign key (organisation_id, auteur_id) references utilisateurs(organisation_id, id)
);

create table catalogue_cohorte (
  organisation_id uuid not null,
  branche_id uuid not null,
  produit_id uuid not null,
  primary key (organisation_id, branche_id, produit_id),
  foreign key (organisation_id, branche_id) references catalogue_adoptions(organisation_id, branche_id),
  foreign key (organisation_id, produit_id) references produits(organisation_id, id)
);

do $$
declare t text;
begin
  foreach t in array array['catalogue_fiches', 'catalogue_skus', 'catalogue_adoptions', 'catalogue_cohorte'] loop
    execute format('alter table %I enable row level security', t);
    execute format('alter table %I force row level security', t);
    execute format('create policy cloison on %I using (organisation_id = org_courante()) with check (organisation_id = org_courante())', t);
  end loop;
end $$;

grant select, insert, update, delete on catalogue_fiches to erp_app;
grant select, insert, update on catalogue_skus to erp_app;
grant select, insert on catalogue_adoptions, catalogue_cohorte to erp_app;

create function catalogue_visible(p_produit uuid, p_branche uuid) returns boolean
language sql stable set search_path = public, pg_temp as $$
  select coalesce(
    (select s.visible from catalogue_skus s where s.produit_id = p_produit and s.branche_id = p_branche),
    not exists (select 1 from catalogue_adoptions a where a.branche_id = p_branche)
    or exists (select 1 from catalogue_cohorte c where c.branche_id = p_branche and c.produit_id = p_produit)
  )
$$;
