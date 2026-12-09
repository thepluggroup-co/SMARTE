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

it("filtre par lieu servi et par stock vendable, et refuse un lieu non servi", async () => {
  const b = await boutique(env);
  const enStock = await b.article("LIEU-STOCK", 2000);
  const epuise = await b.article("LIEU-VIDE", 2000, 0, 0);
  const base = `/marketplace/${b.org}/catalogue/v3/produits`;
  const skus = async (filtre: string) => (await env.api("GET", `${base}?${filtre}`)).corps.produits.flatMap((p: { skuIds: string[] }) => p.skuIds);
  expect(await skus(`lieu=${b.lieu}`)).toEqual(expect.arrayContaining([enStock, epuise]));
  const disponibles = await skus(`lieu=${b.lieu}&disponible=true`);
  expect(disponibles).toContain(enStock);
  expect(disponibles).not.toContain(epuise);
  expect((await env.api("GET", `${base}?disponible=true`)).statut).toBe(400);
  const ailleurs = await env.api("GET", `${base}?lieu=${b.G}`);
  expect([ailleurs.statut, ailleurs.corps.erreur]).toEqual([400, "lieu_invalide"]);
});

it("applique les promotions au jour de Douala et périme un curseur d'un autre jour", async () => {
  const b = await boutique(env);
  const finie = await b.article("PROMO-HIER", 10000);
  const future = await b.article("PROMO-DEMAIN", 10000);
  await b.api("POST", "/promotions", { produitId: finie, nom: "Finie hier", type: "montant", valeur: 1000, debut: jour(-2), fin: jour(-1) });
  await b.api("POST", "/promotions", { produitId: future, nom: "Dès demain", type: "montant", valeur: 1000, debut: jour(1), fin: jour(2) });
  const base = `/marketplace/${b.org}/catalogue/v3/produits?tri=prix_asc&limite=1`;
  const premier = await env.api("GET", base);
  expect(premier.corps.produits[0].prixMinTtc).toBe(10000);
  const suivant = await env.api("GET", `${base}&curseur=${premier.corps.curseurSuivant}`);
  expect(suivant.corps.produits[0].prixMinTtc).toBe(10000);
  // Le curseur porte l'empreinte du jour et des filtres : après minuit à Douala, la page suivante est à recharger.
  const ancre = JSON.parse(Buffer.from(premier.corps.curseurSuivant, "base64url").toString("utf8"));
  const veille = Buffer.from(JSON.stringify({ ...ancre, contexte: "0".repeat(64) })).toString("base64url");
  const perime = await env.api("GET", `${base}&curseur=${veille}`);
  expect([perime.statut, perime.corps.erreur]).toEqual([409, "curseur_perime"]);
  expect((await env.api("GET", `${base}&q=autre&curseur=${premier.corps.curseurSuivant}`)).statut).toBe(409);
});

it("garde un produit dont une seule variante tient dans le budget, sans la variante trop chère", async () => {
  const b = await boutique(env);
  const modele = (await b.api("POST", "/produits", { entiteId: b.G, code: "VAR-MOD", nom: "Climatiseur Inverter", suiviStock: false, prixVente: 0 })).corps.id;
  const petit = await b.article("VAR-9000", 150000);
  const grand = await b.article("VAR-18000", 260000);
  await b.sql("update produits set parent_id = $1 where id = any($2)", [modele, [petit, grand]]);
  const chercher = async (budget?: number) => (await env.api("GET",
    `/marketplace/${b.org}/catalogue/v3/produits?q=climatiseur${budget ? `&prixMax=${budget}` : ""}`)).corps.produits;
  const tous = await chercher();
  expect(tous).toHaveLength(1);
  expect(tous[0]).toMatchObject({ id: modele, prixMinTtc: 150000 });
  expect(tous[0].skuIds).toEqual([petit, grand]);
  const budget = await chercher(200000);
  expect(budget).toHaveLength(1);
  expect(budget[0].skuIds).toEqual([petit]);
  expect(await chercher(100000)).toEqual([]);
});

/** Avis vérifié d'un client sur un article, comme dans avispublics.test.ts. */
const avis = (b: Awaited<ReturnType<typeof boutique>>, produitId: string, nom: string, note: number, statut = "publie") => b.sql(
  `with t as (insert into tiers (organisation_id, type, nom, telephone, roles, branche_id) values (org_courante(), 'personne', $1, '237699000078', '{client}', $2) returning id),
   d as (insert into demandes_retour (organisation_id, entite_id, code, cible_type, cible, source_type, source_id, tiers_id, repondu_le)
         select org_courante(), $2, md5(random()::text), 'commande', 'Commande livrée', 'colis', gen_random_uuid(), t.id, now() from t returning id)
   insert into retours_clients (organisation_id, demande_id, produit_id, note, statut, motif_moderation)
   select org_courante(), d.id, $3, $4, $5, $6 from d`,
  [nom, b.G, produitId, note, statut, statut === "masque" ? "Hors sujet" : null],
);

it("donne à chaque produit son univers, sa courte description et la note de ses avis publiés, sans rien inventer", async () => {
  const b = await boutique(env);
  const froid = (await b.api("POST", "/categories-articles", { entiteId: b.G, nom: "Froid" })).corps.id;
  await b.sql(
    `insert into catalogue_taxonomie (organisation_id, branche_id, code, nom, parent, rang, categorie_erp_id) values
       (org_courante(), $1, 'ELM', 'Électroménagers', null, 1, null),
       (org_courante(), $1, 'ELM-FRO', 'Froid', 'ELM', 2, null),
       (org_courante(), $1, 'ELM-FRO-REF', 'Réfrigérateurs', 'ELM-FRO', 3, $2)`,
    [b.G, froid],
  );
  const frigo = (await b.api("POST", "/produits", {
    entiteId: b.G, code: "FRIGO", nom: "Réfrigérateur 300 L", suiviStock: true, prixVente: 200000, categorieId: froid,
  })).corps.id;
  await b.sql(
    `insert into textes_vente (organisation_id, produit_id, version, titre, description, points_cles, source, statut, auteur_id, publie_par, publie_le)
     select org_courante(), $1, 1, 'Réfrigérateur 300 L', 'Froid ventilé, 300 litres.', '{Froid ventilé,300 litres,Classe A}', 'manuel', 'publie', u.id, u.id, now()
     from utilisateurs u order by u.cree_le limit 1`,
    [frigo],
  );
  // Famille de la taxonomie standard (integrations/glomari/catalogue), rattachée par la route de l'ERP.
  const ustensiles = (await b.api("POST", "/categories-articles", { entiteId: b.G, nom: "Ustensiles" })).corps.id;
  expect((await b.api("PUT", "/catalogue-intelligence/taxonomie/rattachement", { branche: b.G, code: "CUI-USTENSILES", categorieErpId: ustensiles })).statut).toBe(200);
  const louche = (await b.api("POST", "/produits", {
    entiteId: b.G, code: "LOUCHE", nom: "Louche inox", suiviStock: true, prixVente: 3500, categorieId: ustensiles,
  })).corps.id;
  const lampe = await b.article("LAMPE", 5000);
  await avis(b, frigo, "Awa Ngono", 5);
  await avis(b, frigo, "Paul Eto", 4);
  await avis(b, frigo, "Alain Mvondo", 1, "masque");

  const r = await env.api("GET", `/marketplace/${b.org}/catalogue/v3/produits`);
  expect(r.statut).toBe(200);
  const produit = (id: string) => r.corps.produits.find((p: { skuIds: string[] }) => p.skuIds.includes(id));
  // Un avis masqué ne compte pas : moyenne de 5 et 4, deux avis.
  expect(produit(frigo)).toMatchObject({ univers: "ELM", accroche: "Froid ventilé, 300 litres.", avis: { moyenne: 4.5, nombre: 2 } });
  expect(produit(louche)).toMatchObject({ univers: "CUI", avis: null });
  expect(produit(lampe)).toMatchObject({ univers: null, accroche: null, avis: null });
  expect(produit(frigo)).toMatchObject({ prixMinTtc: expect.any(Number), devise: "XAF", photo: null });
  expect(JSON.stringify(r.corps)).not.toMatch(/Awa|Paul Eto|Mvondo|237699000078/);
});
