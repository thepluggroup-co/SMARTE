import { lstat } from "node:fs/promises";
import { join } from "node:path";
import type { Client } from "./base.js";
import { fichierNoticeCatalogue } from "./cataloguefiches.js";

export async function etapesJourney(c: Client, id: string) {
  const { rows } = await c.query<{ id: string; statut: string; date: Date }>(
    `with commande as (select id, cree_le, colis_id from commandes_web where id = $1),
    faits as (
      select w.id::text || ':creation' as id, 'commande_creee' as statut, w.cree_le as date from commande w
      union all
      select e.id::text, case e.type when 'commande_web.payee' then 'paiement_confirme'
        when 'commande_web.expiree' then 'expiree' when 'commande_web.annulee' then 'annulee'
        when 'commande_web.a_rembourser' then 'a_rembourser' end, e.cree_le
      from evenements e join commande w on e.charge->>'id' = w.id::text
      where e.organisation_id = org_courante() and e.type in
        ('commande_web.payee','commande_web.expiree','commande_web.annulee','commande_web.a_rembourser')
      union all
      select p.id::text, 'paiement_echoue', p.traite_le from paiements_en_ligne p join commande w on p.commande_id = w.id
      where p.statut = 'echoue' and p.traite_le is not null
      union all
      select p.id::text || ':rembourse', 'rembourse', p.rembourse_le from paiements_en_ligne p join commande w on p.commande_id = w.id
      where p.statut = 'rembourse' and p.rembourse_le is not null
      union all
      select e.id::text, e.statut, e.le from etapes_colis e join commande w on w.colis_id = e.colis_id
      where e.statut in ('prepare','expedie','en_transit','arrive','en_livraison','echec','retour','livre')
      union all
      select k.id::text || ':prepare', 'prepare', k.cree_le from colis k join commande w on w.colis_id = k.id
      where not exists (select 1 from etapes_colis e where e.colis_id = k.id and e.statut = 'prepare')
    ) select id, statut, date from faits order by date, id limit 150`,
    [id],
  );
  return rows;
}

export async function articlesJourney(c: Client, commande: string, branche: string, produit?: string) {
  const { rows } = await c.query<{ produit_id: string; nom: string; garantie_mois: number | null; notice: string | null }>(
    `select l.produit_id, p.nom, l.garantie_mois, media.notice
     from lignes_commande_web l
     join produits p on p.organisation_id = l.organisation_id and p.id = l.produit_id
     left join catalogue_skus s on s.produit_id = p.id and s.branche_id = $2 and s.visible
     left join catalogue_fiches f on f.id = s.fiche_id
     left join lateral (
       select v#>>'{notice,fichier}' as notice
       from jsonb_array_elements(f.publication->'variantes') v
       cross join lateral (select (now() at time zone 'Africa/Douala')::date::text as jour) date_locale
       where lower(v->>'produitId') = l.produit_id::text and exists (
         select 1 from jsonb_array_elements(f.publication->'preuves') preuve
         where preuve->>'type' = 'notice' and preuve->>'reference' = v#>>'{notice,preuve}'
           and preuve->>'date' <= date_locale.jour and coalesce(preuve->>'expireLe', date_locale.jour) >= date_locale.jour
       )
       limit 1
     ) media on true
     where l.commande_id = $1 and ($3::uuid is null or l.produit_id = $3)
     order by p.nom, p.id`,
    [commande, branche, produit ?? null],
  );
  return rows;
}

export async function noticeJourney(dossierMedias: string | undefined, org: string, fichier: string | null) {
  if (!dossierMedias || !fichier || !fichierNoticeCatalogue.test(fichier)) return null;
  const dossier = join(dossierMedias, "notices-catalogue", org.toLowerCase());
  const infos = await lstat(join(dossier, fichier)).catch(() => null);
  return infos?.isFile() && infos.size > 0 && infos.size <= 8 * 1024 * 1024 ? { dossier, fichier } : null;
}
