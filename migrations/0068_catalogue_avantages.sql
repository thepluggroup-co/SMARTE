alter table catalogue_contenus drop constraint catalogue_contenus_type_check;
alter table catalogue_contenus add constraint catalogue_contenus_type_check
  check (type in ('collection','pack','world','explore','passerelle','avantage'));
