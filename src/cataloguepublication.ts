import { publierEvenement } from "./base.js";
import type { Client } from "./base.js";
import type { Contexte } from "./serveur.js";
import { ErreurApi } from "./serveur.js";
import type { FicheCatalogue } from "./cataloguefiches.js";
import { lireFiche, verrouillerCatalogue } from "./cataloguefiches.js";
import { preuvesManquantes } from "./cataloguepreuves.js";

const transitions: Record<string, { depuis: string; vers: string }> = {
  soumettre: { depuis: "brouillon", vers: "non_verifie" },
  verifier: { depuis: "non_verifie", vers: "verifie" },
  approuver: { depuis: "verifie", vers: "approuve" },
  publier: { depuis: "approuve", vers: "publie" },
};

export async function adopterCatalogue(ctx: Contexte, branche: string) {
  const c = ctx.client;
  await verrouillerCatalogue(c, branche);
  const nouvelle = await c.query(
    "insert into catalogue_adoptions values (org_courante(), $1, $2) on conflict do nothing returning branche_id",
    [branche, ctx.utilisateurId],
  );
  const { rows: [compte] } = nouvelle.rowCount
    ? await c.query<{ sku: number }>(
      `with inscrits as (
         insert into catalogue_cohorte (organisation_id, branche_id, produit_id)
         select p.organisation_id, $1, p.id from produits p where p.actif and p.type = 'produit'
          and entite_branche(p.entite_id) = $1 and (p.suivi_stock or exists (
            select 1 from campagnes_arrivage k where k.produit_id = p.id and k.entite_id = $1
            and k.statut in ('ouverte','declenchee') and k.date_limite >= (now() at time zone 'Africa/Douala')::date
          )) returning 1)
       select count(*)::int as sku from inscrits`, [branche],
    )
    : await c.query<{ sku: number }>("select count(*)::int as sku from catalogue_cohorte where branche_id = $1", [branche]);
  if (nouvelle.rowCount) await publierEvenement(c, "catalogue.adopte", { branche, sku: compte!.sku });
  return { adopte: true, sku: compte!.sku };
}

async function modifierVisibilite(c: Client, branche: string, fiche: FicheCatalogue, publication: boolean) {
  const { rows: lies } = await c.query<{ produit_id: string }>(
    "select produit_id from catalogue_skus where fiche_id = $1", [fiche.id],
  );
  const variantes = fiche.donnees.variantes;
  const nouveaux = publication ? variantes.flatMap((v) => v.produitId ? [v.produitId.toLowerCase()] : []) : [];
  if (publication && (nouveaux.length !== variantes.length || new Set(nouveaux).size !== nouveaux.length)) {
    throw new ErreurApi(409, "catalogue_preuves", { manque: ["sku_erp"] });
  }
  const ids = [...new Set([...lies.map((x) => x.produit_id), ...nouveaux])];
  const { rows } = await c.query<{ id: string; code: string; admissible: boolean }>(
    `select id, code, (actif and type = 'produit' and suivi_stock) as admissible
     from produits where id = any($1::uuid[]) and entite_branche(entite_id) = $2 order by id for update`,
    [ids, branche],
  );
  const erp = new Map(rows.map((v) => [v.id, v]));
  if (publication && variantes.some((v) => {
    const p = erp.get(v.produitId!.toLowerCase());
    return !p || p.code !== v.code || !p.admissible;
  })) throw new ErreurApi(409, "catalogue_preuves", { manque: ["sku_erp"] });

  await c.query("update catalogue_skus set visible = false where fiche_id = $1 and visible", [fiche.id]);
  if (publication) {
    const result = await c.query(
      `insert into catalogue_skus (organisation_id, branche_id, produit_id, fiche_id, visible)
       select org_courante(), $1, id, $2, true from unnest($3::uuid[]) id
       on conflict (organisation_id, produit_id) do update set visible = true
       where catalogue_skus.fiche_id = excluded.fiche_id returning produit_id`,
      [branche, fiche.id, nouveaux],
    );
    if (result.rowCount !== nouveaux.length) throw new ErreurApi(409, "catalogue_revision");
  }
  for (const id of ids) await publierEvenement(c, "catalogue.article_modifie", { produit_id: id });
}

export async function transitionCatalogue(ctx: Contexte, branche: string, id: string, revision: number, action: string, motif: string) {
  const c = ctx.client;
  await verrouillerCatalogue(c, branche);
  const fiche = await lireFiche(c, branche, id, true);
  if (fiche.revision !== revision) throw new ErreurApi(409, "catalogue_revision");
  if (!motif.trim()) throw new ErreurApi(400, "donnees_invalides");
  const retirer = action === "retirer" && !!fiche.publication;
  const archiver = action === "archiver" && fiche.statut !== "archive";
  const corriger = action === "corriger" && ["non_verifie", "verifie", "approuve"].includes(fiche.statut);
  const etape = Object.hasOwn(transitions, action) ? transitions[action] : undefined;
  if (!retirer && !archiver && !corriger && etape?.depuis !== fiche.statut) throw new ErreurApi(409, "catalogue_revision");
  if (action === "approuver" || action === "publier") {
    const { rows: [j] } = await c.query<{ jour: string }>("select (now() at time zone 'Africa/Douala')::date::text as jour");
    const manque = preuvesManquantes(fiche.donnees, j!.jour);
    if (manque.length) throw new ErreurApi(409, "catalogue_preuves", { manque });
  }
  const publier = action === "publier";
  if (publier && fiche.publication && fiche.publication.slug !== fiche.slug) {
    await c.query(
      "insert into catalogue_alias values (org_courante(), $1, $2, $3) on conflict do nothing",
      [branche, fiche.publication.slug, fiche.id],
    );
  }
  if (publier || retirer || (archiver && fiche.publication)) await modifierVisibilite(c, branche, fiche, publier);
  const statut = archiver ? "archive" : corriger ? "brouillon" : retirer ? "approuve" : etape!.vers;
  const publication = publier ? fiche.donnees : retirer || archiver ? null : fiche.publication;
  const revisionPubliee = publier ? revision + 1 : retirer || archiver ? null : fiche.revision_publiee;
  await c.query(
    `update catalogue_fiches set statut = $2, revision = revision + 1, publication = $3,
      revision_publiee = $4, maj_le = now() where id = $1`,
    [id, statut, publication, revisionPubliee],
  );
  await publierEvenement(c, "catalogue.transition", { id, branche, action, acteur: ctx.utilisateurId, motif });
  return lireFiche(c, branche, id);
}
