alter table catalogue_experience_compteurs drop constraint catalogue_experience_compteurs_action_check;
alter table catalogue_experience_compteurs add constraint catalogue_experience_compteurs_action_check
  check (action in ('arrivee','recherche','fiche','comparaison','panier','suivi','favori','pack'));

alter table catalogue_experience_compteurs
  add column mode text not null default 'non_precise' check (mode in ('non_precise','essential','enhanced','immersive')),
  drop constraint catalogue_experience_compteurs_pkey,
  add primary key (organisation_id, branche_id, jour, action, environnement, mode);
