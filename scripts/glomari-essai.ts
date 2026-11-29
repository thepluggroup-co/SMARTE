import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const url = process.env.GLOMARI_URL ?? "http://127.0.0.1:3102";
const horsLigne = process.argv.includes("--hors-ligne");
const terminer = process.argv.includes("--terminer");
const changerPrix = process.argv.includes("--prix-modifie");
const contexte = JSON.parse(await readFile(join(import.meta.dirname, "../.glomari-local/smarte/glomari.json"), "utf8")) as {
  url: string; organisationId: string;
};
const marche = contexte.url + "/marketplace/" + contexte.organisationId;
const cookies = new Map<string, string>();

async function boutique(path: string, payload?: object): Promise<Response> {
  const reponse = await fetch(new URL(path, url), {
    redirect: "manual", signal: AbortSignal.timeout(20_000),
    method: payload ? "POST" : "GET",
    headers: {
      cookie: [...cookies].map(([nom, valeur]) => nom + "=" + valeur).join("; "),
      accept: payload || path.startsWith("/api/") ? "application/json" : "text/html",
      ...(payload && { "content-type": "application/json", "x-xsrf-token": decodeURIComponent(cookies.get("XSRF-TOKEN") ?? ""), origin: url, referer: url + "/" }),
    },
    ...(payload && { body: JSON.stringify(payload) }),
  });
  for (const cookie of reponse.headers.getSetCookie()) {
    const [paire = ""] = cookie.split(";");
    const i = paire.indexOf("=");
    if (i >= 0) cookies.set(paire.slice(0, i), paire.slice(i + 1));
  }
  return reponse;
}

async function json(path: string, payload?: object) {
  const reponse = await boutique(path, payload);
  const corps = await reponse.text();
  assert.ok(reponse.ok, path + " HTTP " + reponse.status + " " + corps.slice(0, 300));
  return JSON.parse(corps);
}

async function jsonSmarte(reponse: Response) {
  const corps = await reponse.text();
  assert.ok(reponse.ok, "SMARTE HTTP " + reponse.status + " " + corps.slice(0, 250));
  return JSON.parse(corps);
}

async function connecterSmarte() {
  const connexion = await jsonSmarte(await fetch(contexte.url + "/connexion", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ organisation: "demo", email: "direction@demo.test", motDePasse: "Smarte-Demo-3100" }),
  }));
  return { authorization: "Bearer " + connexion.jeton, "content-type": "application/json" };
}

async function mixeurSmarte() {
  const { catalogue } = await jsonSmarte(await fetch(marche + "/catalogue", { signal: AbortSignal.timeout(5_000) })) as {
    catalogue: { id: string; code: string; prix_ttc: number }[];
  };
  const mixeur = catalogue.find((p) => p.code === "MIX-DEMO");
  assert.ok(mixeur);
  return mixeur;
}

const accueil = await boutique("/");
assert.equal(accueil.status, 200);
const html = await accueil.text();
assert.match(html, /La boutique GLOMARI/);
assert.ok(cookies.has("XSRF-TOKEN"), "Cookie CSRF du panier");
const produits = (await json("/api/products")).data as { id: number; sku: string; is_saleable: boolean; url_key: string }[];
const produit = produits.find((p) => p.sku === "MIX-DEMO");
assert.ok(produit?.is_saleable, "Le mixeur publié est disponible dans Bagisto");
const fiche = await boutique("/" + produit.url_key);
assert.equal(fiche.status, 200);
assert.match(await fiche.text(), /Mixeur compact/);
const commande = (methode: string) => "/api/checkout/onepage/" + methode;
await json("/api/checkout/cart", { product_id: produit.id, quantity: 1 });
await json(commande("addresses"), {
  billing: {
    first_name: "Alice", last_name: "Démo", email: "alice@glomari.test", address: ["Adresse fictive"],
    city: "Douala", country: "CM", state: "", postcode: "", phone: "699000087", use_for_shipping: true,
  },
});
await json(commande("shipping-methods"), { shipping_method: "free_free" });
await json(commande("payment-methods"), { payment: { method: "cashondelivery" } });
if (changerPrix) {
  const article = await mixeurSmarte();
  const headers = await connecterSmarte();
  const modifier = (prixVente: number) => fetch(contexte.url + "/produits/" + article.id, {
    method: "PATCH", headers, body: JSON.stringify({ prixVente }),
  }).then(jsonSmarte);
  const nouveauPrix = article.prix_ttc + 1000;
  await modifier(nouveauPrix);
  try {
    const refus = await boutique(commande("orders"), {});
    assert.equal(refus.status, 409);
    assert.equal((await refus.json()).total_ttc, nouveauPrix);
    console.log("Prix obsolète refusé avant enregistrement. Nouveau total communiqué", nouveauPrix, "FCFA.");
  } finally {
    await modifier(article.prix_ttc);
  }
  process.exit(0);
}
const validation = await json(commande("orders"), {});
assert.match(validation.data.redirect_url, /\/checkout\/onepage\/success$/);
const confirmation = await boutique(validation.data.redirect_url);
assert.equal(confirmation.status, 200);
const confirmationHtml = await confirmation.text();
const suivi = /href="([^"]+\/suivi-glomari\/[^"]+)"/.exec(confirmationHtml)?.[1]?.replaceAll("&amp;", "&");
assert.ok(suivi, "Lien de suivi dans la confirmation native");
const etat = await boutique(suivi);
assert.equal(etat.status, 200);
assert.match(await etat.text(), /En attente de confirmation|Stock réservé/);
console.log("Référence GLOMARI", new URL(suivi).pathname.split("/").at(-1));
await writeFile(join(import.meta.dirname, "../.glomari-local/dernier-suivi.txt"), suivi, { mode: 0o600 });
if (horsLigne) {
  console.log("Commande locale enregistrée. La référence permet de vérifier la reprise.");
  process.exit(0);
}
const catalogueSmarte = await mixeurSmarte();
console.log("Catalogue ERP et commande Bagisto validés pour MIX-DEMO à", catalogueSmarte.prix_ttc, "FCFA.");

if (terminer) {
  const reference = new URL(suivi).pathname.split("/").at(-1);
  const lieux = (await jsonSmarte(await fetch(marche + "/zones"))).lieux as { id: string; nom: string }[];
  const lieu = lieux.find((x) => x.nom === "GLOMARI Mall Douala");
  assert.ok(lieu);
  const disponible = async () => (await jsonSmarte(await fetch(marche + "/disponibilite?produits=" + catalogueSmarte.id)))[0].lieux[lieu.id];
  const avant = await disponible();
  const php = join(import.meta.dirname, "../.glomari-local/runtime/php/php.exe");
  const artisan = (action: string) => execFileSync(php, ["artisan", action, "--no-ansi"], {
    cwd: join(import.meta.dirname, "../.glomari-local/glomari"), encoding: "utf8", timeout: 30_000,
  }).trim();
  assert.match(artisan("glomari:transmettre"), /1 commande\(s\) transmise\(s\)/);
  assert.equal(await disponible(), avant - 1);
  const reservee = await boutique(suivi);
  assert.match(await reservee.text(), /Stock réservé/);

  const headers = await connecterSmarte();
  const commandes = await jsonSmarte(await fetch(contexte.url + "/commandes-web?reference=" + reference, { headers }));
  assert.equal(commandes.length, 1);
  assert.equal(commandes[0].total_ttc, catalogueSmarte.prix_ttc);
  const id = commandes[0].id;
  const remettre = () => fetch(contexte.url + "/commandes-web/" + id + "/remettre", {
    method: "POST", headers, body: JSON.stringify({ montant: catalogueSmarte.prix_ttc }),
  }).then(jsonSmarte);
  const facture = await remettre();
  assert.equal(facture.statut, "facturee");
  assert.deepEqual(await remettre(), facture);
  assert.equal(await disponible(), avant - 1);
  const facturee = await boutique(suivi);
  assert.match(await facturee.text(), /Facturée/);
  console.log(artisan("glomari:catalogue"));
  console.log(artisan("glomari:rapprocher"));
  console.log("Vente complète", commandes[0].reference, facture.facture, "disponibilité", avant, "→", avant - 1);
}
