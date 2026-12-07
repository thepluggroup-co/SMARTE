import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { referencesVitrine } from "./catalogueoutils.js";

async function ouvrirCheckout(page: Page, request: APIRequestContext) {
  const { catalogue } = await referencesVitrine(request);
  const produit = catalogue.find((p) => p.code === "MIX-DEMO");
  expect(produit).toBeDefined();
  await page.goto(`/marketplaces/glomari.html?v3=1&produit=${produit!.id}`);
  await page.getByRole("button", { name: "Ajouter au panier", exact: true }).click();
  await page.getByRole("button", { name: /^Panier/ }).click();
  await page.getByRole("button", { name: "Commander", exact: true }).click();
  await page.getByLabel("Nom complet").fill("Recette V3");
  await page.getByLabel("Téléphone").fill("699000098");
  await page.getByRole("button", { name: "Continuer vers la remise" }).click();
  await expect(page.locator('[aria-current="step"]')).toHaveText("Remise et paiement");
}

test("confirme un devis dans le parcours par étapes et en mouvement réduit", async ({ page, request }) => {
  await ouvrirCheckout(page, request);
  await expect(page.locator('[aria-current="step"]')).toHaveCSS("animation-name", "none");
  await page.getByRole("button", { name: "Vérifier le total" }).click();
  await expect(page.locator('[aria-current="step"]')).toHaveText("Récapitulatif");
  await page.getByRole("button", { name: "Confirmer la commande" }).click();
  await expect(page.getByRole("heading", { name: /^Commande WEB-/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Chronologie" })).toBeVisible();
});

test("explique les erreurs serveur et retrouve la confirmation interrompue après rechargement", async ({ page, request }) => {
  await ouvrirCheckout(page, request);
  const commandes = "**/vitrine/commandes";
  let essai = 0;
  let reference = "";
  await page.route(commandes, async (route) => {
    const charge = route.request().postDataJSON();
    essai++;
    if (essai === 1) charge.lignes[0].quantite = 10000;
    if (essai === 3) charge.glomari.totalAttenduTtc++;
    const reponse = await route.fetch({ postData: charge });
    if (essai === 4) {
      expect(reponse.status()).toBe(201);
      reference = (await reponse.json()).reference;
      await route.abort("connectionreset");
    } else {
      await route.fulfill({ response: reponse });
    }
  });
  const dialogue = page.getByRole("dialog");
  const verifier = dialogue.getByRole("button", { name: "Vérifier le total" });
  const confirmer = dialogue.getByRole("button", { name: "Confirmer la commande" });
  await verifier.click();
  await expect(dialogue.getByRole("alert")).toContainText("disponible(s) dans ce magasin");
  await verifier.click();
  await confirmer.click();
  await expect(dialogue.getByRole("alert")).toContainText("Le total a changé");
  await confirmer.click();
  await expect(dialogue.getByRole("alert")).toContainText("SMARTE n’a pas confirmé la demande");
  const tentative = await page.evaluate(() => {
    const cle = Object.keys(sessionStorage).find((nom) => nom.endsWith("-tentative-v2"))!;
    return JSON.parse(sessionStorage.getItem(cle)!);
  });
  expect(Object.keys(tentative).sort()).toEqual(["reference", "reprise"]);
  await page.unroute(commandes);
  await page.reload();
  await expect(dialogue.getByRole("button", { name: "Ajouter au panier", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Mon espace", exact: true }).click();
  await dialogue.getByRole("button", { name: "Reprendre ma commande" }).click();
  await expect(dialogue.getByRole("heading", { name: `Commande ${reference}` })).toBeVisible();
  await expect(dialogue.getByText("Commande réservée", { exact: true })).toBeVisible();
  await page.reload();
  await expect(dialogue.getByRole("heading", { name: `Commande ${reference}` })).toBeVisible();
  await dialogue.press("Escape");
  await page.getByRole("button", { name: /^Panier/ }).click();
  await expect(dialogue.getByText("Votre panier est vide.")).toBeVisible();
  expect(essai).toBe(4);
});

test("parcourt les six étapes fictives du suivi au clavier", async ({ page }) => {
  await page.goto("/marketplaces/glomari.html?apercu=1");
  await page.getByRole("button", { name: "Essayer le suivi d’une commande" }).click();
  const dialogue = page.getByRole("dialog");
  await expect(dialogue.getByText("Commande fictive GLM-2026-00842")).toBeVisible();
  const etape = dialogue.getByRole("slider", { name: "Étape de démonstration" });
  for (const [index, titre] of ["Commande enregistrée", "Paiement confirmé", "Préparation", "Prêt à expédier", "En cours de livraison", "Livraison effectuée"].entries()) {
    await etape.press(index === 0 ? "Home" : "ArrowRight");
    await expect(dialogue.locator('[aria-current="step"]')).toHaveText(titre);
  }
  await expect(dialogue.getByRole("button", { name: "Étape suivante" })).toBeDisabled();
});
