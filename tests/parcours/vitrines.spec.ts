import { expect, test } from "@playwright/test";
import { adresseRelais, referencesVitrine } from "./catalogueoutils.js";

test("ouvre une fiche depuis le relais et reprend la commande factice", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const produit = catalogue.find((p) => p.code === "MIX-DEMO");
  expect(produit).toBeDefined();
  await page.goto(`${adresseRelais()}/fr/produits/${produit!.id}`);
  await expect(page.getByRole("dialog").getByRole("heading", { name: produit!.nom })).toBeVisible();
  await page.getByRole("button", { name: "Ajouter au panier", exact: true }).click();
  await page.getByRole("button", { name: /^Panier/ }).click();
  await page.getByRole("button", { name: "Commander", exact: true }).click();
  await page.getByLabel("Nom complet").fill("Recette GLOMARI");
  await page.getByLabel("Téléphone").fill("699000099");
  await page.getByLabel("Moyen de paiement").selectOption("orange_money");
  await page.getByRole("button", { name: "Vérifier le total" }).click();
  await page.getByRole("button", { name: "Confirmer la commande" }).click();
  await page.getByRole("button", { name: "Payer avec Orange Money" }).click();
  await expect(page.getByText("Validez le paiement sur votre téléphone.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("En attente de la confirmation du paiement.")).toBeVisible();
  await expect(page.locator(".dispatch-tracking")).toBeEmpty();
});

test("affiche un cours publié dans la vitrine GTA", async ({ page }) => {
  await page.goto("/marketplaces/gta.html");
  await expect(page.getByRole("heading", { name: "Premiers pas en e-commerce" })).toBeVisible();
  await expect(page.locator(".bandeau-essai")).toHaveCount(0);
});

test("rappelle les données fictives sur les vitrines du serveur d'essai", async ({ page }) => {
  await page.route("**/environnement", (route) => route.fulfill({ json: { essai: true } }));
  for (const vitrine of ["glomari", "gta"]) {
    await page.goto(`/marketplaces/${vitrine}.html`);
    await expect(page.locator(".bandeau-essai")).toHaveText("Essai, données fictives");
  }
});
