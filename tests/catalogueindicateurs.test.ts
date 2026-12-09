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

it("ventile par famille, détaille la préparation par lieu servi et compte prix et fournisseurs", async () => {
  const b = await boutique(env);
  const hier = new Date(Date.now() + 3_600_000 - 86_400_000).toISOString().slice(0, 10);
  const lot = await b.api("POST", "/catalogue-intelligence/imports", { versionSchema: 1, origine: "test", fiches: [
    { cle: "poele", slug: "poele", nom: "Poêle 28 cm", famille: "CUI-POELES", variantes: [{ code: "POE28" }], preuves: [
      { type: "prix", reference: "Relevé du marché d'Akwa", date: hier, montant: 12500, devise: "XAF", nature: "observe", canal: "magasin" },
      { type: "fournisseur", reference: "Proforma 12", date: hier },
    ] },
    { cle: "louche", slug: "louche", nom: "Louche inox", famille: "CUI-USTENSILES", variantes: [{ code: "LOU1" }] },
  ] });
  expect((await b.api("POST", `/catalogue-intelligence/imports/${lot.corps.id}/appliquer`, { empreinte: lot.corps.empreinte })).statut).toBe(200);
  const r = (await b.api("GET", "/catalogue-intelligence/indicateurs?univers=CUI")).corps;
  expect(r.ventilation).toEqual([
    { code: "CUI-POELES", nom: "Poêles", chargees: 1, aQualifier: 1, publiees: 0, pretes: 0 },
    { code: "CUI-USTENSILES", nom: "Ustensiles", chargees: 1, aQualifier: 1, publiees: 0, pretes: 0 },
  ]);
  expect(r.lieux).toEqual([{ id: b.lieu, nom: "GLOMARI Mall Douala" }]);
  expect(r.prix).toEqual({ valides: 0, observes: 1, estimes: 0, sansPrix: 1 });
  expect(r.sourcing).toEqual({ avecFournisseur: 1, sansFournisseur: 1 });
  const poele = r.dossiers.find((d: { nom: string }) => d.nom === "Poêle 28 cm");
  expect(poele).toMatchObject({ fournisseur: true, manquants: ["identite", "remise"],
    prixObserves: [{ montant: 12500, nature: "observe", canal: "magasin", date: hier }],
    preparation: { enLigne: false, lieux: [{ id: b.lieu, nom: "GLOMARI Mall Douala", disponible: false }] } });
});
