import { afterAll, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { catalogueEssai } from "./catalogueoutils.js";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);
const imports = "/catalogue-intelligence/imports";
const fiche = (cle: string, variantes: { code: string; attributs?: object }[], relations?: string[]) => ({
  cle, slug: cle, nom: cle, famille: "CUI-USTENSILES", variantes, relations,
});
const corps = (fiches: object[]) => ({ versionSchema: 1, origine: "jeu-test", fiches });

describe("Qualification par lot", () => {
  it("prévisualise sans écritures et refuse doublons et liens orphelins", async () => {
    const b = await catalogueEssai(env);
    const controle = await b.api("POST", imports, corps([
      fiche("casserole", [{ code: "C001" }], ["absent"]),
      fiche("casserole", [{ code: "C001" }]),
    ]));
    expect(controle.statut).toBe(201);
    expect(controle.corps.etat).toBe("invalide");
    expect(controle.corps.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ ligne: 1, champ: "relations" }),
      expect.objectContaining({ ligne: 2, champ: "cle" }),
    ]));
    const result = await b.api("POST", `${imports}/${controle.corps.id}/appliquer`, { empreinte: controle.corps.empreinte });
    expect(result.statut).toBe(422);
    expect((await b.api("GET", "/catalogue-intelligence/fiches")).corps.fiches).toEqual([]);
  });

  it("réutilise le même reçu et annule un lot sans modification ultérieure", async () => {
    const b = await catalogueEssai(env);
    const charge = corps([fiche("marmite", [
      { code: "M4", attributs: { Capacite: "4 L" } },
      { code: "M6", attributs: { Capacite: "6 L" } },
    ])]);
    const lot = (await b.api("POST", imports, charge)).corps;
    expect(lot.etat).toBe("valide");
    const lecture = () => b.api("GET", "/catalogue-intelligence/fiches");
    expect((await lecture()).corps.fiches).toEqual([]);
    const appliquer = () => b.api("POST", `${imports}/${lot.id}/appliquer`, { empreinte: lot.empreinte });
    const premiere = await appliquer();
    expect(premiere.statut).toBe(200);
    expect(premiere.corps).toMatchObject({ parents: 1, variantes: 2 });
    expect(await appliquer()).toEqual(premiere);
    expect((await b.api("POST", imports, charge)).corps.id).toBe(lot.id);
    expect((await lecture()).corps.fiches[0].statut).toBe("brouillon");
    expect((await b.api("POST", `${imports}/${lot.id}/annuler`, { apercu: true })).corps.conflits).toEqual([]);
    expect((await b.api("POST", `${imports}/${lot.id}/annuler`, { empreinte: lot.empreinte })).statut).toBe(200);
    expect((await lecture()).corps.fiches).toEqual([]);
  });

  it("préserve une révision postérieure et refuse un lot d'une autre organisation", async () => {
    const b = await catalogueEssai(env);
    const autre = await env.nouvelleOrganisation();
    const lot = (await b.api("POST", imports, corps([fiche("louche", [{ code: "LOU1" }])]))).corps;
    expect((await env.api("GET", `${imports}/${lot.id}`, autre.jeton)).statut).toBe(404);
    await b.api("POST", `${imports}/${lot.id}/appliquer`, { empreinte: lot.empreinte });
    const { id, revision } = (await b.api("GET", "/catalogue-intelligence/fiches")).corps.fiches[0];
    expect((await b.api("PATCH", `/catalogue-intelligence/fiches/${id}`, { revisionAttendue: revision, nom: "Louche inox" })).statut).toBe(200);
    expect((await b.api("POST", `${imports}/${lot.id}/annuler`, { empreinte: lot.empreinte })).statut).toBe(409);
    expect((await b.api("GET", `/catalogue-intelligence/fiches/${id}`)).corps.donnees.nom).toBe("Louche inox");
  });

  it("charge le lot fabricant comme un dossier à qualifier et exporte son périmètre", async () => {
    const b = await catalogueEssai(env);
    const source = JSON.parse(await readFile(new URL("../integrations/glomari/catalogue/lotpilote.json", import.meta.url), "utf8"));
    const lot = (await b.api("POST", imports, source)).corps;
    expect(lot.etat).toBe("valide");
    expect((await b.api("POST", `${imports}/${lot.id}/appliquer`, { empreinte: lot.empreinte })).corps)
      .toMatchObject({ parents: 1, variantes: 2 });
    const exported = (await b.api("GET", "/catalogue-intelligence/exports?famille=TEL")).corps;
    expect(exported.fichiers["productvariants.json"]).toHaveLength(2);
    // Le lot pilote porte deux preuves d’identité et deux prix observés (une paire par variante).
    expect(exported.fichiers["productsources.json"]).toHaveLength(4);
    expect(exported.fichiers["productprices.json"]).toHaveLength(2);
    expect(exported.fichiers["products.json"][0].statut).toBe("brouillon");
    expect(exported.tableur).toHaveLength(3);
    expect((await env.api("GET", `/marketplace/${b.org}/catalogue`)).corps.catalogue).toEqual([]);
  });
});
