import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, it } from "vitest";
import { jour } from "./canaloutils.js";
import { catalogueEssai } from "./catalogueoutils.js";
import { environnement } from "./outils.js";

const { etatVisuelCommande } = createRequire(import.meta.url)("../public/marketplaces/dispatch/order.js") as {
  etatVisuelCommande: (commande: {
    statut: string; colis?: { statut: string }; mode_livraison?: string; paiement_en_ligne?: string;
  }) => string | null;
};

it.each([
  [{ statut: "reservee" }, "recu"],
  [{ statut: "reservee", paiement_en_ligne: "lance" }, null],
  [{ statut: "reservee", paiement_en_ligne: "echoue" }, null],
  [{ statut: "reservee", colis: { statut: "prepare" }, mode_livraison: "domicile" }, "preparation"],
  [{ statut: "facturee", mode_livraison: "domicile" }, "recu"],
  [{ statut: "reservee", colis: { statut: "expedie" }, mode_livraison: "domicile" }, "transport"],
  [{ statut: "reservee", colis: { statut: "expedie" }, mode_livraison: "retrait_magasin" }, "recu"],
  [{ statut: "reservee", colis: { statut: "livre" } }, "livre"],
  [{ statut: "facturee", colis: { statut: "retour" } }, null],
  [{ statut: "reservee", colis: { statut: "echec" } }, null],
  [{ statut: "annulee", colis: { statut: "prepare" } }, null],
  [{ statut: "expiree" }, null],
  [{ statut: "a_rembourser", colis: { statut: "prepare" } }, null],
] as const)("représente le dernier état confirmé de %j", (commande, visuel) => {
  expect(etatVisuelCommande(commande)).toBe(visuel);
});

const dossier = await mkdtemp(join(tmpdir(), "smarte-dispatch-"));
const env = await environnement({ dossierMedias: dossier });
afterAll(async () => {
  await env.fermer();
  await rm(dossier, { recursive: true, force: true });
});

it("sert un modèle GLB uniquement pendant la publication et la validité des droits", async () => {
  const b = await catalogueEssai(env);
  const produitId = await b.article("DISPATCH-MEDIA");
  await b.sql("update produits set type_colis = 'carton' where id = $1", [produitId]);
  const code = "dispatch-media";
  const fichier = "dispatch-media.glb";
  const preuves = ["identite", "prix", "fournisseur", "remise", "dimensions", "media"]
    .map((type) => ({ type, reference: type, date: jour() }));
  const fiche = { cle: code, slug: code, nom: "Article de recette", famille: "CUI-USTENSILES",
    variantes: [{ code: "DISPATCH-MEDIA", produitId, modele3d: { fichier, preuve: "media" },
      dimensions: { largeurMm: 180, profondeurMm: 90, hauteurMm: 280, preuve: "dimensions" } }], preuves };
  const lot = (await b.api("POST", "/catalogue-intelligence/imports", { versionSchema: 1, origine: "recette", fiches: [fiche] })).corps;
  expect((await b.api("POST", `/catalogue-intelligence/imports/${lot.id}/appliquer`, { empreinte: lot.empreinte })).statut).toBe(200);
  const dossierFiche = (await b.api("GET", "/catalogue-intelligence/fiches")).corps.fiches[0];
  const url = `/marketplace/${b.org}/catalogue/v3/references/${produitId}/modele`;
  const detail = `/marketplace/${b.org}/catalogue/v3/produits/${code}`;
  expect((await env.api("GET", url)).statut).toBe(404);
  let revision = dossierFiche.revision;
  for (const action of ["soumettre", "verifier", "approuver", "publier"]) {
    const r = await b.api("POST", `/catalogue-intelligence/fiches/${dossierFiche.id}/transitions`, {
      action, revisionAttendue: revision, motif: "Recette dispatch",
    });
    expect(r.statut).toBe(200);
    revision = r.corps.revision;
  }
  const modele = await env.api("GET", detail);
  expect(modele.corps.variantes[0]).toMatchObject({
    emballage: "carton", devise: "XAF", modele3d: url, photos: [],
    dimensions: { largeurMm: 180, profondeurMm: 90, hauteurMm: 280 },
  });
  expect((await env.api("GET", url)).statut).toBe(404);
  const stockage = join(dossier, "modeles-catalogue", b.org);
  await mkdir(stockage, { recursive: true });
  await writeFile(join(stockage, fichier), Buffer.from("glTF"));
  const media = await env.app.inject({ method: "GET", url });
  expect(media.statusCode).toBe(200);
  expect(media.headers["content-type"]).toBe("model/gltf-binary");
  expect(media.headers["cache-control"]).toBe("no-store");
  expect(media.body).toBe("glTF");
  expect((await env.app.inject("/marketplaces/dispatch/model-viewer.min.js")).statusCode).toBe(200);
  await b.sql(
    `update catalogue_fiches set publication = jsonb_set(publication, '{preuves}', (
       select jsonb_agg(case when p->>'type' = 'media' then p || '{"date":"2020-01-01","expireLe":"2020-01-02"}'::jsonb else p end)
       from jsonb_array_elements(publication->'preuves') p
     )) where id = $1`, [dossierFiche.id],
  );
  expect((await env.api("GET", detail)).corps.variantes[0]).not.toHaveProperty("modele3d");
  expect((await env.api("GET", url)).statut).toBe(404);
  expect((await b.api("POST", `/catalogue-intelligence/fiches/${dossierFiche.id}/transitions`, {
    action: "retirer", revisionAttendue: revision, motif: "Fin de la recette",
  })).statut).toBe(200);
  expect((await env.api("GET", url)).statut).toBe(404);
});
