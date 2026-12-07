alter table catalogue_attributs add column comparable boolean;
alter table catalogue_attributs add constraint catalogue_attributs_comparable_public
  check (comparable is distinct from true or public);
