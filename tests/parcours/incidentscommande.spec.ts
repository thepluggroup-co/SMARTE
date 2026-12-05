import { createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { jetonRecette } from "./catalogueoutils.js";

type CommandeRecette = { id: string; nom_client: string; reference: string; statut: string; total_ttc: number };
const confirmation = "Confirmer la commande";
const cheminCommande = /\/vitrine\/commandes$/;

async function articleRecette(request: APIRequestContext) {
  const contexte = await request.get("/marketplaces/contexte?organisation=demo");
  await expect(contexte).toBeOK();
  const { organisationId } = await contexte.json() as { organisationId: string };
  const headers = { authorization: `Bearer ${await jetonRecette(request)}` };
  const entites = await request.get("/entites", { headers });
  await expect(entites).toBeOK();
  const lieux = await entites.json() as { id: string; code: string; nom: string }[];
  const glomari = lieux.find(({ code }) => code === "GLOMARI")!;
  const douala = lieux.find(({ nom }) => nom === "GLOMARI Mall Douala")!;
  const yaounde = lieux.find(({ nom }) => nom === "Agence de Yaoundé")!;
  const code = `REC-${randomUUID()}`.toUpperCase();
  const nom = `Article ${code}`;
  const creation = await request.post("/produits", { headers, data: {
    entiteId: glomari.id, code, nom, prixVente: 5000, suiviStock: true,
  } });
  await expect(creation).toBeOK();
  const { id } = await creation.json() as { id: string };
  async function stock(entiteId: string, type: "entree" | "sortie") {
    const mouvement = await request.post("/stocks/mouvements", { headers, data: {
      entiteId, produitId: id, type, quantite: 1, coutUnitaire: 3000, motif: "Recette checkout",
    } });
    await expect(mouvement).toBeOK();
  }
  await stock(douala.id, "entree");
  async function commandes(): Promise<CommandeRecette[]> {
    const r = await request.get("/commandes-web", { headers });
    await expect(r).toBeOK();
    return (await r.json() as CommandeRecette[]).filter((c) => c.nom_client === nom);
  }
  return { id, nom, douala, yaounde, stock, commandes, organisationId, headers };
}

async function ouvrirDevis(page: Page, article: Awaited<ReturnType<typeof articleRecette>>, paiement = "a_la_livraison") {
  await page.goto(`/marketplaces/glomari.html?o=${article.organisationId}&v3=1&produit=${article.id}`);
  await page.getByRole("button", { name: "Ajouter au panier", exact: true }).click();
  await page.getByRole("button", { name: /^Panier/ }).click();
  await page.getByRole("button", { name: "Commander", exact: true }).click();
  await page.getByLabel("Nom complet").fill(article.nom);
  await page.getByLabel("Téléphone").fill("699000097");
  await page.getByRole("button", { name: "Continuer vers la remise" }).click();
  await page.getByRole("dialog").getByLabel("Magasin", { exact: true }).selectOption(article.douala.id);
  await page.getByLabel("Moyen de paiement").selectOption(paiement);
  await page.getByRole("button", { name: "Vérifier le total" }).click();
  await expect(page.getByRole("button", { name: confirmation })).toBeEnabled();
  await expect(page.locator(".quote .basket-total")).toContainText(/5\s000/);
}

async function confirmer(page: Page) {
  const reponse = page.waitForResponse((r) => cheminCommande.test(r.url()) && r.request().method() === "POST");
  await page.getByRole("button", { name: confirmation }).click();
  return reponse;
}

async function envoyerAvis(request: APIRequestContext, article: Awaited<ReturnType<typeof articleRecette>>, commande: CommandeRecette, statut: "echoue" | "reussi") {
  const detail = await request.get(`/commandes-web/${commande.id}`, { headers: article.headers });
  await expect(detail).toBeOK();
  const { paiements } = await detail.json() as { paiements: { reference_prestataire: string; statut: string }[] };
  const tentative = paiements.find((p) => p.statut === "lance");
  expect(tentative?.reference_prestataire).toMatch(/^FACTICE-/);
  const dossier = process.env.SMARTE_RECETTE_DOSSIER ?? ".apercu/glomari010vitrines";
  const { postgres: secret } = JSON.parse(await readFile(resolve(dossier, "configuration.json"), "utf8")) as { postgres: string };
  const corps = JSON.stringify({ reference_prestataire: tentative!.reference_prestataire, statut, montant: commande.total_ttc });
  const signature = createHmac("sha256", secret).update(corps).digest("hex");
  const avis = await request.post(`/paiements/avis/factice/${article.organisationId}`, {
    headers: { "content-type": "application/json", "x-signature": signature }, data: corps,
  });
  await expect(avis).toBeOK();
  return tentative!.reference_prestataire;
}

test("refuse une rupture après le devis puis permet d’acheter dans l’autre magasin", async ({ page, request }) => {
  const article = await articleRecette(request);
  await article.stock(article.yaounde.id, "entree");
  await ouvrirDevis(page, article);
  await article.stock(article.douala.id, "sortie");

  const refus = await confirmer(page);
  expect(refus.status()).toBe(409);
  expect(await refus.json()).toMatchObject({ erreur: "stock_insuffisant", details: { disponible: 0 } });
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("0 disponible(s) dans ce magasin");
  expect(await article.commandes()).toHaveLength(0);

  await page.getByRole("button", { name: "Modifier l’étape précédente" }).click();
  await page.getByRole("dialog").getByLabel("Magasin", { exact: true }).selectOption(article.yaounde.id);
  await page.getByRole("button", { name: "Vérifier le total" }).click();
  await expect(page.getByRole("button", { name: confirmation })).toBeEnabled();
  expect((await confirmer(page)).status()).toBe(201);
  await expect(page.getByRole("dialog").getByText("Retrait en magasin · Agence de Yaoundé", { exact: true })).toBeVisible();
  expect(await article.commandes()).toHaveLength(1);
});

test("présente le nouveau prix et attend une nouvelle confirmation", async ({ page, request }) => {
  const article = await articleRecette(request);
  await ouvrirDevis(page, article);
  const modification = await request.patch(`/produits/${article.id}`, { headers: article.headers, data: { prixVente: 6400 } });
  await expect(modification).toBeOK();

  const refus = await confirmer(page);
  expect(refus.status()).toBe(409);
  expect(await refus.json()).toMatchObject({ erreur: "prix_modifie", details: { total_ttc: 6400 } });
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Le total a changé.");
  await expect(page.locator(".quote .basket-total")).toContainText(/6\s400/);
  expect(await article.commandes()).toHaveLength(0);

  expect((await confirmer(page)).status()).toBe(201);
  await expect(page.getByRole("heading", { name: /^Commande WEB-/ })).toBeVisible();
  expect(await article.commandes()).toMatchObject([{ total_ttc: 6400, statut: "reservee" }]);
});

test("retrouve un reçu unique après la perte de la réponse à la confirmation", async ({ page, request }) => {
  const article = await articleRecette(request);
  await ouvrirDevis(page, article);
  await page.route(cheminCommande, async (route) => {
    const enregistree = await route.fetch({ maxRetries: 0 });
    expect(enregistree.status()).toBe(201);
    await route.abort("connectionreset");
  });
  await page.getByRole("button", { name: confirmation }).click();
  const dialogue = page.getByRole("dialog");
  await expect(dialogue.getByRole("alert")).toContainText("SMARTE n’a pas confirmé la demande.");
  const commandes = await article.commandes();
  expect(commandes).toHaveLength(1);

  await page.unroute(cheminCommande);
  await page.goto(`/marketplaces/glomari.html?o=${article.organisationId}&v3=1`);
  await page.getByRole("button", { name: "Mon espace", exact: true }).click();
  await page.getByRole("button", { name: "Reprendre ma commande" }).click();
  await expect(dialogue.getByRole("heading", { name: `Commande ${commandes[0]!.reference}` })).toBeVisible();
  await expect(dialogue.getByRole("heading", { name: "Chronologie" })).toBeVisible();
  await expect(dialogue.getByRole("link", { name: "Lien de suivi de cette commande" })).toHaveAttribute("href", /#suivi=WEB-/);
  expect(await article.commandes()).toEqual(commandes);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Panier/ }).click();
  await expect(dialogue.getByText("Votre panier est vide.")).toBeVisible();
});

test("affiche le refus signé puis confirme une seconde tentative de paiement", async ({ page, request }) => {
  const article = await articleRecette(request);
  await ouvrirDevis(page, article, "orange_money");
  expect((await confirmer(page)).status()).toBe(201);
  const [commande] = await article.commandes();
  expect(commande).toMatchObject({ statut: "reservee", total_ttc: 5000 });
  const payer = page.getByRole("button", { name: "Payer avec Orange Money" });
  const suivi = page.getByRole("dialog");
  const actualiser = suivi.getByRole("button", { name: "Actualiser le suivi" });
  await payer.click();
  await expect(suivi.getByText("Validez le paiement sur votre téléphone.")).toBeVisible();
  const refus = await envoyerAvis(request, article, commande!, "echoue");
  await actualiser.click();
  await expect(suivi.getByText("Le dernier paiement a échoué. Vous pouvez réessayer.")).toBeVisible();
  await expect(suivi.getByText("Paiement échoué", { exact: true })).toBeVisible();
  await expect(suivi.locator(".dispatch-tracking")).toBeEmpty();
  expect(await article.commandes()).toMatchObject([{ id: commande!.id, statut: "reservee" }]);

  await page.reload();
  await expect(payer).toBeEnabled();
  await payer.click();
  await expect(suivi.getByText("Validez le paiement sur votre téléphone.")).toBeVisible();
  expect(await envoyerAvis(request, article, commande!, "reussi")).not.toBe(refus);
  await actualiser.click();
  await expect(suivi.getByText("Paiement confirmé", { exact: true })).toBeVisible();
  await expect(suivi.getByText("Paiement échoué", { exact: true })).toBeVisible();
  expect(await article.commandes()).toMatchObject([{ id: commande!.id, statut: "facturee" }]);
});
