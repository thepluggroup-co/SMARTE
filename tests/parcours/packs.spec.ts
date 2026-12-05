import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { referencesVitrine } from "./catalogueoutils.js";

test("calcule le budget et le dépassement dans le scénario fictif", async ({ page }) => {
  await page.goto("/marketplaces/glomari.html?apercu=1");
  await page.getByRole("button", { name: "Essayer le budget d’équipement" }).click();
  const dialogue = page.getByRole("dialog");
  await expect(dialogue.getByText(/261\s000.*39\s000.*87\s%/)).toBeVisible();
  await dialogue.getByRole("slider", { name: "Budget en FCFA" }).fill("200000");
  await expect(dialogue.getByText(/Dépassement.*61\s000/)).toBeVisible();
  await expect(dialogue.getByRole("button", { name: "Ajouter les articles choisis au panier" })).toHaveCount(0);
});

test("reprend un pack publié, ajoute le SKU et rejoint GTA dans les deux sens", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const article = catalogue.find((p) => p.code === "MIX-DEMO")!;
  const { organisationId } = await (await request.get("/marketplaces/contexte")).json();
  const formations = await request.get(`/boutique/${organisationId}?branche=GTA`);
  expect(formations.ok()).toBe(true);
  const cours = (await formations.json())[0];
  const connexion = await request.post("/connexion", { data: {
    organisation: "demo", email: "direction@demo.test", motDePasse: "Smarte-Demo-3100",
  } });
  expect(connexion.ok()).toBe(true);
  const { jeton } = await connexion.json();
  const headers = { authorization: `Bearer ${jeton}` };
  const slug = `pack-recette-${randomUUID()}`;
  const titre = "Pack GLOMARI de recette";
  const donnees = { slug, titre, cours: cours.id, type: "pack", budget: 50000,
    composants: [{ sku: article.id, quantite: 1, essentiel: true }] };
  const creation = await request.post("/catalogue-intelligence/contenus", { headers, data: donnees });
  expect(creation.status()).toBe(201);
  const { id, revision: version } = await creation.json();
  let revision: number = version;
  async function transition(action: string) {
    const r = await request.post(`/catalogue-intelligence/contenus/${id}/transitions`, { headers, data: { action, revision } });
    expect(r.status()).toBe(200);
    revision = (await r.json()).revision;
  }
  try {
    await transition("approuver");
    await transition("publier");
    await page.goto(`/marketplaces/glomari.html?v3=1&pack=${slug}`);
    const dialogue = page.getByRole("dialog");
    const budget = dialogue.getByRole("spinbutton", { name: "Budget en FCFA" });
    await budget.fill("1000");
    await expect(dialogue.getByRole("status")).toContainText("Dépassement");
    await dialogue.getByRole("button", { name: "Sauvegarder la sélection" }).click();
    await page.reload();
    await expect(budget).toHaveValue("1000");
    await dialogue.getByRole("link", { name: /^Découvrir/ }).click();
    await expect(page).toHaveURL(/gta\.html/);
    await dialogue.getByRole("button", { name: "Voir les équipements associés" }).click();
    await dialogue.getByRole("link", { name: titre }).click();
    await dialogue.getByRole("button", { name: "Ajouter les articles choisis au panier" }).click();
    await expect(dialogue.getByText("Mixeur compact", { exact: true })).toBeVisible();
  } finally {
    await transition("archiver");
  }
});
