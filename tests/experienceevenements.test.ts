import { afterAll, expect, it } from "vitest";
import { catalogueEssai } from "./catalogueoutils.js";
import { environnement } from "./outils.js";
import { prestataireFactice } from "../src/paiementenligne.js";
import { avis, boutiquePayante, commandeMobile, payer, referencePaiement, SECRET } from "./paiementoutils.js";

const env = await environnement({ vitrines: { recette: true }, prestatairesPaiement: [prestataireFactice(SECRET)] });
const reel = await environnement();
afterAll(async () => { await env.fermer(); await reel.fermer(); });

it("agrège les signaux autorisés au périmètre de recette et protège le bilan", async () => {
  const b = await catalogueEssai(env);
  const chemin = `/marketplace/${b.org}/catalogue/v3/mesures`;
  expect((await env.api("POST", chemin, undefined, { action: "fiche", accepte: false })).statut).toBe(400);
  expect((await env.api("POST", chemin, undefined, { action: "arrivee", accepte: true, mode: "autre" })).statut).toBe(400);
  expect((await env.api("POST", chemin, undefined, { action: "arrivee", accepte: true, mode: "immersive", contact: "recette" })).statut).toBe(400);
  for (let i = 0; i < 2; i++) expect((await env.api("POST", chemin, undefined, { action: "fiche", accepte: true })).statut).toBe(204);
  expect((await env.api("POST", chemin, undefined, { action: "arrivee", accepte: true, mode: "immersive" })).statut).toBe(204);
  expect((await env.api("GET", "/catalogue-intelligence/mesures", b.identites.lecture)).statut).toBe(403);
  const tableau = (await env.api("GET", "/catalogue-intelligence/mesures", b.identites.marketing)).corps;
  expect(tableau.navigation).toEqual([
    { action: "arrivee", environnement: "recette", nombre: 1 }, { action: "fiche", environnement: "recette", nombre: 2 },
  ]);
  expect(tableau.etapes).toMatchObject([
    { etape: "attention", navigation: [{ action: "arrivee", mode: "immersive", nombre: 1 }] },
    { etape: "interet", navigation: [] }, { etape: "desir", navigation: [{ action: "fiche", mode: "non_precise", nombre: 2 }] },
    { etape: "action" }, { etape: "satisfaction" }, { etape: "fidelisation" },
  ]);
  expect((await env.api("GET", "/catalogue-intelligence/mesures?mode=immersive", b.identites.marketing)).corps.navigation)
    .toEqual([{ action: "arrivee", environnement: "recette", nombre: 1 }]);
  const autre = await catalogueEssai(env);
  expect((await env.api("GET", "/catalogue-intelligence/mesures", autre.identites.marketing)).corps.navigation).toEqual([]);
});

it("compte la commande, le paiement signé rejoué et la remise depuis leurs sources métier", async () => {
  const b = await boutiquePayante(env);
  const sku = await b.article("AIDA", 25000);
  const w = await commandeMobile(env, b, sku);
  expect((await payer(env, b.org, w)).statut).toBe(201);
  const notification = { reference_prestataire: await referencePaiement(b, w.reference), statut: "reussi", montant: w.total_ttc };
  expect((await avis(env, b.org, notification)).corps.issue).toBe("traite");
  expect((await avis(env, b.org, notification)).corps.issue).toBe("deja_traite");
  const { rows: [colis] } = await b.sql(
    "select k.id, k.code_confirmation as code from colis k join commandes_web w on w.colis_id = k.id where w.reference = $1", [w.reference]);
  expect((await b.api("POST", `/colis/${colis.id}/etape`, { statut: "en_livraison" })).statut).toBe(200);
  expect((await b.api("POST", `/colis/${colis.id}/livraison`, { code: colis.code, recuPar: "Recette" })).statut).toBe(200);
  const chemin = "/catalogue-intelligence/mesures";
  const bilan = (await b.api("GET", chemin)).corps;
  expect(bilan).toMatchObject({ commerce: { commandes: 1, paiements: 1, remises: 1 } });
  expect(bilan.etapes.find((e: { etape: string }) => e.etape === "satisfaction").faits).toEqual({ remises: 1 });
  const prod = (await reel.api("GET", chemin, b.o.jeton)).corps;
  expect(prod).toMatchObject({ environnement: "reel", commerce: { paiements: 0 } });
});
