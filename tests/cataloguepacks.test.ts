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
