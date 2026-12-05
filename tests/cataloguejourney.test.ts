import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, expect as expectNavigateur } from "@playwright/test";
import { afterAll, expect, it } from "vitest";
import { prestataireFactice } from "../src/paiementenligne.js";
import { boutique, commander, corpsCommande, jour } from "./canaloutils.js";
import { environnement } from "./outils.js";
import { avis, boutiquePayante, referencePaiement, SECRET } from "./paiementoutils.js";

const medias = await mkdtemp(join(tmpdir(), "smarte-journey-"));
const env = await environnement({ dossierMedias: medias, prestatairesPaiement: [prestataireFactice(SECRET)] });
afterAll(async () => {
  await env.fermer();
  await rm(medias, { recursive: true, force: true });
});

it("affiche les faits datés de la commande et du colis uniquement avec le bon jeton", async () => {
  const b = await boutique(env);
  const produitId = await b.article("JOURNEY");
  const r = await commander(env, b.org, corpsCommande(b, [{ produitId, quantite: 1 }]));
  expect(r.statut).toBe(201);
  const url = `/marketplace/${b.org}/commandes/${r.corps.reference}?journey=1`;
  expect((await env.api("GET", url)).statut).toBe(404);
  const suivre = () => env.api("GET", `${url}&jeton=${r.corps.jeton}`);
  const avant = await suivre();
  expect(avant.corps.etapes.map((e: { statut: string }) => e.statut)).toEqual(["commande_creee"]);
  expect(avant.corps.etapes[0].date).toBeTruthy();
  const commande = await b.sql("select id from commandes_web where reference = $1", [r.corps.reference]);
  expect((await b.api("POST", `/commandes-web/${commande.rows[0].id}/confirmer`, {})).statut).toBe(200);
  const apres = await suivre();
  expect(apres.corps.etapes.map((e: { statut: string }) => e.statut)).toContain("prepare");
  // Le numéro entier du client fictif (canaloutils.ts) : « 699 » seul se trouve parfois dans un identifiant tiré au hasard.
  expect(JSON.stringify(apres.corps.etapes)).not.toMatch(/Bonanjo|Jean Mbarga|699 ?00 ?00 ?01/);
});

it("retrouve le suivi d’une réservation après la perte du reçu, uniquement avec le secret de reprise", async () => {
  const b = await boutique(env);
  const autre = await boutique(env);
  const produitId = await b.article("REPRISE", 1000, 0, 1);
  const tentative = { reference: randomUUID(), reprise: randomBytes(32).toString("base64url") };
  const url = `/marketplace/${b.org}/vitrine/commandes`;
  const envoyer = (corps: object) => env.api("POST", url, undefined, corps);
  const reprendre = (charge: object, org = b.org) => env.api("POST", `/marketplace/${org}/vitrine/commandes/reprendre`, undefined, charge);
  const charge = { ...corpsCommande(b, [{ produitId, quantite: 1, totalAttenduTtc: 1000 }]),
    glomari: { version: 1, devise: "XAF", ...tentative, totalAttenduTtc: 2000 } };
  expect((await reprendre(tentative)).statut).toBe(404);
  const commande = await envoyer(charge);
  expect(commande.statut).toBe(201);
  expect(await b.dispo(produitId)).toBe(0);
  expect((await reprendre({ ...tentative, reprise: "x".repeat(43) })).statut).toBe(404);
  expect((await reprendre(tentative, autre.org)).statut).toBe(404);
  expect((await envoyer({ ...charge, glomari: { ...charge.glomari, reprise: "x".repeat(43) } })).statut).toBe(409);
  const { reference, jeton } = commande.corps;
  const resultat = { statut: 200, corps: { reference, jeton, lignes: [{ produit_id: produitId, quantite: 1 }] } };
  expect(await reprendre(tentative)).toEqual(resultat);
  expect(await reprendre(tentative)).toEqual(resultat);
  const { rows: [commandeDb] } = await b.sql("select count(*)::int as nombre, min(reprise_vitrine_hache) as hash from commandes_web");
  expect(commandeDb).toEqual({ nombre: 1, hash: expect.stringMatching(/^[a-f0-9]{64}$/) });
  expect(commandeDb.hash).not.toBe(tentative.reprise);
});

async function publierAvecNotice(b: Awaited<ReturnType<typeof boutique>>, produitId: string, code: string) {
  const fichier = "notice-recette.pdf";
  const cle = code.toLowerCase();
  const preuves = ["identite", "prix", "fournisseur", "remise", "notice"].map((type) => ({ type, reference: type, date: jour() }));
  const fiche = { cle, slug: cle, nom: "Article de recette", famille: "CUI-USTENSILES",
    variantes: [{ code, produitId, notice: { fichier, preuve: "notice" } }], preuves };
  const lot = (await b.api("POST", "/catalogue-intelligence/imports", { versionSchema: 1, origine: "recette", fiches: [fiche] })).corps;
  expect((await b.api("POST", `/catalogue-intelligence/imports/${lot.id}/appliquer`, { empreinte: lot.empreinte })).statut).toBe(200);
  const dossier = (await b.api("GET", "/catalogue-intelligence/fiches")).corps.fiches[0];
  let revision = dossier.revision;
  for (const action of ["soumettre", "verifier", "approuver", "publier"]) {
    const r = await b.api("POST", `/catalogue-intelligence/fiches/${dossier.id}/transitions`, { action, revisionAttendue: revision, motif: "Recette Journey" });
    expect(r.statut).toBe(200);
    revision = r.corps.revision;
  }
  const stockage = join(medias, "notices-catalogue", b.org);
  await mkdir(stockage, { recursive: true });
  await writeFile(join(stockage, fichier), "%PDF-1.4\n% Fixture de recette\n%%EOF\n");
  return dossier.id as string;
}

it("conserve la garantie à la commande et retire le PDF à l’expiration de son autorisation", async () => {
  const b = await boutique(env);
  const produitId = await b.article("NOTICE-JOURNEY");
  const autre = await b.article("HORS-COMMANDE");
  await b.sql("update produits set garantie_mois = 12 where id = $1", [produitId]);
  const fiche = await publierAvecNotice(b, produitId, "NOTICE-JOURNEY");
  const r = await commander(env, b.org, corpsCommande(b, [{ produitId, quantite: 1 }]));
  expect(r.statut).toBe(201);
  const url = `/marketplace/${b.org}/commandes/${r.corps.reference}`;
  const jeton = `?jeton=${r.corps.jeton}`;
  const pdf = `${url}/notices/${produitId}`;
  const notice = (adresse: string) => env.app.inject({ url: adresse, headers: { authorization: `Suivi ${r.corps.jeton}` } });
  expect((await env.api("GET", pdf)).statut).toBe(404);
  expect((await notice(`${url}/notices/${autre}`)).statusCode).toBe(404);
  expect((await env.api("GET", `${url}${jeton}`)).corps).not.toHaveProperty("articles");
  await b.sql("update produits set garantie_mois = 3 where id = $1", [produitId]);
  const suivre = () => env.api("GET", `${url}${jeton}&journey=1`);
  expect((await suivre()).corps.articles).toEqual([{ produitId, nom: "Article NOTICE-JOURNEY", garantieMois: 12, notice: true }]);
  const telechargement = await notice(pdf);
  expect(telechargement.statusCode).toBe(200);
  expect(telechargement.headers).toMatchObject({ "cache-control": "no-store", "content-type": "application/pdf" });
  await b.sql(`update catalogue_fiches set publication = jsonb_set(publication, '{preuves}', (
    select jsonb_agg(case when p->>'type' = 'notice' then p || '{"date":"2020-01-01","expireLe":"2020-01-02"}'::jsonb else p end)
    from jsonb_array_elements(publication->'preuves') p
  )) where id = $1`, [fiche]);
  expect((await suivre()).corps.articles[0]).toMatchObject({ garantieMois: 12, notice: false });
  expect((await notice(pdf)).statusCode).toBe(404);
});

it.runIf(process.env.SMARTE_JOURNEY_CHROME === "1")("suit dans Chrome un échec et un retour signé, puis ouvre la notice et Care", async () => {
  const b = await boutiquePayante(env);
  const produitId = await b.article("CHROME-JOURNEY", 4000, 0, 1);
  await b.sql("update produits set garantie_mois = 12 where id = $1", [produitId]);
  await publierAvecNotice(b, produitId, "CHROME-JOURNEY");
  const base = await env.app.listen({ host: "127.0.0.1", port: 0 });
  const navigateur = await chromium.launch({ channel: "chrome" });
  try {
    const page = await navigateur.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    const dialogue = page.getByRole("dialog");
    await page.goto(`${base}/marketplaces/glomari.html?v3=1&o=${b.org}&produit=${produitId}`);
    await dialogue.getByRole("button", { name: "Ajouter au panier", exact: true }).click();
    await page.getByRole("button", { name: /^Panier/ }).click();
    await dialogue.getByRole("button", { name: "Commander", exact: true }).click();
    await dialogue.getByLabel("Nom complet").fill("Recette Journey");
    await dialogue.getByLabel("Téléphone").fill("699000097");
    await dialogue.getByRole("button", { name: "Continuer vers la remise" }).click();
    await dialogue.getByLabel("Mode de remise").selectOption("domicile");
    await dialogue.getByLabel("Adresse ou agence de destination").fill("Adresse de recette");
    await dialogue.getByLabel("Moyen de paiement").selectOption("orange_money");
    await dialogue.getByRole("button", { name: "Vérifier le total" }).click();
    await dialogue.getByRole("button", { name: "Confirmer la commande" }).click();
    const payer = dialogue.getByRole("button", { name: "Payer avec Orange Money" });
    const chronologie = dialogue.getByRole("region", { name: "Chronologie de la commande" });
    const actualiser = dialogue.getByRole("button", { name: "Actualiser le suivi" });
    const lancer = async () => {
      await payer.click();
      await expectNavigateur(dialogue.getByText("Validez le paiement sur votre téléphone.")).toBeVisible();
    };
    await lancer();
    const reference = new URLSearchParams(new URL(page.url()).hash.slice(1)).get("suivi")!;
    const retour = async (statut: string, signature?: null) =>
      avis(env, b.org, { reference_prestataire: await referencePaiement(b, reference), statut, montant: 5000 }, signature);
    expect((await retour("reussi", null)).statut).toBe(401);
    await page.reload();
    await expectNavigateur(dialogue.getByText("En attente de la confirmation du paiement.")).toBeVisible();
    await expectNavigateur(chronologie.getByText("Paiement confirmé", { exact: true })).toHaveCount(0);
    expect((await retour("echoue")).corps.issue).toBe("echec");
    await actualiser.click();
    await expectNavigateur(chronologie.getByText("Paiement échoué", { exact: true })).toBeVisible();
    await lancer();
    expect((await retour("reussi")).corps.statut).toBe("facturee");
    await page.reload();
    await expectNavigateur(chronologie.getByText("Paiement confirmé", { exact: true })).toBeVisible();
    await expectNavigateur(chronologie.getByText("Colis en préparation", { exact: true })).toBeVisible();
    await expectNavigateur(dialogue.getByText("Garantie commerciale enregistrée · 12 mois")).toBeVisible();
    const reponseNotice = page.waitForResponse((r) => r.url().endsWith(`/notices/${produitId}`));
    await dialogue.getByRole("button", { name: /^Préparer la notice PDF/ }).click();
    expect((await reponseNotice).status()).toBe(200);
    const lienNotice = dialogue.getByRole("link", { name: /^Télécharger la notice PDF/ });
    await expectNavigateur(lienNotice).toBeFocused();
    const pdf = page.waitForEvent("download");
    await lienNotice.click();
    expect((await pdf).suggestedFilename()).toBe("notice.pdf");
    await dialogue.getByRole("button", { name: "Contacter GLOMARI Care" }).click();
    await dialogue.getByLabel("Votre message").fill("Où est ma commande ?");
    await dialogue.getByRole("button", { name: "Envoyer le message" }).click();
    await expectNavigateur(dialogue.getByRole("log")).toContainText("Où est ma commande ?");
    await dialogue.getByRole("button", { name: "Demander un conseiller" }).click();
    await dialogue.getByLabel("Nom pour le rappel").fill("Recette Journey");
    await dialogue.getByLabel("Téléphone pour le rappel").fill("699000097");
    await dialogue.getByRole("button", { name: "Transmettre ma demande" }).click();
    await expectNavigateur(dialogue.getByText(/^Demande transmise · TIC-/)).toBeVisible();
    const { rows: [conversation] } = await b.sql(`select w.reference, v.ticket_id
      from conversations_care v join commandes_web w on w.id = v.commande_web_id`);
    expect(conversation).toEqual({ reference, ticket_id: expect.any(String) });
    await dialogue.getByRole("button", { name: "Retour au suivi" }).click();
    await expectNavigateur(chronologie.getByText("Paiement confirmé", { exact: true })).toBeVisible();
  } finally {
    await navigateur.close();
  }
}, 60_000);
