create table catalogue_alias (
  organisation_id uuid not null,
  branche_id uuid not null,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
  fiche_id uuid not null,
  primary key (organisation_id, branche_id, slug),
  foreign key (organisation_id, branche_id, fiche_id) references catalogue_fiches(organisation_id, branche_id, id)
);
alter table catalogue_alias enable row level security;
alter table catalogue_alias force row level security;
create policy cloison on catalogue_alias using (organisation_id = org_courante()) with check (organisation_id = org_courante());
grant select, insert on catalogue_alias to erp_app;

create trigger audit after insert or update or delete on catalogue_fiches for each row execute function audit_ligne();
create trigger audit after insert or update on catalogue_contenus for each row execute function audit_ligne();

create or replace function catalogue_texte(p_texte text) returns text
language sql immutable strict parallel safe
as $$
  select replace(replace(lower(translate(p_texte,
    'àâäáãåçéèêëíìîïñóòôöõúùûüýÿÀÂÄÁÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕÚÙÛÜÝŸ',
    'aaaaaaceeeeiiiinooooouuuuyyaaaaaaceeeeiiiinooooouuuuyy')), 'œ', 'oe'), 'Œ', 'oe')
$$;
