import { afterAll, describe, expect, it } from "vitest";
import { chromium, expect as expectNavigateur } from "@playwright/test";
import { comptes } from "./comptesoutils.js";
import { environnementMessages, magasinMessages } from "./messagesoutils.js";
import { jour } from "./canaloutils.js";

const env = await environnementMessages();
afterAll(env.fermer);

async function clientAvecPoints(telephone: string) {
  const b = await magasinMessages(env);
  const c = comptes(env, b.org);
  const regler = (actif: boolean) => b.api("PUT", `/entites/${b.G}/fidelite`, { actif, fcfaParPoint: 100, valeurPoint: 1 });
  expect((await regler(true)).statut).toBe(200);
  expect((await b.api("POST", "/caisse/ouverture", { entiteId: b.lieu, fondOuverture: 0 })).statut).toBe(201);
  const client = (await b.api("POST", "/caisse/clients", { entiteId: b.lieu, nom: "Madame Ngo", telephone })).corps.id as string;
  const vente = await b.api("POST", "/caisse/ventes", { entiteId: b.lieu, tiersId: client, lignes: [{ produitId: b.produit, quantite: 1 }], paiements: [{ moyen: "especes", montant: 24000 }] });
  expect(vente.corps.points_gagnes).toBe(240);
  await b.sql("insert into points_fidelite (organisation_id, tiers_id, points, motif) values (org_courante(), $1, -40, 'Points utilisés en caisse')", [client]);
  return { b, c, regler, vente: vente.corps.numero };
}

describe("fidélité du compte client", () => {
  it("montre le solde, sa valeur et les mouvements de la branche seulement (Q10)", async () => {
    const { b, c, regler, vente } = await clientAvecPoints("699 44 55 66");
    // Une fiche de GTA au même numéro garde ses propres points.
    const gta = (await b.api("POST", "/tiers", { type: "personne", nom: "Madame Ngo", telephone: "699 44 55 66", entiteId: b.o.entites.GTA })).corps.id as string;
    await b.sql("insert into points_fidelite (organisation_id, tiers_id, points, motif) values (org_courante(), $1, 500, 'Formation')", [gta]);

    const jeton = await c.connecter("699 44 55 66");
    const f = (await c.appel("GET", "/fidelite", jeton)).corps;
    expect(f).toMatchObject({ actif: true, solde: 200, valeur_fcfa: 200, regle: { fcfa_par_point: 100, valeur_point: 1 } });
    expect(f.mouvements.map((m: { points: number }) => m.points)).toEqual([-40, 240]);
    expect(f.mouvements[0]).toMatchObject({ motif: "Points utilisés en caisse", date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
    expect(f.mouvements[1]).toMatchObject({ vente });

    await regler(false);
    expect((await c.appel("GET", "/fidelite", jeton)).corps).toMatchObject({ actif: false, solde: 200, regle: null, avantages: [] });
    expect((await c.appel("GET", "/fidelite")).statut).toBe(401);
  });

  it("réserve l’avantage publié au compte éligible et masque les règles expirées, retirées et désactivées", async () => {
    const numero = "699 55 66 77";
    const { b, c, regler } = await clientAvecPoints(numero);
    const jeton = await c.connecter(numero);
    const chemin = "/catalogue-intelligence/contenus";
    const transition = (id: string, action: string, revision: number) => b.api("POST", `${chemin}/${id}/transitions`, { action, revision });
    const creer = async (slug: string, seuilPoints: number, fin?: string, referenceValidation = "Decision de recette", nature = "avantage") => {
      const r = await b.api("POST", chemin, { slug, titre: `Contenu ${slug}`, description: "Conditions approuvées en recette.", type: "avantage", fin,
        avantage: { nature, seuilPoints, referenceValidation } });
      expect(r.statut).toBe(201);
      return r.corps.id;
    };
    expect((await transition(await creer("sans-decision", 0, undefined, " "), "approuver", 1)).statut).toBe(409);
    const actif = await creer("actif", 200, jour(1));
    const tropHaut = await creer("seuil-superieur", 201);
    const expire = await creer("expire", 0, jour(-1));
    const premierNiveau = await creer("niveau-1", 80, undefined, "Validation niveau 1", "niveau");
    const dernierNiveau = await creer("niveau-2", 180, undefined, "Validation niveau 2", "niveau");
    const lire = () => c.appel("GET", "/fidelite", jeton);
    expect((await lire()).corps.avantages).toEqual([]);
    for (const id of [actif, tropHaut, expire, premierNiveau, dernierNiveau]) {
      expect((await transition(id, "approuver", 1)).statut).toBe(200);
      expect((await transition(id, "publier", 2)).statut).toBe(200);
    }
    const publicBase = `/marketplace/${b.org}/catalogue/v3/collections`;
    expect((await env.api("GET", publicBase)).corps.contenus).toEqual([]);
    expect((await env.api("GET", `${publicBase}/actif`)).statut).toBe(404);
    const f = await lire();
    expect(f.corps.avantages).toEqual([{
      titre: "Contenu actif", description: "Conditions approuvées en recette.", nature: "avantage", fin: jour(1), seuilPoints: 200,
    }, { titre: "Contenu niveau-2", description: "Conditions approuvées en recette.", nature: "niveau", seuilPoints: 180 }]);
    const brute = await env.app.inject({ url: `/marketplace/${b.org}/compte/fidelite`, headers: { authorization: `Client ${jeton}` } });
    expect(brute.headers["cache-control"]).toBe("no-store");
    const autreCompte = await c.connecter("699 55 66 78", "Autre client de recette");
    expect((await c.appel("GET", "/fidelite", autreCompte)).corps).toMatchObject({ solde: 0, avantages: [] });
    expect((await regler(false)).statut).toBe(200);
    expect((await lire()).corps).toMatchObject({ actif: false, solde: 200, avantages: [] });
    expect((await regler(true)).statut).toBe(200);
    expect((await transition(actif, "archiver", 3)).statut).toBe(200);
    expect((await lire()).corps.avantages).toEqual([f.corps.avantages[1]]);
  });

  it.runIf(process.env.SMARTE_REWARDS_CHROME === "1")("ouvre le solde et les mouvements dans Chrome après un vrai code de recette", async () => {
    const numero = "699 66 77 88";
    const { b, c, regler, vente } = await clientAvecPoints(numero);
    const avantage = await b.api("POST", "/catalogue-intelligence/contenus", {
      type: "avantage", slug: "atelier-rewards", titre: "Atelier de recette", description: "Réservé aux clients qui disposent de 200 points.",
      avantage: { nature: "avantage", seuilPoints: 200, referenceValidation: "Validation de recette" },
    });
    expect(avantage.statut).toBe(201);
    for (const [i, action] of ["approuver", "publier"].entries()) {
      expect((await b.api("POST", `/catalogue-intelligence/contenus/${avantage.corps.id}/transitions`, { action, revision: i + 1 })).statut).toBe(200);
    }
    const base = await env.app.listen({ host: "127.0.0.1", port: 0 });
    const navigateur = await chromium.launch({ channel: "chrome" });
    try {
      const page = await navigateur.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
      const dialogue = page.getByRole("dialog");
      const entrer = async () => {
        await page.getByRole("button", { name: "Mon espace", exact: true }).click();
        await dialogue.getByRole("button", { name: "Voir mes points" }).click();
      };
      await page.goto(`${base}/marketplaces/glomari.html?v3=1&o=${b.org}`);
      await entrer();
      await dialogue.getByLabel("Téléphone").fill(numero);
      await dialogue.getByRole("button", { name: "Recevoir un code" }).click();
      await expectNavigateur(dialogue.getByLabel("Code à six chiffres")).toBeVisible();
      const code = c.codeRecu(numero);
      expect(code).toMatch(/^\d{6}$/);
      await dialogue.getByLabel("Code à six chiffres").fill(code === "000000" ? "000001" : "000000");
      await dialogue.getByRole("button", { name: "Se connecter", exact: true }).click();
      await expectNavigateur(dialogue.getByRole("alert")).toHaveText("Vérifiez le code reçu.");
      await dialogue.getByLabel("Code à six chiffres").fill(code!);
      await dialogue.getByRole("button", { name: "Se connecter", exact: true }).click();
      await expectNavigateur(dialogue.getByText(/^200 points · Valeur/)).toBeVisible();
      await expectNavigateur(dialogue.getByText(/1 point par tranche de .*100.*FCFA/)).toBeVisible();
      await expectNavigateur(dialogue.getByText(/−40 points/)).toBeVisible();
      await expectNavigateur(dialogue.getByText(vente, { exact: false })).toBeVisible();
      await expectNavigateur(dialogue.getByText("Atelier de recette", { exact: true })).toBeVisible();
      expect((await regler(false)).statut).toBe(200);
      await page.reload();
      await entrer();
      await expectNavigateur(dialogue.getByText("200 points conservés", { exact: true })).toBeVisible();
      await expectNavigateur(dialogue.getByText("Atelier de recette", { exact: true })).toHaveCount(0);
      const deconnexion = page.waitForResponse((r) => r.url().endsWith("/compte/deconnexion"));
      await dialogue.getByRole("button", { name: "Se déconnecter" }).click();
      expect((await deconnexion).status()).toBe(200);
      await expectNavigateur(dialogue.getByLabel("Téléphone")).toBeVisible();
      await expectNavigateur(dialogue.getByText(/200 points/)).toHaveCount(0);
    } finally { await navigateur.close(); }
  }, 60_000);
});
