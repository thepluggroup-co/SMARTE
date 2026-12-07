import { readFile } from "node:fs/promises";
import { afterAll, expect, it } from "vitest";
import { catalogueEssai } from "./catalogueoutils.js";
import { commander, corpsCommande, suivre } from "./canaloutils.js";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);

it("conserve les prix de marché du pilote sans autorisation de vente", async () => {
  const b = await catalogueEssai(env);
  const manifeste = JSON.parse(await readFile(new URL("../integrations/glomari/catalogue/lotpilote.json", import.meta.url), "utf8"));
  const preparation = await b.api("POST", "/catalogue-intelligence/imports", manifeste);
  expect(preparation.statut).toBe(201);
  const { id, empreinte } = preparation.corps;
  const appliquer = () => b.api("POST", `/catalogue-intelligence/imports/${id}/appliquer`, { empreinte });
  const recu = await appliquer();
  expect(recu.statut).toBe(200);
  expect(await appliquer()).toEqual(recu);
  const { fiches: [fiche] } = (await b.api("GET", "/catalogue-intelligence/fiches")).corps;
  expect(fiche.statut).toBe("brouillon");
  const { fichiers } = (await b.api("GET", "/catalogue-intelligence/exports")).corps;
  expect(fichiers["product-prices.json"]).toMatchObject([
    { type: "prix_observe", montant: 78500, nature: "observe", devise: "XAF" },
    { type: "prix_observe", montant: 92000, nature: "observe", devise: "XAF" },
  ]);
  let revision = fiche.revision;
  for (const action of ["soumettre", "verifier", "approuver"]) {
    const r = await b.api("POST", `/catalogue-intelligence/fiches/${fiche.id}/transitions`, {
      action, revisionAttendue: revision, motif: "Vérification du lot pilote",
    });
    if (action === "approuver") {
      expect(r).toEqual({ statut: 409, corps: { erreur: "catalogue_preuves", details: { manque: ["prix", "fournisseur", "remise"] } } });
    } else {
      expect(r.statut).toBe(200);
      revision = r.corps.revision;
    }
  }
  expect((await env.api("GET", `/marketplace/${b.org}/catalogue/v3/produits/samsung-galaxy-a07`)).statut).toBe(404);
});

it("préserve la cohorte adoptée, puis retire un SKU sans retirer sa commande", async () => {
  const b = await catalogueEssai(env);
  const produitId = await b.article("HERITE", 1000, 0, 3);
  const historique = await commander(env, b.org, corpsCommande(b, [{ produitId, quantite: 1 }]));
  expect(historique.statut).toBe(201);
  const adoption = await b.api("POST", "/catalogue-intelligence/adoption", {});
  expect(adoption.statut).toBe(200);
  const horsCohorte = await b.article("NOUVEAU", 2000);
  const lire = async () => (await env.api("GET", `/marketplace/${b.org}/catalogue`)).corps.catalogue
    .map((x: { id: string }) => x.id);
  expect(await lire()).toEqual([produitId]);
  expect((await commander(env, b.org, corpsCommande(b, [{ produitId: horsCohorte, quantite: 1 }]))).statut).toBe(409);

  const preuves = ["identite", "prix", "fournisseur", "remise"].map((type) => ({ type, reference: "preuve de recette", date: "2026-11-29" }));
  const lot = (await b.api("POST", "/catalogue-intelligence/imports", { versionSchema: 1, origine: "test", fiches: [{
    cle: "herite", slug: "herite", nom: "Hérité", famille: "CUI-USTENSILES",
    variantes: [{ code: "HERITE", produitId }], preuves,
  }] })).corps;
  await b.api("POST", `/catalogue-intelligence/imports/${lot.id}/appliquer`, { empreinte: lot.empreinte });
  const dossier = (await b.api("GET", "/catalogue-intelligence/fiches")).corps.fiches[0];
  const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
  expect((await b.api("PUT", `/produits/${produitId}/photos/1`, { image })).statut).toBe(200);
  let revision = dossier.revision;
  for (const action of ["soumettre", "verifier", "approuver", "publier", "retirer"]) {
    const r = await b.api("POST", `/catalogue-intelligence/fiches/${dossier.id}/transitions`, {
      revisionAttendue: revision, action, motif: "Recette de publication",
    });
    expect(r.statut).toBe(200);
    revision = r.corps.revision;
    if (action === "publier") {
      expect(await lire()).toEqual([produitId]);
      expect((await env.api("GET", `/marketplace/${b.org}/produits/${produitId}/photos/1`)).statut).toBe(404);
    }
  }
  expect(await lire()).toEqual([]);
  expect((await suivre(env, b.org, historique.corps)).statut).toBe(200);
});

it("exige une preuve de chaîne du froid avant d’approuver une offre alimentaire", async () => {
  const b = await catalogueEssai(env);
  const preuves = ["identite", "prix", "fournisseur", "remise", "conformite"]
    .map((type) => ({ type, reference: "preuve de recette", date: "2026-11-29" }));
  const lot = (await b.api("POST", "/catalogue-intelligence/imports", {
    versionSchema: 1, origine: "test", fiches: [{ cle: "lait", slug: "lait", nom: "Lait de recette", famille: "ALI-PRODUITS-LAITIERS",
      variantes: [{ code: "LAIT" }], details: { chaineDuFroid: true }, preuves }],
  })).corps;
  expect((await b.api("POST", `/catalogue-intelligence/imports/${lot.id}/appliquer`, { empreinte: lot.empreinte })).statut).toBe(200);
  const fiche = (await b.api("GET", "/catalogue-intelligence/fiches")).corps.fiches[0];
  const transition = (action: string, revisionAttendue: number) => b.api("POST", `/catalogue-intelligence/fiches/${fiche.id}/transitions`,
    { action, revisionAttendue, motif: "Recette de la chaîne du froid" });
  expect((await transition("soumettre", 1)).statut).toBe(200);
  expect((await transition("verifier", 2)).statut).toBe(200);
  const approbation = await transition("approuver", 3);
  expect(approbation.statut).toBe(409);
  expect(approbation.corps.details.manque).toEqual(["chaine_du_froid"]);
});
