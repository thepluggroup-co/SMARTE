import { afterAll, expect, it } from "vitest";
import { creerServeur } from "../src/serveur.js";
import { boutique } from "./canaloutils.js";
import { environnement, OPTIONS } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);

it("rend une fiche canonique et exclut l’aperçu et les SKU retirés", async () => {
  const b = await boutique(env);
  const id = await b.article("FICHE");
  const adresse = `/marketplaces/glomari/produits/${id}?o=${b.org}`;
  const r = await env.api("GET", adresse);
  expect(r.statut).toBe(200);
  expect(r.corps).toContain('rel="canonical"');
  expect(r.corps).toContain("Article FICHE");
  expect((await env.app.inject(`/marketplaces/glomari.html?o=${b.org}&apercu=1`)).headers["x-robots-tag"]).toBe("noindex");
  const vitrine = await creerServeur(env.poolApp, { ...OPTIONS, vitrines: { organisation: b.org } });
  try {
    const sitemap = () => vitrine.inject("/marketplaces/glomari/sitemap.xml");
    const publicAvant = await sitemap();
    expect(publicAvant.statusCode).toBe(200);
    expect(publicAvant.body).toContain(`/marketplaces/glomari/produits/${id}</loc>`);
    await b.sql("update produits set actif = false where id = $1", [id]);
    expect((await env.api("GET", adresse)).statut).toBe(404);
    expect((await sitemap()).body).not.toContain(id);
  } finally { await vitrine.close(); }
});
