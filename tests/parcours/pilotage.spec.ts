import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { jetonRecette } from "./catalogueoutils.js";

test("publie un contenu après aperçu et lit les mesures avec le rôle autorisé", async ({ page, request }) => {
  const direction = await jetonRecette(request);
  const magasinier = await jetonRecette(request, "magasinier");
  const admin = "/catalogue-intelligence/contenus";
  const mesures = "/catalogue-intelligence/mesures";
  const headers = { authorization: `Bearer ${direction}` };
  const headersMagasinier = { authorization: `Bearer ${magasinier}` };
  const { organisationId } = await (await request.get("/marketplaces/contexte")).json();
  const publicBase = `/marketplace/${organisationId}/catalogue/v3`;
  const suffixe = randomUUID();
  const document = { type: "world", slug: `monde-recette-${suffixe}`, titre: `Scène de recette ${suffixe}`, description: "Aperçu interne de la scène" };
  expect((await request.post(admin, { headers: headersMagasinier, data: document })).status()).toBe(403);
  expect((await request.get(mesures, { headers: headersMagasinier })).status()).toBe(403);

  await page.goto("/marketplaces/glomari.html?v3=1");
  const mesure = page.waitForResponse((r) => r.url().endsWith(`${publicBase}/mesures`) && r.request().method() === "POST");
  await page.getByRole("button", { name: /mesures d’usage/ }).click();
  expect((await mesure).status()).toBe(204);
  const recherche = page.waitForResponse((r) => r.url().endsWith(`${publicBase}/mesures`) && r.request().postDataJSON()?.action === "recherche");
  await page.getByLabel("Rechercher un produit").fill("mixeur");
  expect((await recherche).status()).toBe(204);
  await page.getByRole("button", { name: "Détails · Mixeur compact" }).click();
  const favori = page.waitForResponse((r) => r.url().endsWith(`${publicBase}/mesures`) && r.request().postDataJSON()?.action === "favori");
  await page.getByRole("dialog").getByRole("button", { name: "Favori", exact: true }).click();
  expect((await favori).status()).toBe(204);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Panier/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();

  await page.addInitScript((j) => sessionStorage.setItem("jeton", j), direction);
  await page.goto("/?organisation=demo");
  await page.getByRole("button", { name: "Ouvrir le menu", exact: true }).click();
  await page.getByRole("button", { name: "Marketing et prospection", exact: true }).click();
  await page.getByRole("button", { name: "Contenus GLOMARI", exact: true }).click();
  await page.getByLabel("Contenu du brouillon (JSON)").fill(JSON.stringify(document));
  await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  const carte = page.locator(".apprenant").filter({ has: page.getByRole("heading", { name: document.titre }) });
  const adresse = `${publicBase}/collections/${document.slug}`;
  try {
    await carte.getByText("Aperçu du brouillon").click();
    await expect(carte.getByText(document.description)).toBeVisible();
    expect((await request.get(adresse)).status()).toBe(404);
    await carte.getByLabel("Transition").selectOption("approuver");
    await carte.getByRole("button", { name: "Confirmer" }).click();
    await expect(carte.getByLabel("Transition").getByRole("option", { name: "Publier" })).toBeAttached();
    await carte.getByLabel("Transition").selectOption("publier");
    await carte.getByRole("button", { name: "Confirmer" }).click();
    await expect(carte.getByText(/world · publie/)).toBeVisible();
    expect((await request.get(adresse)).status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Attention" })).toBeVisible();
    await expect(page.getByText(/Ouvertures de vitrine · [1-9]/)).toBeVisible();
    await expect(page.getByText(/Recherches · [1-9]/)).toBeVisible();
    await expect(page.getByText(/Fiches consultées · [1-9]/)).toBeVisible();
    await expect(page.getByText(/Favoris · [1-9]/)).toBeVisible();
    await page.getByLabel("Mode des signaux de navigation").selectOption("essential");
    await expect(page.getByText(/Ouvertures de vitrine · [1-9].*Essential/)).toBeVisible();
  } finally {
    const liste = await (await request.get(admin, { headers })).json();
    const contenu = liste.contenus.find((c: { donnees: { slug: string } }) => c.donnees.slug === document.slug);
    if (contenu) {
      const archive = await request.post(`${admin}/${contenu.id}/transitions`, { headers,
        data: { action: "archiver", revision: contenu.revision } });
      expect(archive.status()).toBe(200);
    }
  }
  expect((await request.get(adresse)).status()).toBe(404);
});

test("retrouve les diagnostics d’un lot et filtre la qualité par univers", async ({ page, request }) => {
  const direction = await jetonRecette(request);
  const cle = `qualite-${randomUUID()}`;
  const dossier = await request.post("/catalogue-intelligence/imports", {
    headers: { authorization: `Bearer ${direction}` }, data: {
      versionSchema: 1, origine: "Test de lecture par univers", fiches: [{
        cle, slug: cle, nom: "Brouillon de recette", famille: "CUI-USTENSILES", variantes: [{ code: cle }],
      }],
    },
  });
  expect(dossier.status()).toBe(201);
  const lot = await dossier.json();
  await page.addInitScript((j) => sessionStorage.setItem("jeton", j), direction);
  await page.goto("/?organisation=demo");
  await page.getByRole("button", { name: "Ouvrir le menu", exact: true }).click();
  await page.getByRole("button", { name: "Stocks et livraisons", exact: true }).click();
  await page.getByRole("navigation", { name: "Modules" }).getByRole("button", { name: "Stocks", exact: true }).click();
  await page.getByRole("tab", { name: "Qualification catalogue" }).click();
  const qualite = page.getByLabel("Univers des indicateurs");
  const mesure = page.waitForResponse((r) => r.url().endsWith("/indicateurs?univers=CUI"));
  await qualite.selectOption("CUI");
  expect((await mesure).status()).toBe(200);
  await expect(page.getByText(/1[0-5] famille\(s\) à enrichir/)).toBeVisible();
  await page.getByLabel("Référence du lot").fill(lot.id);
  await page.getByRole("button", { name: "Consulter un lot" }).click();
  await expect(page.getByRole("heading", { name: "Aperçu du lot" })).toBeVisible();
  await expect(page.locator("code").filter({ hasText: lot.id })).toBeVisible();
});
