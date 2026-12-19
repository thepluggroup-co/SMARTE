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

// PNG d'un pixel, pour les photos.
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

it("retire de la fiche une photo supprimée et n'indexe que l'organisation par défaut", async () => {
  const b = await boutique(env);
  const id = await b.article("MEDIA");
  const fiche = async () => (await env.api("GET", `/marketplaces/glomari/produits/${id}?o=${b.org}`)).corps as string;
  expect((await b.api("PUT", `/produits/${id}/photos/1`, { image: PNG })).statut).toBe(200);
  const avec = await fiche();
  expect(avec).toContain(`/produits/${id}/photos/1`);
  expect(avec).toContain('"image":');
  expect((await b.api("DELETE", `/produits/${id}/photos/1`)).statut).toBe(200);
  const sans = await fiche();
  expect(sans).not.toContain("/photos/");
  expect(sans).not.toContain('"image":');

  const autre = await env.app.inject(`/marketplaces/glomari/produits/${id}?o=${b.org}`);
  expect(autre.headers["x-robots-tag"]).toBe("noindex");
  expect(autre.body).toContain(`produits/${id}?o=${b.org}"`);
  const vitrine = await creerServeur(env.poolApp, { ...OPTIONS, vitrines: { organisation: b.org } });
  try {
    const parDefaut = await vitrine.inject(`/marketplaces/glomari/produits/${id}`);
    expect(parDefaut.statusCode).toBe(200);
    expect(parDefaut.headers["x-robots-tag"]).toBeUndefined();
    expect(parDefaut.body).toContain(`/marketplaces/glomari/produits/${id}"`);
  } finally { await vitrine.close(); }
});
