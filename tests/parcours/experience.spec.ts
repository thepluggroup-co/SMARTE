import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { jetonRecette, referencesVitrine } from "./catalogueoutils.js";

async function contenuRecette(request: APIRequestContext, donnees: Record<string, unknown>) {
  const chemin = "/catalogue-intelligence/contenus";
  const headers = { authorization: `Bearer ${await jetonRecette(request)}` };
  const creation = await request.post(chemin, { headers, data: donnees });
  expect(creation.status()).toBe(201);
  const { id, revision: numero } = await creation.json();
  let revision = numero;
  return async (action: string) => {
    const r = await request.post(`${chemin}/${id}/transitions`, { headers, data: { action, revision } });
    expect(r.status()).toBe(200);
    revision = (await r.json()).revision;
  };
}

test("rejoue les étapes fictives du suivi au clavier", async ({ page }) => {
  await page.goto("/marketplaces/glomari.html?apercu=1");
  await page.getByRole("button", { name: "Essayer le suivi d’une commande" }).click();
  const dialogue = page.getByRole("dialog");
  await expect(dialogue.getByText("Commande fictive GLM-2026-00842")).toBeVisible();
  await dialogue.getByRole("slider", { name: "Étape de démonstration" }).press("End");
  await expect(dialogue.locator('[aria-current="step"]')).toHaveText("Livraison effectuée");
});

test("rouvre une composition 2D avec quantités et budget dans un autre contexte", async ({ page, request, browser }) => {
  const { catalogue } = await referencesVitrine(request);
  const mixeur = catalogue.find((p) => p.code === "MIX-DEMO")!;
  await page.goto(`/marketplaces/glomari.html?v3=1&studio=${mixeur.id}:3&budget=75000`);
  const dialogue = page.getByRole("dialog");
  const quantite = dialogue.getByRole("spinbutton", { name: "Quantité · Mixeur compact" });
  await expect(quantite).toHaveValue("3");
  await expect(dialogue.getByRole("spinbutton", { name: "Budget en FCFA" })).toHaveValue("75000");
  await quantite.fill("2");
  await dialogue.getByRole("button", { name: "Préparer le lien de la composition" }).click();
  const href = await dialogue.getByRole("link", { name: "Ouvrir la composition" }).getAttribute("href");
  const autre = await browser.newContext({ reducedMotion: "reduce" });
  try {
    const nouveau = await autre.newPage();
    await nouveau.goto(href!);
    await expect(nouveau.getByRole("dialog").getByRole("spinbutton", { name: "Quantité · Mixeur compact" })).toHaveValue("2");
    await expect(nouveau.getByRole("dialog").getByText("Dimensions à confirmer", { exact: false })).toBeVisible();
  } finally { await autre.close(); }
});

test("filtre World par univers et garde les points, la famille et Studio utilisables sans image", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const article = catalogue.find((p) => p.code === "MIX-DEMO")!;
  const suffixe = randomUUID();
  const titre = `Scène cuisine ${suffixe}`;
  const image = "/marketplaces/images/microondes.jpg";
  const transition = await contenuRecette(request, { titre, slug: `scene-${suffixe}`, type: "world", univers: "CUI", famille: "CUI-USTENSILES",
    points: [{ sku: article.id, libelle: "Consulter le mixeur", x: 40, y: 55 }], composants: [{ sku: article.id, quantite: 2 }],
    media: { url: image, alt: "Scène de cuisine de recette", source: "Image interne d’aperçu" } });
  try {
    await transition("approuver");
    await transition("publier");
    await page.goto("/marketplaces/glomari.html?v3=1");
    const world = page.getByRole("button", { name: "World", exact: true });
    const dialogue = page.getByRole("dialog");
    const filtre = dialogue.getByLabel("Univers des contenus");
    const scene = dialogue.getByRole("button", { name: titre });
    await page.getByLabel("Mode d’expérience").selectOption("immersive");
    await world.click();
    await expect(filtre.locator("option")).toHaveCount(10);
    await filtre.selectOption("INF");
    await expect(dialogue.getByText("Aucun contenu publié pour le moment.")).toBeVisible();
    await filtre.selectOption("CUI");
    await scene.click();
    await expect(dialogue.getByRole("img", { name: "Scène de cuisine de recette" })).toBeVisible();
    await expect(dialogue.getByRole("button", { name: "Dans l’image · Consulter le mixeur" })).toBeVisible();
    await dialogue.getByRole("button", { name: "Revenir à World" }).click();
    await expect(filtre).toHaveValue("CUI");
    await page.route(`**${image}`, (r) => r.abort());
    await scene.click();
    await expect(dialogue.getByText("L’image de cette scène est indisponible.")).toBeVisible();
    await dialogue.getByRole("button", { name: "Consulter le mixeur", exact: true }).press("Enter");
    await expect(dialogue.getByRole("heading", { name: "Mixeur compact" })).toBeVisible();
    await page.keyboard.press("Escape");
    await world.click();
    await scene.click();
    await dialogue.getByRole("button", { name: "Composer à partir de cette scène" }).press("Enter");
    await expect(dialogue.getByRole("spinbutton", { name: "Quantité · Mixeur compact" })).toHaveValue("2");
    await page.keyboard.press("Escape");
    await world.click();
    await scene.click();
    await dialogue.getByRole("button", { name: /Voir .* dans la boutique/ }).press("Enter");
    await expect(page).toHaveURL(/categorie=CUI-USTENSILES/);
    await expect(page.getByLabel("Univers ou famille")).toBeFocused();
  } finally { await transition("archiver"); }
});

test("charge la vidéo Explore sous-titrée sur demande et garde les fiches en cas d’échec", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const article = catalogue.find((p) => p.code === "MIX-DEMO")!;
  const suffixe = randomUUID();
  const titre = `Vidéo de recette ${suffixe}`;
  const url = `/medias/recette-${suffixe}.webm`;
  const sousTitres = `/medias/recette-${suffixe}.vtt`;
  const transition = await contenuRecette(request, { titre, slug: `guide-${suffixe}`, type: "explore", univers: "CUI",
    composants: [{ sku: article.id, quantite: 1 }], media: { url, sousTitres, alt: "Utiliser le mixeur", source: "Autorisation de recette" } });
  let echouer!: () => void;
  const attente = new Promise<void>((resolve) => { echouer = resolve; });
  let tentatives = 0;
  try {
    await transition("approuver");
    await transition("publier");
    await page.route(`**${url}`, async (route) => { tentatives++; await attente; await route.abort(); });
    await page.route(`**${sousTitres}`, (r) => r.fulfill({ contentType: "text/vtt; charset=utf-8", body: "WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nSous-titres de recette\n" }));
    await page.goto("/marketplaces/glomari.html?v3=1");
    const dialogue = page.getByRole("dialog");
    await page.getByRole("button", { name: "Explore", exact: true }).click();
    await dialogue.getByRole("button", { name: titre }).click();
    const charger = dialogue.getByRole("button", { name: "Charger la vidéo" });
    await expect(charger).toBeVisible();
    expect(tentatives).toBe(0);
    await charger.press("Enter");
    const video = dialogue.locator("video[controls]");
    await expect(video.locator('track[kind="captions"]')).toHaveAttribute("src", sousTitres);
    await expect(video).toBeFocused();
    await expect.poll(() => tentatives).toBeGreaterThan(0);
    echouer();
    await expect(dialogue.getByText(/La vidéo est indisponible/)).toBeVisible();
    await expect(dialogue.getByRole("button", { name: "Mixeur compact" })).toBeVisible();

    await page.unroute(`**${url}`);
    await page.unroute(`**${sousTitres}`);
    const attendrePiste = new Promise<void>((resolve) => { echouer = resolve; });
    await page.route(`**${url}`, async (route) => { await attendrePiste; await route.abort(); });
    await page.route(`**${sousTitres}`, (route) => route.abort());
    await dialogue.getByRole("button", { name: "Revenir à Explore" }).click();
    await dialogue.getByRole("button", { name: titre }).click();
    await charger.press("Enter");
    await expect(dialogue.getByText(/Les sous-titres sont indisponibles/)).toBeVisible();
    await expect(dialogue.getByRole("button", { name: "Mixeur compact" })).toBeVisible();
  } finally { echouer(); await transition("archiver"); }
});

test("garde les offres et l’accès privé aux points en changeant de mode", async ({ page, request }) => {
  const { organisationId } = await (await request.get("/marketplaces/contexte")).json();
  const partenaire = await jetonRecette(request, "formateur");
  const compte = `/marketplace/${organisationId}/compte/fidelite`;
  expect((await request.get(compte, { headers: { authorization: `Client ${partenaire}` } })).status()).toBe(401);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/marketplaces/glomari.html?v3=1");
  const mode = page.getByLabel("Mode d’expérience");
  const details = page.getByRole("button", { name: "Détails · Mixeur compact" });
  const carte = page.locator(".card").filter({ has: details });
  for (const valeur of ["essential", "enhanced", "immersive"]) {
    await mode.selectOption(valeur);
    await expect(details).toBeVisible();
    await expect(page.locator("body")).toHaveAttribute("data-experience", valeur);
  }
  await details.focus();
  await expect(carte).not.toHaveCSS("transform", "none");
  await page.getByRole("button", { name: "Réduire les animations" }).press("Enter");
  await details.focus();
  await expect(carte).toHaveCSS("transform", "none");
  await page.getByRole("button", { name: "Mon espace", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Voir mes points" }).click();
  await expect(page.getByRole("dialog").getByLabel("Téléphone")).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Recevoir un code" })).toBeVisible();
});
