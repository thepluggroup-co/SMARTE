import { afterAll, expect, it } from "vitest";
import { catalogueEssai } from "./catalogueoutils.js";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);

it("publie un pack habilité avec ses prix SMARTE, puis signale un SKU retiré", async () => {
  const b = await catalogueEssai(env);
  const sku = await b.article("PACK", 2000);
  const { id: cours } = (await b.api("POST", "/cours", { entiteId: b.o.entites.GTA, titre: "Formation équipement" })).corps;
  await b.api("POST", `/cours/${cours}/lecons`, { titre: "Leçon", contenu: "Contenu de recette" });
  await b.api("PATCH", `/cours/${cours}`, { publie: true });
  await b.api("PUT", `/cours/${cours}/boutique`, { enBoutique: true, prix: 1000 });
  const charger = () => env.api("GET", `/marketplace/${b.org}/catalogue/v3/collections/essentiel`);
  const entree = { slug: "essentiel", titre: "Essentiel", type: "pack", budget: 3000, cours,
    composants: [{ sku, essentiel: true, quantite: 1 }] };
  expect((await env.api("POST", "/catalogue-intelligence/contenus", b.identites.lecture, entree)).statut).toBe(403);
  const preparation = await env.api("POST", "/catalogue-intelligence/contenus", b.identites.marketing, entree);
  expect(preparation.statut).toBe(201);
  expect((await charger()).statut).toBe(404);
  const etape = async (action: string, revision: number) => env.api("POST",
    `/catalogue-intelligence/contenus/${preparation.corps.id}/transitions`, b.identites.marketing, { action, revision });
  const approuve = await etape("approuver", 1);
  expect(approuve.statut).toBe(200);
  expect((await etape("publier", approuve.corps.revision)).statut).toBe(200);
  const publie = await charger();
  expect(publie.corps).toMatchObject({ type: "pack", budget: 3000, formation: { id: cours }, composants: [{ sku, prixTtc: 2000, essentiel: true }] });
  expect((await env.api("GET", `/marketplace/${b.org}/catalogue/v3/collections?cours=${cours}`)).corps.contenus)
    .toEqual([expect.objectContaining({ slug: "essentiel" })]);
  await b.sql("update produits set actif = false where id = $1", [sku]);
  expect((await charger()).corps.composants).toEqual([{ sku, essentiel: true, quantite: 1, indisponible: true }]);
});

it("relie une passerelle GTA à un pack publié, avec la compétence visée et les contraintes du pack", async () => {
  const b = await catalogueEssai(env);
  const sku = await b.article("RINGLIGHT", 12500);
  const { id: cours } = (await b.api("POST", "/cours", { entiteId: b.o.entites.GTA, titre: "Photo produit" })).corps;
  await b.api("POST", `/cours/${cours}/lecons`, { titre: "Leçon", contenu: "Contenu de recette" });
  await b.api("PATCH", `/cours/${cours}`, { publie: true });
  await b.api("PUT", `/cours/${cours}/boutique`, { enBoutique: true, prix: 1000 });
  const creer = async (corps: object) => (await env.api("POST", "/catalogue-intelligence/contenus", b.identites.marketing, corps)).corps;
  const etape = (id: string, action: string, revision: number) => env.api("POST",
    `/catalogue-intelligence/contenus/${id}/transitions`, b.identites.marketing, { action, revision });
  const publier = async (id: string) => {
    const approuve = await etape(id, "approuver", 1);
    expect(approuve.statut).toBe(200);
    return etape(id, "publier", approuve.corps.revision);
  };
  const passerelle = await creer({ slug: "photo-produit", titre: "S'équiper pour la photo produit", type: "passerelle", cours,
    competence: "Photographier ses produits pour la vente en ligne", cible: "studio-photo" });
  // Le pack visé doit être publié avant la passerelle.
  expect((await etape(passerelle.id, "approuver", 1)).corps.erreur).toBe("catalogue_preuves");
  const contraintesHorsPack = await creer({ slug: "mauvaise", titre: "Mauvaise", type: "passerelle", cours, contraintes: ["Prise 220 V"] });
  expect((await etape(contraintesHorsPack.id, "approuver", 1)).statut).toBe(400);

  const pack = await creer({ slug: "studio-photo", titre: "Studio photo", type: "pack", budget: 20000,
    contraintes: ["Une prise 220 V à proximité"], composants: [{ sku, essentiel: true, quantite: 1 }] });
  expect((await publier(pack.id)).statut).toBe(200);
  expect((await env.api("GET", `/marketplace/${b.org}/catalogue/v3/collections/studio-photo`)).corps.contraintes).toEqual(["Une prise 220 V à proximité"]);
  expect((await publier(passerelle.id)).statut).toBe(200);
  const detail = () => env.api("GET", `/marketplace/${b.org}/catalogue/v3/collections/photo-produit`);
  const liste = async () => (await env.api("GET", `/marketplace/${b.org}/catalogue/v3/collections?cours=${cours}`)).corps.contenus;
  expect((await detail()).corps).toMatchObject({ type: "passerelle", formation: { id: cours },
    competence: "Photographier ses produits pour la vente en ligne", cible: { slug: "studio-photo", titre: "Studio photo" } });
  expect(await liste()).toEqual([expect.objectContaining({ slug: "photo-produit", cible: "studio-photo" })]);

  // Pack archivé : la passerelle reste publiée mais ne mène plus nulle part.
  const { rows: [p] } = await b.sql("select revision from catalogue_contenus where id = $1", [pack.id]);
  expect((await etape(pack.id, "archiver", p!.revision)).statut).toBe(200);
  expect((await detail()).corps.cible).toBeNull();
  expect(await liste()).toEqual([expect.objectContaining({ slug: "photo-produit", cible: null })]);
});
