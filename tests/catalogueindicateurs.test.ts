import { afterAll, expect, it } from "vitest";
import { boutique } from "./canaloutils.js";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);

it("décrit les lacunes et les preuves sans assimiler un brouillon à une offre prête", async () => {
  const b = await boutique(env);
  const lot = await b.api("POST", "/catalogue-intelligence/imports", { versionSchema: 1, origine: "test", fiches: [{
    cle: "indicateur", slug: "indicateur", nom: "Ustensile à qualifier", famille: "CUI-USTENSILES", variantes: [{ code: "IND1" }],
  }] });
  const { id, empreinte } = lot.corps;
  expect((await b.api("POST", `/catalogue-intelligence/imports/${id}/appliquer`, { empreinte })).statut).toBe(200);
  const r = await b.api("GET", "/catalogue-intelligence/indicateurs?univers=CUI");
  expect(r.statut).toBe(200);
  expect(r.corps).toMatchObject({ chargees: 1, aQualifier: 1, publiees: 0, pretes: 0 });
  expect(r.corps.lacunes.length).toBe(14);
  expect(r.corps.dossiers[0].tendance.etat).toBe("potentielle");
});
