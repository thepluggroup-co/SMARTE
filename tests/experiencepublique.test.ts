import { afterAll, expect, it } from "vitest";
import { catalogueEssai } from "./catalogueoutils.js";
import { jour } from "./canaloutils.js";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);

it("expose les dimensions de la variante publiée tant que la preuve est valable", async () => {
  const b = await catalogueEssai(env);
  const sku = await b.article("STUDIO", 5400);
  const autre = await b.article("STUDIO-EXPIRE", 11000);
  const preuve = "Dossier de dimensions de recette";
  const ancienne = "Preuve de dimensions expirée";
  const dimensions = { largeurMm: 200, profondeurMm: 300, hauteurMm: 400, preuve };
  const commande = { versionSchema: 1, origine: "test", fiches: [{
    cle: "studio", slug: "studio", nom: "Article Studio", famille: "CUI-USTENSILES",
    variantes: [{ code: "STUDIO", produitId: sku, dimensions },
      { code: "STUDIO-EXPIRE", produitId: autre, attributs: { Version: "Précédente" }, dimensions: { ...dimensions, preuve: ancienne } }],
    preuves: [...["identite", "prix", "fournisseur", "remise", "dimensions"].map((type) => ({ type, reference: preuve, date: jour() })),
      { type: "dimensions", reference: ancienne, date: "2025-01-01", expireLe: "2025-01-02" }],
  }] };
  const lot = (await b.api("POST", "/catalogue-intelligence/imports", commande)).corps;
  expect((await b.api("POST", `/catalogue-intelligence/imports/${lot.id}/appliquer`, { empreinte: lot.empreinte })).statut).toBe(200);
  const f = (await b.api("GET", "/catalogue-intelligence/fiches")).corps.fiches[0];
  const lecture = async (id = sku) => (await env.api("POST", `/marketplace/${b.org}/catalogue/v3/references`, undefined, { skuIds: [id] })).corps.references[0];
  expect((await lecture()).dimensions).toBeUndefined();
  for (const [i, action] of ["soumettre", "verifier", "approuver", "publier"].entries()) {
    expect((await b.api("POST", `/catalogue-intelligence/fiches/${f.id}/transitions`, {
      action, revisionAttendue: i + 1, motif: "Recette de dimensions",
    })).statut).toBe(200);
  }
  expect(await lecture()).toMatchObject({ dimensions: { largeurMm: 200, profondeurMm: 300, hauteurMm: 400 }, prixTtc: 5400, unite: expect.any(String) });
  expect((await lecture()).dimensions).not.toHaveProperty("preuve");
  expect(await lecture(autre)).toMatchObject({ prixTtc: 11000 });
  expect((await lecture(autre)).dimensions).toBeUndefined();
});

it("filtre les contenus Explore et leurs médias par publication et validité", async () => {
  const b = await catalogueEssai(env);
  const admin = "/catalogue-intelligence/contenus";
  const boutique = `/marketplace/${b.org}/catalogue/v3/collections`;
  const image = { url: "/marketplaces/images/accueilglomari.jpg", source: "Autorisation interne de recette", alt: "Hall de présentation" };
  const creer = async (slug: string, media?: typeof image & { expireLe?: string }) => {
    const r = await b.api("POST", admin, { slug, titre: slug, type: "explore", media });
    expect(r.statut).toBe(201);
    return r.corps.id;
  };
  const transition = (id: string, action: string, revision: number) => b.api("POST", `${admin}/${id}/transitions`, { action, revision });
  expect((await transition(await creer("sans-media"), "approuver", 1)).statut).toBe(409);
  expect((await transition(await creer("media-externe", { ...image, url: "https://example.test/image.jpg" }), "approuver", 1)).statut).toBe(400);
  for (const [slug, media] of [["actif", image], ["expire", { ...image, expireLe: "2025-01-02" }]] as const) {
    const id = await creer(slug, media);
    expect((await env.api("GET", `${boutique}/${slug}`)).statut).toBe(404);
    expect((await transition(id, "approuver", 1)).statut).toBe(200);
    expect((await transition(id, "publier", 2)).statut).toBe(200);
  }
  const lire = await env.api("GET", `${boutique}/actif`);
  expect(lire.corps.media).toEqual({ url: image.url, alt: image.alt });
  expect((await env.api("GET", `${boutique}/expire`)).statut).toBe(404);
  expect((await env.api("GET", `${boutique}?type=explore`)).corps.contenus.map((c: { slug: string }) => c.slug)).toEqual(["actif"]);
});

it("programme les contenus par univers et exige des sous-titres locaux pour une vidéo", async () => {
  const b = await catalogueEssai(env);
  const admin = "/catalogue-intelligence/contenus";
  const boutique = `/marketplace/${b.org}/catalogue/v3/collections`;
  const video = { url: "/medias/demo.webm", source: "Autorisation interne de recette", alt: "Démonstration de recette" };
  const creer = async (slug: string, details = {}) => {
    const r = await b.api("POST", admin, { slug, titre: slug, type: "explore", univers: "CUI", famille: "CUI-USTENSILES", media: video, ...details });
    expect(r.statut).toBe(201);
    return r.corps.id;
  };
  const transition = (id: string, action: string, revision: number) => b.api("POST", `${admin}/${id}/transitions`, { action, revision });
  const media = { ...video, sousTitres: "/medias/demo-fr.vtt" };
  expect((await transition(await creer("sans-vtt"), "approuver", 1)).statut).toBe(409);
  expect((await transition(await creer("faux-vtt", { media: { ...video, sousTitres: "/medias/demo.jpg" } }), "approuver", 1)).statut).toBe(400);
  expect((await transition(await creer("univers-incoherent", { univers: "INF", media }), "approuver", 1)).statut).toBe(400);
  expect((await transition(await creer("dates-incoherentes", { debut: "2099-02-01", fin: "2099-01-01", media }), "approuver", 1)).statut).toBe(400);
  for (const id of [await creer("valide", { media }), await creer("a-venir", { media, debut: "2099-01-01" })]) {
    expect((await transition(id, "approuver", 1)).statut).toBe(200);
    expect((await transition(id, "publier", 2)).statut).toBe(200);
  }
  expect((await env.api("GET", `${boutique}?type=explore&univers=CUI`)).corps.contenus).toEqual([
    { slug: "valide", type: "explore", titre: "valide", univers: "CUI", famille: "CUI-USTENSILES" },
  ]);
  expect((await env.api("GET", `${boutique}?type=explore&univers=INF`)).corps.contenus).toEqual([]);
  expect((await env.api("GET", `${boutique}/a-venir`)).statut).toBe(404);
  expect((await env.api("GET", `${boutique}/valide`)).corps.media).toEqual({ url: video.url, alt: video.alt, sousTitres: media.sousTitres });
});

it("conserve une scène sans média valide et retire les points des SKU indisponibles", async () => {
  const b = await catalogueEssai(env);
  const sku = await b.article("SCENE");
  const admin = "/catalogue-intelligence/contenus";
  const boutique = `/marketplace/${b.org}/catalogue/v3/collections`;
  const point = { sku, libelle: "Choisir cet article", x: 37, y: 62 };
  const document = { titre: "Scène", slug: "scene", type: "world", univers: "CUI", famille: "CUI-USTENSILES",
    composants: [{ sku, quantite: 2 }], points: [point],
    media: { url: "/medias/scene.webp", source: "Autorisation de recette", alt: "Scène", expireLe: "2025-01-01" } };
  const invalide = await b.api("POST", admin, { ...document, slug: "point-invalide", composants: [] });
  expect((await b.api("POST", `${admin}/${invalide.corps.id}/transitions`, { action: "approuver", revision: 1 })).statut).toBe(400);
  const r = await b.api("POST", admin, document);
  expect(r.statut).toBe(201);
  for (const [i, action] of ["approuver", "publier"].entries()) {
    expect((await b.api("POST", `${admin}/${r.corps.id}/transitions`, { action, revision: i + 1 })).statut).toBe(200);
  }
  const lire = () => env.api("GET", `${boutique}/scene`);
  const avant = await lire();
  expect(avant.statut).toBe(200);
  expect(avant.corps).toMatchObject({ univers: "CUI", famille: "CUI-USTENSILES", points: [point], composants: [{ sku, quantite: 2 }] });
  expect(avant.corps).not.toHaveProperty("media");
  await b.sql("update produits set actif = false where id = $1", [sku]);
  expect((await lire()).corps.points).toEqual([]);
});
