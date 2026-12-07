import { afterAll, expect, it } from "vitest";
import { boutique, jour } from "./canaloutils.js";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);

it("pagine les parents à prix TTC égal et garde la résolution de chaque SKU", async () => {
  const b = await boutique(env);
  const a = await b.article("TEL-1", 1000, 19.25);
  const autre = await b.article("TEL-2", 1193);
  const base = `/marketplace/${b.org}/catalogue/v3`;
  const page = async (curseur?: string) => env.api("GET", `${base}/produits?tri=prix_asc&limite=1${curseur ? "&curseur=" + encodeURIComponent(curseur) : ""}`);
  const premier = await page();
  expect(premier.statut).toBe(200);
  expect(premier.corps.produits).toHaveLength(1);
  expect(premier.corps.produits[0].prixMinTtc).toBe(1193);
  const suivant = await page(premier.corps.curseurSuivant);
  expect(suivant.corps.produits).toHaveLength(1);
  expect(suivant.corps.produits[0].id).not.toBe(premier.corps.produits[0].id);
  expect(suivant.corps.curseurSuivant).toBeNull();
  expect((await env.api("POST", `${base}/references`, undefined, { skuIds: [a, autre] })).corps.references).toHaveLength(2);
  expect(JSON.stringify(premier.corps)).not.toMatch(/cout|fournisseur|marge/);
});

it("combine synonymes et prix plafond avant la page et utilise le TTC promu", async () => {
  const b = await boutique(env);
  const creer = async (code: string, nom: string, prixVente: number) =>
    (await b.api("POST", "/produits", { entiteId: b.G, code, nom, suiviStock: true, prixVente })).corps.id;
  const tel = await creer("A01", "Smartphone Android", 120000);
  await creer("A02", "Téléphone Android plus", 100000);
  await b.api("POST", "/promotions", { produitId: tel, nom: "Remise de recette", type: "montant", valeur: 25000, debut: jour(), fin: jour() });
  const url = `/marketplace/${b.org}/catalogue/v3/produits?q=${encodeURIComponent("téléphone Android moins de 100 000 FCFA")}`;
  const r = await env.api("GET", url);
  expect(r.statut).toBe(200);
  expect(r.corps.produits.map((p: { skuIds: string[]; prixMinTtc: number }) => [p.skuIds[0], p.prixMinTtc])).toEqual([[tel, 95000]]);
});

it("retrouve les usages types et tolère une faute de frappe simple", async () => {
  const b = await boutique(env);
  const exemples = [
    ["Réfrigérateur économique 300 L", "refrigerateur economique 300 L"],
    ["Ordinateur étudiant", "ordinateur etudiant"],
    ["Bureau télétravail", "bureau télétravail"],
    ["Ventilateur rechargeable", "ventilteur rechargeable"],
    ["Équipement boutique e-commerce", "équipement boutique e-commerce"],
  ];
  for (const [index, [nom]] of exemples.entries()) {
    await b.api("POST", "/produits", { entiteId: b.G, code: `RECH-${index}`, nom, suiviStock: true, prixVente: 15000 });
  }
  for (const [nom, q] of exemples) {
    const r = await env.api("GET", `/marketplace/${b.org}/catalogue/v3/produits?q=${encodeURIComponent(q!)}`);
    expect(r.statut).toBe(200);
    expect(r.corps.produits.some((p: { nom: string }) => p.nom === nom)).toBe(true);
  }
});

it("utilise plusieurs paliers fractionnaires pour le TTC à l’unité", async () => {
  const b = await boutique(env);
  const id = await b.article("TRANCHES", 1000, 19.25);
  await b.sql("update produits set paliers_actif = true, mode_palier = 'tranches' where id = $1", [id]);
  await b.sql(
    "insert into paliers_prix (organisation_id, produit_id, quantite_min, prix) values (org_courante(),$1,1.25,800),(org_courante(),$1,1.5,600)", [id],
  );
  const historique = (await env.api("GET", `/marketplace/${b.org}/catalogue`)).corps.catalogue;
  const v3 = (await env.api("GET", `/marketplace/${b.org}/catalogue/v3/produits?tri=prix_asc`)).corps.produits;
  expect(historique[0].prix_ttc).toBe(894);
  expect(v3[0].prixMinTtc).toBe(894);
});
