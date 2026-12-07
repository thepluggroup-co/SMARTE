import { expect, test } from "@playwright/test";
import { jetonRecette, referencesVitrine } from "./catalogueoutils.js";

function modeleGlb() {
  const coordonnees = Buffer.alloc(60);
  [-1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.5, 1].forEach((coord, i) => coordonnees.writeFloatLE(coord, i * 4));
  const image = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
  const texture = Buffer.alloc(Math.ceil(image.length / 4) * 4);
  image.copy(texture);
  const binaire = Buffer.concat([coordonnees, texture]);
  const contenu = JSON.stringify({
    asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }],
    textures: [{ source: 0 }], images: [{ bufferView: 2, mimeType: "image/png" }],
    buffers: [{ byteLength: binaire.length }],
    bufferViews: [
      { buffer: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 24 }, { buffer: 0, byteOffset: 60, byteLength: image.length },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [-1, 0, 0], max: [1, 1, 0] },
      { bufferView: 1, componentType: 5126, count: 3, type: "VEC2" },
    ],
  });
  const json = Buffer.from(contenu.padEnd(Math.ceil(contenu.length / 4) * 4));
  const entete = Buffer.alloc(20);
  entete.write("glTF");
  entete.writeUInt32LE(2, 4);
  entete.writeUInt32LE(28 + json.length + binaire.length, 8);
  entete.writeUInt32LE(json.length, 12);
  entete.write("JSON", 16);
  const bloc = Buffer.alloc(8);
  bloc.writeUInt32LE(binaire.length);
  bloc.write("BIN\0", 4);
  return Buffer.concat([entete, json, bloc, binaire]);
}

test("explore les photos et sélectionne une autre variante sans perdre le focus", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const mixeur = catalogue.find((p) => p.code === "MIX-DEMO")!;
  const violet = catalogue.find((p) => p.code === "MIX-VIOLET-DEMO")!;
  const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
  const headers = { authorization: `Bearer ${await jetonRecette(request)}` };
  for (const position of [1, 2]) {
    expect((await request.put(`/produits/${mixeur.id}/photos/${position}`, { headers, data: { image } })).ok()).toBe(true);
  }
  await page.goto(`/marketplaces/glomari.html?v3=1&produit=${mixeur.id}`);
  const dialogue = page.getByRole("dialog");
  const photo = dialogue.getByLabel("Photo du produit");
  await photo.selectOption("1");
  await expect(dialogue.getByRole("img", { name: mixeur.nom })).toHaveAttribute("src", /\/photos\/2\?/);
  const variante = dialogue.getByLabel("Variante", { exact: true });
  await variante.focus();
  await variante.selectOption(violet.id);
  await expect(variante).toBeFocused();
  await expect(dialogue.locator(".price")).toContainText(/47\s500/);
  await expect(dialogue.getByText("Couleur · violet", { exact: true })).toBeVisible();
  await expect(dialogue.locator(".dispatch-product-stage").evaluate((el) =>
    el.querySelector(".detail-image")!.getAnimations().length)).resolves.toBe(0);
  await dialogue.getByRole("button", { name: "Ajouter au panier", exact: true }).click();
  await page.getByRole("button", { name: /^Panier/ }).click();
  await expect(dialogue.getByText(violet.nom, { exact: true })).toBeVisible();
});

test("actualise les scènes d’une vraie réservation selon les opérations du colis", async ({ page, request }) => {
  const { organisationId } = await (await request.get("/marketplaces/contexte")).json();
  const base = `/marketplace/${organisationId}`;
  const { catalogue } = await referencesVitrine(request);
  const mixeur = catalogue.find((p) => p.code === "MIX-DEMO")!;
  const { lieux, zones: [zone] } = await (await request.get(`${base}/zones?branche=GLOMARI`)).json();
  const lieu = lieux.find((l: { nom: string }) => l.nom === "GLOMARI Mall Douala");
  const creation = await request.post(`${base}/commandes`, { data: {
    lieuId: lieu.id, lignes: [{ produitId: mixeur.id, quantite: 1 }], nomClient: "Recette suivi",
    telephone: "699000049", modeLivraison: "domicile", zoneId: zone.id, adresse: "Adresse de recette", moyenPaiement: "a_la_livraison",
  } });
  expect(creation.status(), await creation.text()).toBe(201);
  const { reference, jeton } = await creation.json();
  const headers = { authorization: `Bearer ${await jetonRecette(request)}` };
  const [commande] = await (await request.get(`/commandes-web?reference=${reference}`, { headers })).json();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "deviceMemory", { value: 8 });
    Object.defineProperty(navigator, "connection", { value: { effectiveType: "4g", saveData: false } });
  });
  await page.goto(`/marketplaces/glomari.html?o=${organisationId}#suivi=${reference}&jeton=${jeton}`);
  const dialogue = page.getByRole("dialog");
  const scene = dialogue.locator(".dispatch-tracking");
  await expect(scene).toHaveAttribute("data-dispatch-tracking", "recu:false");
  const passer = dialogue.getByRole("button", { name: "Passer les animations" });
  await passer.press("Enter");
  await expect(passer).toHaveAttribute("aria-pressed", "true");
  await expect(dialogue).toHaveAttribute("data-dispatch-skip", "");
  const confirmer = await request.post(`/commandes-web/${commande.id}/confirmer`, { headers });
  expect(confirmer.ok()).toBe(true);
  const { colis } = await confirmer.json();
  const actualiser = dialogue.getByRole("button", { name: "Actualiser le suivi" });
  await actualiser.click();
  await expect(scene).toHaveAttribute("data-dispatch-tracking", "preparation:false");
  expect((await request.post(`/colis/${colis.id}/etape`, { headers, data: { statut: "expedie" } })).ok()).toBe(true);
  await actualiser.click();
  await expect(scene).toHaveAttribute("data-dispatch-tracking", "transport:true");
  const { code_confirmation, a_encaisser } = (await (await request.get("/colis", { headers })).json())
    .find((k: { id: string }) => k.id === colis.id);
  expect((await request.post(`/colis/${colis.id}/etape`, { headers, data: { statut: "en_livraison" } })).ok()).toBe(true);
  expect((await request.post(`/colis/${colis.id}/livraison`, { headers, data: {
    code: code_confirmation, recuPar: "Client recette", encaisse: a_encaisser,
  } })).ok()).toBe(true);
  await actualiser.click();
  await expect(scene).toHaveAttribute("data-dispatch-tracking", "livre:false");
  await expect(dialogue.getByText("Remise effectuée", { exact: true })).toBeVisible();
  await page.route(`**/commandes/${reference}?*`, (route) => route.abort());
  await actualiser.click();
  await expect(scene).toBeEmpty();
  await expect(dialogue.getByText(/Le suivi est temporairement indisponible/)).toBeVisible();
});

test("garde le rendu statique sur téléphone modeste et charge le modèle seulement sur demande", async ({ page, request }) => {
  const { catalogue } = await referencesVitrine(request);
  const mixeur = catalogue.find((p) => p.code === "MIX-DEMO")!;
  const url = "/marketplaces/modele-dispatch-recette.glb";
  const ressources: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".glb") || r.url().endsWith("/model-viewer.min.js")) ressources.push(r.url());
  });
  const erreursTexture: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /texture|blob:/i.test(message.text())) erreursTexture.push(message.text());
  });
  await page.addInitScript(() => Object.defineProperty(navigator, "deviceMemory", { value: 2 }));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.route("**/catalogue/v3/produits/*", async (route) => {
    const reponse = await route.fetch();
    const fiche = await reponse.json();
    fiche.variantes.find((v: { id: string }) => v.id === mixeur.id).modele3d = url;
    await route.fulfill({ response: reponse, json: fiche });
  });
  await page.route(`**${url}`, (route) => route.fulfill({ contentType: "model/gltf-binary", body: modeleGlb() }));
  await page.goto(`/marketplaces/glomari.html?v3=1&produit=${mixeur.id}`);
  const dialogue = page.getByRole("dialog");
  const scene = dialogue.locator(".dispatch-product-stage");
  await expect(scene).toHaveAttribute("data-dispatch-lite", "");
  await expect(dialogue.getByRole("button", { name: "Passer les animations" })).toHaveCount(0);
  expect(ressources).toHaveLength(0);
  await dialogue.getByRole("button", { name: "Voir en 3D" }).click();
  await expect.poll(() => scene.locator("model-viewer").evaluate((el) => Reflect.get(el, "loaded"))).toBe(true);
  expect(ressources).toHaveLength(2);
  expect(erreursTexture).toEqual([]);
  await dialogue.getByRole("button", { name: "Revenir aux photos" }).click();
  await expect(scene.locator("model-viewer")).toHaveCount(0);
  await expect(dialogue.getByRole("button", { name: "Ajouter au panier", exact: true })).toBeEnabled();
});
