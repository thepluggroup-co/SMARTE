import { expect, test } from "@playwright/test";
import { referencesVitrine } from "./catalogueoutils.js";

test("recherche en V3 et garde le panier accessible hors de la page de résultats", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const article = catalogue.find((p) => p.code === "MIX-DEMO");
  expect(article).toBeDefined();
  await page.goto(`/marketplaces/glomari.html?v3=1&produit=${article!.id}`);
  await page.getByRole("button", { name: "Ajouter au panier", exact: true }).click();
  const recherche = page.getByLabel("Rechercher un produit");
  await recherche.fill("introuvableabcdef");
  await expect(page.getByText("Aucun résultat", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Panier/ }).click();
  await expect(page.getByRole("dialog").getByText("Mixeur compact", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await recherche.fill("mixeur");
  await expect(page.getByRole("button", { name: "Détails · Mixeur compact" })).toBeVisible();
  await expect(page).toHaveURL(/q=mixeur/);
  await expect(page.getByRole("combobox", { name: "Univers ou famille" })).toBeVisible();
  await expect(recherche).toHaveAttribute("list", "suggestions-catalogue");
  await expect(page.locator('#suggestions-catalogue option[value="Mixeur compact"]')).toBeAttached();
  await page.reload();
  await expect(recherche).toHaveValue("mixeur");
});

test("pagine le catalogue depuis le navigateur, applique la famille et ouvre un UUID hors résultats", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const robot = catalogue.find((p) => p.code === "ROB-DEMO")!;
  await page.route(/\/catalogue\/v3\/produits(?:\?|$)/, (route) => {
    const adresse = new URL(route.request().url());
    adresse.searchParams.set("limite", "1");
    return route.continue({ url: adresse.href });
  });
  await page.goto("/marketplaces/glomari.html?v3=1");
  const cartes = page.locator("#catalogue .card");
  await expect(cartes).toHaveCount(1);
  await page.getByRole("button", { name: "Afficher la suite" }).click();
  await expect(cartes).toHaveCount(2);
  const famille = page.getByLabel("Univers ou famille");
  const brancheMaison = famille.locator('optgroup[label="Maison"] option');
  const maison = await brancheMaison.filter({ hasText: /^Maison$/ }).getAttribute("value");
  await famille.selectOption(maison!);
  await expect(page).toHaveURL(new RegExp(`categorie=${maison}`));
  const cuisine = await brancheMaison.filter({ hasText: /^Cuisine$/ }).getAttribute("value");
  await famille.selectOption(cuisine!);
  await expect(page.getByRole("button", { name: "Détails · Mixeur compact" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Détails · Robot pâtissier" })).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`categorie=${cuisine}`));
  await page.goto(`/marketplaces/glomari.html?v3=1&categorie=${cuisine}&produit=${robot.id}`);
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Robot pâtissier" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(famille).toHaveValue(cuisine!);
});

test("compare deux variantes de la même famille et indique l’attribut manquant", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const dialog = page.getByRole("dialog");
  for (const code of ["MIX-DEMO", "MIX-VIOLET-DEMO"]) {
    const article = catalogue.find((p) => p.code === code)!;
    await page.goto(`/marketplaces/glomari.html?v3=1&produit=${article.id}`);
    await dialog.getByRole("button", { name: "Ajouter au comparateur" }).click();
    await expect(dialog.getByRole("table")).toBeVisible();
  }
  const couleur = dialog.getByRole("row", { name: /Couleur.*Non renseigné.*violet/ });
  await expect(couleur).toBeVisible();
  await expect(dialog.getByRole("row", { name: /Prix TTC par unité/ })).toContainText(/FCFA\s+\//);
  await expect(dialog.getByRole("columnheader")).toHaveCount(3);
  const robot = catalogue.find((p) => p.code === "ROB-DEMO")!;
  await page.goto(`/marketplaces/glomari.html?v3=1&produit=${robot.id}`);
  await dialog.getByRole("button", { name: "Ajouter au comparateur" }).click();
  await expect(dialog.getByRole("table")).toHaveCount(2);
});

test("actualise les recommandations quand la variante change et ouvre le bon SKU", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const mixeur = catalogue.find((p) => p.code === "MIX-DEMO")!;
  const violet = catalogue.find((p) => p.code === "MIX-VIOLET-DEMO")!;
  const robot = catalogue.find((p) => p.code === "ROB-DEMO")!;
  await page.route(/\/catalogue\/v3\/produits\//, async (route) => {
    const reponse = await route.fetch();
    if (!reponse.ok()) return route.fulfill({ response: reponse });
    const fiche = await reponse.json();
    if (!fiche.variantes.some((s: { id: string }) => s.id === mixeur.id)) return route.fulfill({ response: reponse });
    return route.fulfill({ response: reponse, json: { ...fiche, recommandations: [{ slug: robot.id, nom: robot.nom,
      type: "alternative", motif: "Alternative documentée en recette.", skuSource: violet.id, skuCible: robot.id,
    }] } });
  });
  await page.goto(`/marketplaces/glomari.html?v3=1&produit=${mixeur.id}`);
  const dialogue = page.getByRole("dialog");
  const variante = dialogue.getByLabel("Variante", { exact: true });
  await expect(variante).toHaveValue(mixeur.id);
  const choix = dialogue.getByRole("button", { name: robot.nom, exact: true });
  await expect(choix).toHaveCount(0);
  await variante.selectOption(violet.id);
  await expect(dialogue.getByText("Alternative · Alternative documentée en recette.")).toBeVisible();
  await choix.click();
  await expect(dialogue.getByRole("heading", { name: robot.nom })).toBeVisible();
});

test("retrouve le favori, les produits récents et la variante comparée après rechargement", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const article = catalogue.find((p) => p.code === "MIX-DEMO")!;
  await page.goto(`/marketplaces/glomari.html?v3=1&produit=${article.id}`);
  const dialogue = page.getByRole("dialog");
  const favori = dialogue.getByRole("button", { name: "Favori", exact: true });
  await favori.click();
  await expect(favori).toHaveAttribute("aria-pressed", "true");
  await dialogue.getByRole("button", { name: "Ajouter au comparateur" }).click();
  await expect(dialogue.getByRole("columnheader", { name: /Mixeur compact/ })).toBeVisible();
  await page.goto("/marketplaces/glomari.html?v3=1");
  await page.getByRole("button", { name: "Mes produits" }).click();
  await expect(dialogue.getByRole("button", { name: "Mixeur compact", exact: true })).toHaveCount(2);
  await dialogue.getByRole("button", { name: "Mixeur compact", exact: true }).first().click();
  await expect(favori).toHaveAttribute("aria-pressed", "true");
});
