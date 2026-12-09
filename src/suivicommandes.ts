import type { FastifyInstance } from "fastify";
import type { Client } from "./base.js";
import { entitesAccessibles } from "./permissions.js";
import { ErreurApi, type Contexte, type Outils } from "./serveur.js";

/**
 * Suivi de bout en bout d'une commande en ligne ou d'une précommande. Rien ne se saisit ici : chaque module
 * (vente, stock, paiement, facture, colis, messages, avis, achats) a déjà écrit son étape, le suivi les relit dans l'ordre.
 * L'étape d'une commande sert aussi de filtre à l'écran des commandes et de liste « à traiter » au tableau de bord.
 */

/** Étape d'une commande (alias w = commandes_web, et l'alias donné pour son colis), dans l'ordre du circuit. */
export const etapeCommande = (k = "k") => `case
  when w.statut in ('annulee', 'expiree') then 'close'
  when w.statut = 'livree' then 'livree'
  when w.statut = 'a_rembourser' then case when exists (select 1 from paiements_en_ligne p where p.commande_id = w.id and p.statut = 'a_rembourser') then 'a_traiter' else 'close' end
  when w.statut = 'payee' then 'a_traiter'
  when w.statut = 'reservee' and w.colis_id is null and w.moyen_paiement <> 'a_la_livraison' then 'attente_client'
  when w.colis_id is null then 'a_traiter'
  when ${k}.statut = 'prepare' then 'a_expedier'
  when w.facture_id is null and ${k}.statut in ('livre', 'retour') then 'a_traiter'
  else 'en_route' end`;
export const ETAPES_COMMANDE = ["a_traiter", "attente_client", "a_expedier", "en_route", "livree", "close"] as const;

const MOYENS: Record<string, string> = { orange_money: "Orange Money", mtn_momo: "MTN MoMo", a_la_livraison: "à la livraison", especes: "espèces", virement: "virement", cheque: "chèque", carte: "carte" };
const COLIS: Record<string, string> = {
  prepare: "Colis préparé", expedie: "Colis expédié", en_transit: "Colis en transit", arrive: "Colis arrivé au point de retrait",
  en_livraison: "Colis en livraison", echec: "Livraison manquée", livre: "Colis livré au client", retour: "Colis retourné",
};
const MESSAGES: Record<string, string> = {
  colis_cree: "lien de suivi du colis", colis_en_livraison: "colis en livraison, avec le code", colis_pret_retrait: "colis prêt à retirer",
  colis_livre: "colis livré", acompte_confirme: "acompte confirmé", etape_arrivage: "étape de l'arrivage", solde_a_payer: "solde à payer",
  rappel_solde: "rappel du solde", acompte_a_rembourser: "acompte à rembourser", acompte_conserve: "acompte conservé", avis_livraison: "demande d'avis",
};
const ARRIVAGE: Record<string, string> = {
  commandee: "commandée au fabricant", achetee: "achetée", en_production: "en production", expediee: "expédiée", en_transport: "en transport",
  arrivee_port: "arrivée au port", dedouanee: "dédouanée", enlevee: "enlevée au port", livree: "livrée au dépôt", en_stock: "reçue en stock",
};
const fcfa = (n: unknown) => `${Number(n).toLocaleString("fr-FR").replace(/\s/g, " ")} FCFA`;

export interface Etape { le: string; module: string; titre: string; detail?: string }
const etape = (le: unknown, module: string, titre: string, detail?: string | null): Etape | null =>
  le ? { le: new Date(le as string).toISOString(), module, titre, ...(detail ? { detail } : {}) } : null;
const trier = (etapes: (Etape | null)[]) => (etapes.filter(Boolean) as Etape[]).sort((a, b) => a.le.localeCompare(b.le));

/** Les étapes d'une commande en ligne, tous modules confondus. */
async function etapesCommande(c: Client, w: Record<string, any>): Promise<Etape[]> {
  const { rows: [n] } = await c.query("select count(*)::int as articles from lignes_commande_web where commande_id = $1", [w.id]);
  const { rows: paiements } = await c.query(
    "select moyen, montant, statut, reference_prestataire, lance_le, traite_le, rembourse_le from paiements_en_ligne where commande_id = $1 order by lance_le", [w.id],
  );
  const { rows: [f] } = w.facture_id
    ? await c.query("select numero, emis_le from documents_vente where id = $1", [w.facture_id]) : { rows: [] as Record<string, any>[] };
  const { rows: reglements } = w.facture_id
    ? await c.query("select numero_recu, montant, moyen, encaisse_le, acompte_id from reglements where facture_id = $1 and annule_le is null order by encaisse_le", [w.facture_id])
    : { rows: [] as Record<string, any>[] };
  const { rows: [k] } = w.colis_id
    ? await c.query("select k.numero, t.livreur, t.remise_le from colis k left join tournees t on t.id = k.tournee_id where k.id = $1", [w.colis_id])
    : { rows: [] as Record<string, any>[] };
  const { rows: colis } = w.colis_id ? await c.query("select statut, note, le from etapes_colis where colis_id = $1 order by le", [w.colis_id]) : { rows: [] as Record<string, any>[] };
  const { rows: envois } = w.colis_id
    ? await c.query("select type, canal, envoye_le from envois_messages where objet_type = 'colis' and objet_id = $1 and statut = 'envoye' order by envoye_le", [w.colis_id])
    : { rows: [] as Record<string, any>[] };
  const { rows: avis } = w.colis_id
    ? await c.query(
      `select r.note, r.cree_le, p.nom from demandes_retour d join retours_clients r on r.demande_id = d.id left join produits p on p.id = r.produit_id
       where d.source_type = 'colis' and d.source_id = $1 order by r.cree_le`, [w.colis_id])
    : { rows: [] as Record<string, any>[] };
  const canal = w.reference_vitrine ? "vitrine GLOMARI" : w.reference_glomari ? "Marketplace GLOMARI" : "boutique en ligne";
  return trier([
    etape(w.cree_le, "Ventes", "Commande reçue", `${canal} · ${n.articles} article(s) · ${fcfa(w.total_ttc)} · paiement ${MOYENS[w.moyen_paiement]}`),
    etape(w.cree_le, "Stocks", "Stock réservé", w.lieu ? `au magasin ${w.lieu}` : null),
    ...paiements.flatMap((p) => [
      etape(p.lance_le, "Finances", `Paiement ${MOYENS[p.moyen]} demandé`, fcfa(p.montant)),
      p.statut === "echoue" ? etape(p.traite_le, "Finances", "Paiement refusé par l'opérateur") : null,
      ["reussi", "a_rembourser", "rembourse"].includes(p.statut) ? etape(p.traite_le, "Finances", "Paiement reçu", `${fcfa(p.montant)} · ${p.reference_prestataire}`) : null,
      ["a_rembourser", "rembourse"].includes(p.statut) ? etape(p.traite_le, "Finances", "Paiement à rembourser", "tâche envoyée au trésorier") : null,
      etape(p.rembourse_le, "Finances", "Paiement remboursé"),
    ]),
    f ? etape(f.emis_le, "Facturation", `Facture ${f.numero} émise`) : null,
    f ? etape(f.emis_le, "Stocks", "Stock sorti du magasin") : null,
    ...reglements.map((r) => etape(r.encaisse_le, "Finances", r.acompte_id ? `Acompte imputé (reçu ${r.numero_recu})` : `Règlement encaissé (reçu ${r.numero_recu})`,
      `${fcfa(r.montant)} · ${MOYENS[r.moyen] ?? r.moyen}`)),
    ...colis.map((e, i) => etape(e.le, "Livraisons", i === 0 && e.statut === "prepare" ? `Colis ${k.numero} créé` : COLIS[e.statut] ?? e.statut, e.note)),
    k?.remise_le ? etape(k.remise_le, "Finances", "Argent de la tournée remis en caisse", k.livreur ? `par ${k.livreur}` : null) : null,
    ...envois.map((m) => etape(m.envoye_le, "Messages", `${m.canal === "whatsapp" ? "WhatsApp" : "SMS"} envoyé au client`, MESSAGES[m.type] ?? m.type)),
    ...avis.map((a) => etape(a.cree_le, "Avis", `Avis reçu : ${a.note}/5`, a.nom)),
    w.statut === "livree" && !w.colis_id ? etape(w.traite_le, "Ventes", "Commande remise au client au magasin") : null,
    w.statut === "annulee" ? etape(w.traite_le, "Ventes", "Commande annulée, stock remis en vente", w.motif) : null,
    w.statut === "expiree" ? etape(w.traite_le ?? w.expire_le, "Ventes", "Réservation expirée, stock remis en vente") : null,
  ]);
}

/** Ce qu'il reste à faire, et qui le fait. `action` désigne le bouton que l'écran propose. */
function prochaine(w: Record<string, any>, k: Record<string, any> | undefined, etapeCode: string): { texte: string; action?: string } {
  if (etapeCode === "close") return { texte: w.statut === "annulee" ? "Commande annulée." : w.statut === "expiree" ? "Réservation expirée sans paiement." : "Paiement remboursé : dossier clos." };
  if (w.statut === "a_rembourser") return { texte: "Le trésorier rembourse le client par l'opérateur, puis l'enregistre.", action: "paiements" };
  if (w.statut === "payee") return { texte: "Le paiement est reçu mais la vente n'a pas pu se terminer : terminer la vente.", action: "terminer" };
  if (etapeCode === "attente_client") return { texte: `Le client paie par Mobile Money : rien à faire. Sans paiement, le stock est remis en vente le ${new Date(w.expire_le).toLocaleString("fr-FR", { timeZone: "Africa/Douala", dateStyle: "short", timeStyle: "short" })}.` };
  if (!w.colis_id && w.mode_livraison === "retrait_magasin") {
    return w.statut === "reservee" ? { texte: "Le client vient au magasin : encaisser et lui remettre la commande.", action: "remettre" }
      : { texte: "Commande payée : la remettre au client quand il vient au magasin.", action: "retrait" };
  }
  if (!w.colis_id) return { texte: "Appeler le client pour vérifier la commande, puis confirmer : le colis se crée tout seul.", action: "confirmer" };
  if (etapeCode === "a_expedier") return { texte: "Mettre le colis dans une tournée ou l'expédier (écran Livraisons).", action: "livraisons" };
  if (etapeCode === "a_traiter" && k?.statut === "retour") return { texte: "Le colis est revenu : annuler la commande pour remettre le stock en vente.", action: "annuler" };
  if (etapeCode === "a_traiter") return { texte: "Le colis est livré mais la facture n'a pas pu être émise : terminer la vente.", action: "terminer" };
  if (etapeCode === "en_route") return { texte: k?.statut === "echec" ? "Livraison manquée : la reprogrammer dans une tournée (écran Livraisons)." : "Le livreur remet le colis contre le code reçu par le client.", action: "livraisons" };
  if (w.moyen_paiement === "a_la_livraison" && k && !k.remise_le) return { texte: "Livrée. Reste à remettre l'argent de la tournée en caisse (écran Livraisons).", action: "livraisons" };
  return { texte: "Commande terminée. Une demande d'avis part au client 14 jours après la livraison." };
}

export function enregistrerSuiviCommandes(app: FastifyInstance, outils: Outils): void {
  const { protege, exiger, exigerSurEntite } = outils;
  const paramId = { type: "object", required: ["id"], properties: { id: { type: "string", format: "uuid" } } } as const;
  const branches = async (ctx: Contexte, p: "facturation.voir" | "transport.voir" | "tresorerie.voir" | "achats.voir") =>
    (await entitesAccessibles(ctx.client, ctx.utilisateurId, p)).map((e) => e.id);

  app.get<{ Querystring: { lieu?: string } }>("/commandes-web/etapes", {
    schema: { querystring: { type: "object", properties: { lieu: { type: "string", format: "uuid" } } } },
  }, async (req) =>
    protege(req, async (ctx) => {
      await exiger(ctx, "facturation.voir");
      const { rows } = await ctx.client.query(
        `select ${etapeCommande()} as etape, count(*)::int as nombre from commandes_web w left join colis k on k.id = w.colis_id
         where w.entite_id = any($1::uuid[]) and ($2::uuid is null or w.lieu_id = $2) group by 1`,
        [await branches(ctx, "facturation.voir"), req.query.lieu ?? null],
      );
      return Object.fromEntries(ETAPES_COMMANDE.map((e) => [e, rows.find((r) => r.etape === e)?.nombre ?? 0]));
    }),
  );

  app.get<{ Params: { id: string } }>("/commandes-web/:id/suivi", { schema: { params: paramId } }, async (req) =>
    protege(req, async (ctx) => {
      const { rows: [w] } = await ctx.client.query(
        `select w.*, ${etapeCommande()} as etape, coalesce(l.nom_public, e.nom) as lieu, k.statut as colis_statut, t.remise_le
         from commandes_web w left join colis k on k.id = w.colis_id left join tournees t on t.id = k.tournee_id
         left join entites e on e.id = w.lieu_id left join config_canal g on g.entite_id = w.entite_id
         left join lieux_canal l on l.config_id = g.id and l.entite_id = w.lieu_id
         where w.id = $1`, [req.params.id],
      );
      if (!w) throw new ErreurApi(404, "introuvable");
      await exigerSurEntite(ctx, "facturation.voir", w.entite_id);
      const k = w.colis_id ? { statut: w.colis_statut, remise_le: w.remise_le } : undefined;
      return { reference: w.reference, statut: w.statut, etape: w.etape, etapes: await etapesCommande(ctx.client, w), prochaine: prochaine(w, k, w.etape) };
    }),
  );

  app.get<{ Params: { id: string } }>("/precommandes/inscriptions/:id/suivi", { schema: { params: paramId } }, async (req) =>
    protege(req, async (ctx) => {
      const { rows: [i] } = await ctx.client.query(
        `select i.*, k.entite_id, k.numero as campagne, k.titre, k.declenchee_le, k.premiere_reception_le, k.commande_achat_id, k.annulee_le, k.motif_annulation
         from inscriptions_precommande i join campagnes_arrivage k on k.id = i.campagne_id where i.id = $1`, [req.params.id],
      );
      if (!i) throw new ErreurApi(404, "introuvable");
      const voir = [...await branches(ctx, "achats.voir"), ...await branches(ctx, "facturation.voir")];
      if (!voir.includes(i.entite_id)) throw new ErreurApi(403, "permission_refusee");
      const c = ctx.client;
      const { rows: paiements } = await c.query(
        "select moyen, montant, statut, reference_prestataire, lance_le, traite_le, rembourse_le from paiements_en_ligne where inscription_id = $1 order by lance_le", [i.id],
      );
      const { rows: [bc] } = i.commande_achat_id
        ? await c.query("select numero, cree_le, approuve_le from commandes_achat where id = $1", [i.commande_achat_id]) : { rows: [] as Record<string, any>[] };
      const { rows: arrivage } = i.commande_achat_id
        ? await c.query("select etape, cree_le, note from etapes_achat where commande_id = $1 order by cree_le", [i.commande_achat_id]) : { rows: [] as Record<string, any>[] };
      const { rows: envois } = await c.query(
        "select type, canal, envoye_le from envois_messages where objet_type = 'inscription' and objet_id = $1 and statut = 'envoye' order by envoye_le", [i.id],
      );
      const { rows: soldes } = await c.query(
        `select w.*, coalesce(l.nom_public, e.nom) as lieu from commandes_web w left join entites e on e.id = w.lieu_id
         left join config_canal g on g.entite_id = w.entite_id left join lieux_canal l on l.config_id = g.id and l.entite_id = w.lieu_id
         where w.inscription_id = $1 and w.statut <> 'annulee' order by w.cree_le`, [i.id],
      );
      const etapesSolde = (await Promise.all(soldes.map((w) => etapesCommande(c, w))))
        .flatMap((x, n) => x.filter((e) => !(e.module === "Stocks" && e.titre === "Stock réservé"))
          .map((e) => (e.titre === "Commande reçue" ? { ...e, titre: `Commande du solde ${soldes[n].reference}` } : e)));
      const etapes = trier([
        etape(i.cree_le, "Ventes", `Inscription à la précommande ${i.campagne}`, `${i.quantite} pièce(s) · ${fcfa(i.total_ttc)} · acompte ${fcfa(i.acompte)}`),
        ...paiements.flatMap((p) => [
          etape(p.lance_le, "Finances", `Acompte ${MOYENS[p.moyen]} demandé`, fcfa(p.montant)),
          p.statut === "echoue" ? etape(p.traite_le, "Finances", "Paiement de l'acompte refusé") : null,
          ["reussi", "a_rembourser", "rembourse"].includes(p.statut) ? etape(p.traite_le, "Finances", "Acompte reçu", `${fcfa(p.montant)} · ${p.reference_prestataire}`) : null,
          etape(p.rembourse_le, "Finances", "Acompte remboursé"),
        ]),
        etape(i.validee_le, "Ventes", "Place confirmée"),
        etape(i.declenchee_le, "Achats", "Seuil atteint : la commande au fournisseur se prépare"),
        bc ? etape(bc.cree_le, "Achats", `Bon de commande ${bc.numero} créé`) : null,
        bc ? etape(bc.approuve_le, "Achats", `Bon de commande ${bc.numero} approuvé`) : null,
        ...arrivage.map((a) => etape(a.cree_le, "Achats", `Arrivage : ${ARRIVAGE[a.etape] ?? a.etape}`, a.note)),
        etape(i.premiere_reception_le, "Stocks", "Marchandise reçue au dépôt"),
        etape(i.servie_le, "Stocks", "Article mis de côté pour le client", i.solde_avant ? `solde à payer avant le ${new Date(i.solde_avant).toLocaleDateString("fr-FR", { timeZone: "Africa/Douala" })}` : null),
        ...etapesSolde,
        ...envois.map((m) => etape(m.envoye_le, "Messages", `${m.canal === "whatsapp" ? "WhatsApp" : "SMS"} envoyé au client`, MESSAGES[m.type] ?? m.type)),
        i.statut === "acompte_conserve" ? etape(i.traite_le, "Finances", "Solde non payé à temps : acompte conservé") : null,
        ["a_rembourser", "remboursee"].includes(i.statut) ? etape(i.traite_le, "Finances", "Acompte à rembourser", "tâche envoyée au trésorier") : null,
        i.annulee_le ? etape(i.annulee_le, "Achats", "Campagne annulée", i.motif_annulation) : null,
      ]);
      const suite: Record<string, string> = {
        en_attente: "Le client paie l'acompte par Mobile Money : rien à faire.",
        expiree: "Acompte non payé à temps : inscription expirée.",
        validee: i.declenchee_le ? "Le fournisseur prépare l'arrivage : chaque étape saisie dans les achats s'affiche ici et prévient le client." : "En attente du seuil de la campagne.",
        servie: "L'article est mis de côté : le client paie le solde en ligne, puis la vente se termine seule.",
        soldee: "Solde payé : la commande suit son colis jusqu'au client.",
        acompte_conserve: "Dossier clos : acompte conservé selon les conditions acceptées.",
        a_rembourser: "Le trésorier rembourse l'acompte par l'opérateur, puis l'enregistre (Paiements en ligne).",
        remboursee: "Acompte remboursé : dossier clos.",
        annulee: "Inscription annulée.",
      };
      return { reference: i.reference, statut: i.statut, etapes, prochaine: { texte: suite[i.statut] ?? "" } };
    }),
  );

  /** Ce qui attend quelqu'un, module par module, selon les droits de chacun. Seules les lignes non nulles reviennent. */
  app.get("/a-traiter", async (req) =>
    protege(req, async (ctx) => {
      const c = ctx.client;
      const ventes = await branches(ctx, "facturation.voir");
      const transport = await branches(ctx, "transport.voir");
      const tresorerie = await branches(ctx, "tresorerie.voir");
      const achats = await branches(ctx, "achats.voir");
      const liste: { code: string; libelle: string; nombre: number; module: string }[] = [];
      const ajouter = (code: string, libelle: string, nombre: number, module: string) => { if (nombre > 0) liste.push({ code, libelle, nombre, module }); };
      if (ventes.length) {
        const { rows: [x] } = await c.query(
          `select count(*) filter (where w.statut = 'reservee' and w.colis_id is null and w.moyen_paiement = 'a_la_livraison' and w.mode_livraison <> 'retrait_magasin' and w.expire_le > now())::int as confirmer,
             count(*) filter (where w.statut = 'payee')::int as terminer,
             count(*) filter (where w.colis_id is null and w.mode_livraison = 'retrait_magasin' and ((w.statut = 'reservee' and w.moyen_paiement = 'a_la_livraison' and w.expire_le > now()) or w.statut = 'facturee'))::int as retrait,
             count(*) filter (where w.facture_id is null and k.statut = 'livre')::int as facturer
           from commandes_web w left join colis k on k.id = w.colis_id where w.entite_id = any($1::uuid[]) and w.statut in ('reservee', 'payee', 'facturee', 'expediee')`, [ventes],
        );
        ajouter("confirmer", "Commandes payées à la livraison à confirmer", x.confirmer, "Commandes en ligne");
        ajouter("terminer", "Ventes payées à terminer", x.terminer + x.facturer, "Commandes en ligne");
        ajouter("retrait", "Commandes à remettre au magasin", x.retrait, "Commandes en ligne");
        const { rows: [s] } = await c.query(
          `select count(*)::int as soldes from inscriptions_precommande i join campagnes_arrivage k on k.id = i.campagne_id
           where k.entite_id = any($1::uuid[]) and i.statut = 'servie'`, [ventes],
        );
        ajouter("soldes", "Précommandes arrivées, solde attendu du client", s.soldes, "Précommandes");
      }
      if (achats.length) {
        const { rows: [p] } = await c.query(
          "select count(*)::int as n from campagnes_arrivage where entite_id = any($1::uuid[]) and statut = 'declenchee' and commande_achat_id is null", [achats],
        );
        ajouter("bon_de_commande", "Précommandes au seuil sans bon de commande", p.n, "Précommandes");
      }
      if (transport.length) {
        const { rows: [k] } = await c.query(
          `select count(*) filter (where statut = 'prepare')::int as expedier, count(*) filter (where statut = 'echec')::int as echec,
             (select count(*) from tournees t where t.entite_id = any($1::uuid[]) and t.remise_le is null and exists (select 1 from colis x where x.tournee_id = t.id and x.statut = 'livre'))::int as remises
           from colis where entite_id = any($1::uuid[])`, [transport],
        );
        ajouter("expedier", "Colis à mettre en tournée", k.expedier, "Livraisons");
        ajouter("echec", "Livraisons manquées à reprogrammer", k.echec, "Livraisons");
        ajouter("remises", "Tournées dont l'argent est à remettre en caisse", k.remises, "Livraisons");
      }
      if (tresorerie.length) {
        const { rows: [r] } = await c.query(
          `select count(*)::int as n from paiements_en_ligne p
           left join commandes_web w on w.id = p.commande_id
           left join inscriptions_precommande i on i.id = p.inscription_id left join campagnes_arrivage k on k.id = i.campagne_id
           where p.statut = 'a_rembourser' and coalesce(w.entite_id, k.entite_id) = any($1::uuid[])`, [tresorerie],
        );
        ajouter("rembourser", "Paiements en ligne à rembourser", r.n, "Commandes en ligne");
      }
      return liste;
    }),
  );
}
