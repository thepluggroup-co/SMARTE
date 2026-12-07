import { afterAll, expect, it } from "vitest";
import { catalogueEssai } from "./catalogueoutils.js";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);

it("distingue les neuf univers et les droits de gestion du catalogue", async () => {
  const b = await catalogueEssai(env);
  const r = await env.api("GET", "/catalogue-intelligence/taxonomie", b.identites.catalogue);
  expect(r.statut).toBe(200);
  expect(r.corps.taxonomie.filter((item: { rang: number }) => item.rang === 1)).toHaveLength(9);
  expect(r.corps.taxonomie.filter((item: { rang: number }) => item.rang === 2)).toHaveLength(129);
  for (const jeton of [b.identites.gta, b.identites.lecture, b.identites.marketing]) {
    expect((await env.api("GET", "/catalogue-intelligence/fiches", jeton)).statut).toBe(403);
  }
  expect((await b.api("GET", `/catalogue-intelligence/fiches?branche=${b.o.entites.GTA}`)).statut).toBe(404);
});

it("qualifie le GTIN comme texte et refuse une combinaison de variantes répétée", async () => {
  const b = await catalogueEssai(env);
  const r = await b.api("POST", "/catalogue-intelligence/imports", {
    versionSchema: 1, origine: "test", fiches: [{
      cle: "poele", slug: "poele", nom: "Poêle", famille: "CUI-POELES",
      variantes: [{ code: "P1", gtin: "0000123456789", attributs: { Taille: 24 } }, { code: "P2", attributs: { Taille: 24 } }],
    }],
  });
  expect(r.statut).toBe(201);
  expect(r.corps.etat).toBe("invalide");
  expect(r.corps.diagnostics.some((x: { champ: string }) => x.champ.startsWith("variantes"))).toBe(true);
});

it("respecte le type et la cardinalité définis pour la famille", async () => {
  const b = await catalogueEssai(env);
  const famille = "CUI-USTENSILES";
  expect((await b.api("PUT", "/catalogue-intelligence/attributs",
    { famille, nom: "Capacité", type: "nombre", unite: "L", obligatoire: true, multiple: true, public: true, filtrable: true })).statut).toBe(200);
  const preparer = (attributs: object) => b.api("POST", "/catalogue-intelligence/imports", { versionSchema: 1, origine: "test", fiches: [
    { cle: "mesure", slug: "mesure", nom: "Doseur", famille, variantes: [{ code: "DOSEUR", attributs }] },
  ] });
  expect((await preparer({ Capacité: ["1 L"] })).corps.etat).toBe("invalide");
  expect((await preparer({ Capacité: 1 })).corps.etat).toBe("invalide");
  expect((await preparer({ Capacité: [1, 2] })).corps.etat).toBe("valide");
});
