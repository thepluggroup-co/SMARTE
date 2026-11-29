alter table commandes_web
  add column reference_glomari uuid,
  add column empreinte_glomari text,
  add column recu_glomari jsonb,
  add column jeton_glomari_chiffre text,
  add constraint commandes_web_recu_glomari check (
    (reference_glomari is null and empreinte_glomari is null and recu_glomari is null and jeton_glomari_chiffre is null)
    or (reference_glomari is not null and empreinte_glomari is not null and recu_glomari is not null and jeton_glomari_chiffre is not null)
  ),
  add constraint commandes_web_reference_glomari unique (organisation_id, reference_glomari);
