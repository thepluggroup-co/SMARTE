import { afterAll, expect, it } from "vitest";
import type { DonneesCatalogue } from "../src/cataloguefiches.js";
import { catalogueEssai } from "./catalogueoutils.js";
import { jour } from "./canaloutils.js";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);
type Boutique = Awaited<ReturnType<typeof catalogueEssai>>;
const famille = "CUI-USTENSILES";
const preuves = () => ["identite", "prix", "fournisseur", "remise"].map((type) => ({ type, date: jour(), reference: `Recette ${type}` }));

const preparer = (b: Boutique, fiches: DonneesCatalogue[]) => b.api("POST", "/catalogue-intelligence/imports", { versionSchema: 1, origine: "Découverte de recette", fiches });

async function appliquer(b: Boutique, fiches: DonneesCatalogue[]) {
  const lot = (await preparer(b, fiches)).corps;
  expect(lot.etat).toBe("valide");
  expect((await b.api("POST", `/catalogue-intelligence/imports/${lot.id}/appliquer`, { empreinte: lot.empreinte })).statut).toBe(200);
  return lot;
}

async function publier(b: Boutique, cle: string) {
  const dossier = (await b.api("GET", "/catalogue-intelligence/fiches")).corps.fiches.find((f: { cle: string }) => f.cle === cle);
  const chemin = `/catalogue-intelligence/fiches/${dossier.id}/transitions`;
  let revision = dossier.revision;
  for (const action of ["soumettre", "verifier", "approuver", "publier"]) {
    const r = await b.api("POST", chemin, { action, revisionAttendue: revision, motif: "Recette" });
    expect(r.statut).toBe(200);
    revision = r.corps.revision;
  }
  return () => b.api("POST", chemin, { action: "retirer", revisionAttendue: revision, motif: "Retrait de recette" });
}

it("compare les critères publiés par famille avec unité et sans révéler les valeurs ERP privées", async () => {
  const b = await catalogueEssai(env);
  const a = await b.article("DOSEUR-A");
  const autre = await b.article("DOSEUR-B");
  await b.sql("update produits set attributs = '{\"Donnée privée\":\"jetonconfidentielrecette\"}' where id = $1", [autre]);
  for (const [nom, visible, comparable] of [["Capacité", true, true], ["Résultat qualité", true, false], ["Donnée privée", false, false]] as const) {
    expect((await b.api("PUT", "/catalogue-intelligence/attributs", {
      famille, nom, type: "nombre", unite: "L", public: visible, comparable,
    })).statut).toBe(200);
  }
  expect((await b.api("PUT", "/catalogue-intelligence/attributs", {
    famille, nom: "Critère interne", type: "nombre", comparable: true,
  })).statut).toBe(400);
  await appliquer(b, [{ cle: "doseurs", slug: "doseurs", nom: "Doseurs", famille, preuves: preuves(), variantes: [
    { code: "DOSEUR-A", produitId: a, attributs: { Capacité: 2, "Résultat qualité": 5 } }, { code: "DOSEUR-B", produitId: autre },
  ] }]);
  await publier(b, "doseurs");
  expect((await b.api("PUT", "/catalogue-intelligence/attributs", { famille, nom: "Capacité", type: "nombre", unite: "mL", public: true })).statut).toBe(409);
  const r = await env.api("POST", `/marketplace/${b.org}/catalogue/v3/references`, undefined, { skuIds: [a, autre], comparaison: true });
  expect(r.statut).toBe(200);
  const [premiere, seconde] = [a, autre].map((id) => r.corps.references.find((v: { id: string }) => v.id === id));
  expect(premiere.comparaison).toEqual({ famille, criteres: [{ nom: "Capacité", unite: "L", valeur: 2 }] });
  expect(seconde.comparaison).toEqual({ famille, criteres: [{ nom: "Capacité", unite: "L", valeur: null }] });
  expect(seconde.attributs).toEqual({});
  expect(premiere.attributs["Résultat qualité"]).toBe(5);
  const page = `/marketplace/${b.org}/catalogue/v3/produits`;
  expect((await env.api("GET", `${page}?q=jetonconfidentielrecette`)).corps.produits).toEqual([]);
  expect((await env.api("GET", `${page}?q=capacit%C3%A9`)).corps.produits).toHaveLength(1);
});

it("publie une relation prouvée pour les bons SKU et la retire avec sa cible ou à expiration", async () => {
  const b = await catalogueEssai(env);
  const source = await b.article("SOURCE");
  const autre = await b.article("SOURCE-B");
  const cible = await b.article("COMPLEMENT");
  const lien = { cible: "accessoire", type: "compatibilite" as const, preuve: "Notice de recette", justification: "La notice confirme le raccord.", skuSource: "SOURCE", skuCible: "COMPLEMENT" };
  const dossier = { cle: "source", slug: "source", nom: "Article source", famille,
    variantes: [{ code: "SOURCE", produitId: source }, { code: "SOURCE-B", produitId: autre, attributs: { Version: "B" } }],
    preuves: [...preuves(), { type: "relation", date: jour(), reference: lien.preuve }, { type: "relation", date: jour(-2), expireLe: jour(-1), reference: "Ancienne notice" }] };
  const accessoire = { cle: "accessoire", slug: "accessoire", nom: "Accessoire", famille, preuves: preuves(), variantes: [{ code: "COMPLEMENT", produitId: cible }] };
  const invalide = await preparer(b, [{ ...dossier, relations: [{ ...lien, skuCible: "ABSENT" }, { ...lien, preuve: "Manquante" }] }, accessoire]);
  expect(invalide.corps.etat).toBe("invalide");
  expect(invalide.corps.diagnostics.map((d: { champ: string }) => d.champ)).toEqual(expect.arrayContaining(["relations.1", "relations.2"]));
  await appliquer(b, [{ ...dossier, relations: [lien, { ...lien, type: "alternative", preuve: "Ancienne notice" }] }, accessoire]);
  await publier(b, "source");
  const lire = () => env.api("GET", `/marketplace/${b.org}/catalogue/v3/produits/source`);
  expect((await lire()).corps.recommandations).toEqual([]);
  const retirer = await publier(b, "accessoire");
  expect((await lire()).corps.recommandations).toEqual([{
    slug: "accessoire", nom: "Accessoire", type: lien.type, motif: lien.justification, skuSource: source, skuCible: cible,
  }]);
  const exporte = await b.api("GET", "/catalogue-intelligence/exports");
  expect(exporte.corps.fichiers["product-relations.json"]).toContainEqual(expect.objectContaining(lien));
  expect((await retirer()).statut).toBe(200);
  expect((await lire()).corps.recommandations).toEqual([]);
});

it("empêche l’annulation d’un lot lorsqu’une relation structurée dépend d’un dossier créé", async () => {
  const b = await catalogueEssai(env);
  const cible = await appliquer(b, [{ cle: "cible", slug: "cible", nom: "Cible", famille, variantes: [{ code: "CIBLE" }] }]);
  await appliquer(b, [{ cle: "origine", slug: "origine", nom: "Origine", famille, variantes: [{ code: "ORIGINE" }],
    preuves: [{ type: "relation", date: jour(), reference: "Notice" }],
    relations: [{ cible: "cible", type: "complement", preuve: "Notice", justification: "Le fabricant les recommande ensemble." }],
  }]);
  const retour = await b.api("POST", `/catalogue-intelligence/imports/${cible.id}/annuler`, { apercu: true });
  expect(retour.corps.conflits).toEqual(["origine"]);
});
