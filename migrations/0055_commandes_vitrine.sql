alter table commandes_web
  add column reference_vitrine uuid,
  add column empreinte_vitrine text,
  add column recu_vitrine jsonb,
  add constraint commandes_web_recu_vitrine check (
    (reference_vitrine is null and empreinte_vitrine is null and recu_vitrine is null)
    or (reference_vitrine is not null and empreinte_vitrine is not null and recu_vitrine is not null and reference_glomari is null)
  ),
  add constraint commandes_web_reference_vitrine unique (organisation_id, reference_vitrine);
