import { afterAll, describe, expect, it } from "vitest";
import { commander, corpsCommande, jour, utilisateur } from "./canaloutils.js";
import { boutiquePayante, commandeMobile, environnementPaiement, payerEtConfirmer } from "./paiementoutils.js";
import { approuver, campagneEssai, choisirSolde, commandeAchat, inscrireEtPayer, payerSolde, recevoir } from "./precommandesoutils.js";

const env = await environnementPaiement();
afterAll(env.fermer);

type Boutique = Awaited<ReturnType<typeof boutiquePayante>>;
const idDe = async (b: Boutique, reference: string) => (await b.sql("select id from commandes_web where reference = $1", [reference])).rows[0]!.id as string;
const commande = async (b: Boutique, id: string) => (await b.sql("select statut, facture_id, colis_id from commandes_web where id = $1", [id])).rows[0]!;
const colisDe = async (b: Boutique, id: string) => (await b.api("GET", "/colis")).corps.find((k: { id: string }) => k.id === id);
const enStock = async (b: Boutique, produitId: string) =>
  Number((await b.sql("select coalesce(sum(quantite), 0) as q from mouvements_stock where entite_id = $1 and produit_id = $2", [b.lieu, produitId])).rows[0]!.q);
const titres = (s: { etapes: { titre: string }[] }) => s.etapes.map((e) => e.titre);

describe("suivi automatique des commandes en ligne", () => {
  it("payée à la livraison : la commande suit son colis, la livraison facture et sort le stock, la tournée règle la facture", async () => {
    const b = await boutiquePayante(env);
    const p = await b.article("MIXEUR", 25000, 0, 3);
    const r = await commander(env, b.org, corpsCommande(b, [{ produitId: p, quantite: 2 }]));
    const id = await idDe(b, r.corps.reference);
    expect((await b.api("GET", "/commandes-web/etapes")).corps).toMatchObject({ a_traiter: 1, a_expedier: 0, en_route: 0, livree: 0 });
    expect((await b.api("GET", "/a-traiter")).corps).toEqual(expect.arrayContaining([expect.objectContaining({ code: "confirmer", nombre: 1, module: "Commandes en ligne" })]));
    expect((await b.api("GET", `/commandes-web/${id}/suivi`)).corps.prochaine.action).toBe("confirmer");

    const colisId = (await b.api("POST", `/commandes-web/${id}/confirmer`)).corps.colis.id as string;
    expect((await b.api("GET", "/commandes-web?etape=a_expedier")).corps).toEqual([expect.objectContaining({ id, etape: "a_expedier", colis_statut: "prepare" })]);
    expect((await b.api("GET", "/a-traiter")).corps).toEqual(expect.arrayContaining([expect.objectContaining({ code: "expedier", nombre: 1, module: "Livraisons" })]));

    // La tournée met le colis en livraison : la commande passe « expédiée » sans autre saisie.
    const tournee = (await b.api("POST", "/tournees", { entiteId: b.G, jour: jour(), livreur: "Paul", colis: [colisId] })).corps;
    expect(await commande(b, id)).toMatchObject({ statut: "expediee", facture_id: null });
    expect((await b.api("GET", "/commandes-web/etapes")).corps).toMatchObject({ a_traiter: 0, en_route: 1 });
    expect(await enStock(b, p)).toBe(3);

    const k = await colisDe(b, colisId);
    const livraison = await b.api("POST", `/colis/${colisId}/livraison`, { code: k.code_confirmation, recuPar: "Jean", encaisse: 51000 });
    expect(livraison.corps).toEqual({ statut: "livre" });
    const livree = await commande(b, id);
    expect(livree).toMatchObject({ statut: "livree", colis_id: colisId });
    expect(livree.facture_id).toBeTruthy();
    expect(await enStock(b, p)).toBe(1);
    expect(await b.dispo(p)).toBe(1);
    const { rows: [f] } = await b.sql("select total_ttc, statut, entite_id from documents_vente where id = $1", [livree.facture_id]);
    expect(f).toMatchObject({ total_ttc: 51000, statut: "emis", entite_id: b.G });
    expect((await b.sql("select document_id from colis where id = $1", [colisId])).rows[0]!.document_id).toBe(livree.facture_id);
    expect((await b.api("GET", `/commandes-web/${id}/suivi`)).corps.prochaine.action).toBe("livraisons");
    expect((await b.api("GET", "/a-traiter")).corps).toEqual(expect.arrayContaining([expect.objectContaining({ code: "remises", nombre: 1 })]));

    // L'argent remis par le livreur règle la facture portée par le colis.
    const remise = await b.api("POST", `/tournees/${tournee.id}/remise`, { portefeuilleId: b.portefeuilles.orange_money, compte: 51000 });
    expect(remise.corps).toMatchObject({ attendu: 51000, ecart: 0 });
    const { rows: reglements } = await b.sql("select montant, moyen from reglements where facture_id = $1 and annule_le is null", [livree.facture_id]);
    expect(reglements).toEqual([{ montant: 51000, moyen: "especes" }]);

    const suivi = (await b.api("GET", `/commandes-web/${id}/suivi`)).corps;
    expect(suivi).toMatchObject({ statut: "livree", etape: "livree" });
    expect(titres(suivi)).toEqual(expect.arrayContaining([
      "Commande reçue", "Stock réservé", expect.stringMatching(/^Colis COL-\d{4}-\d{6} créé$/), "Colis en livraison", "Colis livré au client",
      expect.stringMatching(/^Facture .+ émise$/), "Stock sorti du magasin", expect.stringMatching(/^Règlement encaissé/), "Argent de la tournée remis en caisse",
    ]));
    expect(suivi.etapes.map((e: { module: string }) => e.module)).toEqual(expect.arrayContaining(["Ventes", "Stocks", "Livraisons", "Facturation", "Finances"]));
    expect(suivi.prochaine.texte).toMatch(/^Commande terminée/);
    expect(JSON.stringify(suivi)).not.toContain(k.code_confirmation);
  });

  it("payée à la livraison et revenue : la commande expédiée s'annule et remet le stock en vente", async () => {
    const b = await boutiquePayante(env);
    const p = await b.article("FOUR", 40000, 0, 2);
    const r = await commander(env, b.org, corpsCommande(b, [{ produitId: p, quantite: 1 }]));
    const id = await idDe(b, r.corps.reference);
    const colisId = (await b.api("POST", `/commandes-web/${id}/confirmer`)).corps.colis.id as string;
    expect((await b.api("POST", `/colis/${colisId}/etape`, { statut: "expedie" })).statut).toBe(200);
    expect((await commande(b, id)).statut).toBe("expediee");
    expect((await b.api("POST", `/commandes-web/${id}/annuler`, { motif: "Pas encore revenu" })).corps.erreur).toBe("commande_non_modifiable");
    expect((await b.api("POST", `/colis/${colisId}/etape`, { statut: "retour" })).statut).toBe(200);
    expect((await b.api("GET", `/commandes-web/${id}/suivi`)).corps).toMatchObject({ etape: "a_traiter", prochaine: { action: "annuler" } });
    expect(await b.dispo(p)).toBe(1);
    expect((await b.api("POST", `/commandes-web/${id}/annuler`, { motif: "Colis revenu" })).corps).toEqual({ statut: "annulee" });
    expect(await b.dispo(p)).toBe(2);
    expect(titres((await b.api("GET", `/commandes-web/${id}/suivi`)).corps)).toEqual(expect.arrayContaining(["Colis retourné", "Commande annulée, stock remis en vente"]));
  });

  it("sans responsable de boutique, la livraison reste acquise et la vente se termine ensuite", async () => {
    const b = await boutiquePayante(env);
    const p = await b.article("BOL", 3000, 0, 2);
    const r = await commander(env, b.org, corpsCommande(b, [{ produitId: p, quantite: 1 }]));
    const id = await idDe(b, r.corps.reference);
    const colisId = (await b.api("POST", `/commandes-web/${id}/confirmer`)).corps.colis.id as string;
    await b.api("POST", `/colis/${colisId}/etape`, { statut: "en_livraison" });
    const responsable = (await b.sql("select responsable_id from config_canal where entite_id = $1", [b.G])).rows[0]!.responsable_id as string;
    await b.sql("update config_canal set responsable_id = null where entite_id = $1", [b.G]);
    const k = await colisDe(b, colisId);
    expect((await b.api("POST", `/colis/${colisId}/livraison`, { code: k.code_confirmation, recuPar: "Awa", encaisse: 4000 })).corps).toEqual({ statut: "livre" });
    expect(await commande(b, id)).toMatchObject({ statut: "expediee", facture_id: null });
    expect((await b.api("GET", `/commandes-web/${id}/suivi`)).corps).toMatchObject({ etape: "a_traiter", prochaine: { action: "terminer" } });
    expect((await b.api("GET", "/a-traiter")).corps).toEqual(expect.arrayContaining([expect.objectContaining({ code: "terminer", nombre: 1 })]));
    expect(await b.dispo(p)).toBe(1);

    await b.sql("update config_canal set responsable_id = $2 where entite_id = $1", [b.G, responsable]);
    const fin = await b.api("POST", `/commandes-web/${id}/terminer`);
    expect(fin.corps).toMatchObject({ statut: "livree", facture: expect.any(String) });
    expect((await commande(b, id)).statut).toBe("livree");
    expect(await enStock(b, p)).toBe(1);
    expect((await b.api("POST", `/commandes-web/${id}/terminer`)).corps.erreur).toBe("vente_deja_terminee");
  });

  it("payée en ligne : expédiée puis livrée avec son colis ; retirée au magasin, remise au client", async () => {
    const b = await boutiquePayante(env);
    const p = await b.article("ROBOT", 60000, 0, 3);
    const c = await commandeMobile(env, b, p);
    const id = await idDe(b, c.reference);
    expect((await b.api("GET", "/commandes-web/etapes")).corps).toMatchObject({ attente_client: 1 });
    await payerEtConfirmer(env, b, c);
    const w = await commande(b, id);
    expect(w.statut).toBe("facturee");
    await b.api("POST", `/colis/${w.colis_id}/etape`, { statut: "en_livraison" });
    expect((await commande(b, id)).statut).toBe("expediee");
    const k = await colisDe(b, w.colis_id);
    await b.api("POST", `/colis/${w.colis_id}/livraison`, { code: k.code_confirmation, recuPar: "Jean" });
    expect((await commande(b, id)).statut).toBe("livree");
    expect((await b.api("GET", `/commandes-web/${id}/suivi`)).corps.etapes.map((e: { titre: string }) => e.titre))
      .toEqual(expect.arrayContaining(["Paiement Orange Money demandé", "Paiement reçu", "Colis livré au client"]));

    const retrait = await commandeMobile(env, b, p, 1, { modeLivraison: "retrait_magasin", zoneId: undefined, adresse: undefined, telephone: "677000009" });
    const idRetrait = await idDe(b, retrait.reference);
    expect((await b.api("POST", `/commandes-web/${idRetrait}/retrait`)).corps.erreur).toBe("retrait_impossible");
    await payerEtConfirmer(env, b, retrait);
    expect((await b.api("GET", `/commandes-web/${idRetrait}/suivi`)).corps).toMatchObject({ etape: "a_traiter", prochaine: { action: "retrait" } });
    const vendeur = await utilisateur(env, b.o, "magasinier", b.G);
    expect((await env.api("POST", `/commandes-web/${idRetrait}/retrait`, vendeur)).statut).toBe(403);
    expect((await b.api("POST", `/commandes-web/${idRetrait}/retrait`)).corps).toEqual({ statut: "livree" });
    expect((await b.api("GET", "/commandes-web?etape=livree")).corps.map((x: { id: string }) => x.id).sort()).toEqual([id, idRetrait].sort());
  });

  it("précommande : de l'inscription au solde, les achats, le stock et la vente écrivent le même suivi", async () => {
    const b = await campagneEssai(env, { seuil: 1 });
    const i = await inscrireEtPayer(env, b, 1, "699500077");
    const id = (await b.sql("select id from inscriptions_precommande where reference = $1", [i.reference])).rows[0]!.id as string;
    const bc = await commandeAchat(b);
    expect((await approuver(env, b, bc)).statut).toBe(200);
    expect((await b.api("POST", `/achats/commandes/${bc}/etapes`, { etape: "expediee", date: jour() })).statut).toBe(201);
    await recevoir(b, bc, 1);
    expect((await b.api("GET", `/precommandes/inscriptions/${id}/suivi`)).corps).toMatchObject({ statut: "servie", prochaine: { texte: expect.stringMatching(/solde/) } });
    expect((await b.api("GET", "/a-traiter")).corps).toEqual(expect.arrayContaining([expect.objectContaining({ code: "soldes", nombre: 1, module: "Précommandes" })]));
    const s = await choisirSolde(env, b.org, i);
    expect((await payerSolde(env, b, s.corps.commande)).corps.statut).toBe("facturee");
    const suivi = (await b.api("GET", `/precommandes/inscriptions/${id}/suivi`)).corps;
    expect(suivi.statut).toBe("soldee");
    const liste = titres(suivi);
    expect(liste).toEqual(expect.arrayContaining([
      expect.stringMatching(/^Inscription à la précommande ARR-/), "Acompte reçu", "Place confirmée", "Seuil atteint : la commande au fournisseur se prépare",
      expect.stringMatching(/^Bon de commande .+ approuvé$/), "Arrivage : expédiée", "Marchandise reçue au dépôt", "Article mis de côté pour le client",
      expect.stringMatching(/^Commande du solde WEB-/), "Paiement reçu", expect.stringMatching(/^Acompte imputé/), expect.stringMatching(/^Facture .+ émise$/),
    ]));
    expect(liste.indexOf("Acompte reçu")).toBeLessThan(liste.indexOf("Marchandise reçue au dépôt"));
    const autre = await env.nouvelleOrganisation();
    expect((await env.api("GET", `/precommandes/inscriptions/${id}/suivi`, autre.jeton)).statut).toBe(404);
  });

  it("cloisonne le suivi par droit et par organisation", async () => {
    const b = await boutiquePayante(env);
    const p = await b.article("TASSE", 1000, 0, 2);
    const r = await commander(env, b.org, corpsCommande(b, [{ produitId: p, quantite: 1 }]));
    const id = await idDe(b, r.corps.reference);
    const magasinier = await utilisateur(env, b.o, "magasinier", b.G);
    expect((await env.api("GET", `/commandes-web/${id}/suivi`, magasinier)).statut).toBe(403);
    expect((await env.api("GET", "/commandes-web/etapes", magasinier)).statut).toBe(403);
    expect((await env.api("GET", "/a-traiter", magasinier)).corps).not.toEqual(expect.arrayContaining([expect.objectContaining({ code: "confirmer" })]));
    const autre = await env.nouvelleOrganisation();
    expect((await env.api("GET", `/commandes-web/${id}/suivi`, autre.jeton)).statut).toBe(404);
    expect((await env.api("GET", "/a-traiter", autre.jeton)).corps).toEqual([]);
  });
});
