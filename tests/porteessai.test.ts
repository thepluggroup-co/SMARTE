import { createHash, createHmac, randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { provisionnerOrganisation, STRUCTURE_SGC } from "../src/provisionnement.js";
import { environnement, MOT_DE_PASSE, OPTIONS } from "./outils.js";

const IDENTIFIANT = "identifiant-de-test-assez-long";
const env = await environnement({ essai: true, porteEssai: IDENTIFIANT });
const libre = await environnement();
afterAll(async () => { await env.fermer(); await libre.fermer(); });

let adresses = 0;
const nouvelleAdresse = () => `10.0.0.${++adresses}`;
const HTML = { accept: "text/html,application/xhtml+xml" };

const entrer = (identifiant: string, retour = "/", remoteAddress = nouvelleAdresse()) =>
  env.app.inject({
    method: "POST", url: "/porte-essai", remoteAddress,
    headers: { "content-type": "application/x-www-form-urlencoded" },
    payload: new URLSearchParams({ identifiant, retour }).toString(),
  });
const cookieDeLaPorte = async () => String((await entrer(IDENTIFIANT)).headers["set-cookie"]).split(";")[0]!;
const cookieSigne = (expiration: number, identifiant = IDENTIFIANT) => {
  const empreinte = createHash("sha256").update(identifiant).digest("hex");
  return `smarte_essai=${expiration}.${createHmac("sha256", OPTIONS.cleSecrets).update(`porte-essai:${expiration}:${empreinte}`).digest("hex")}`;
};
const maintenant = () => Math.floor(Date.now() / 1000);

describe("porte d'essai", () => {
  it("n'existe pas sans identifiant commun : rien n'est filtré", async () => {
    expect((await libre.app.inject({ url: "/", headers: HTML })).statusCode).toBe(200);
    expect((await libre.api("GET", "/entites")).corps).toEqual({ erreur: "non_authentifie" });
    expect((await libre.app.inject({ url: "/porte-essai" })).statusCode).toBe(404);
  });

  it("sans cookie, renvoie une page vers la porte et refuse tout appel", async () => {
    const page = await env.app.inject({ url: "/caisse?lieu=1", headers: HTML });
    expect(page.statusCode).toBe(303);
    expect(page.headers.location).toBe(`/porte-essai?retour=${encodeURIComponent("/caisse?lieu=1")}`);
    for (const [methode, url] of [["GET", "/app.js"], ["GET", "/entites"], ["POST", "/connexion"]] as const) {
      const r = await env.app.inject({ method: methode, url, ...(methode === "POST" ? { payload: {} } : {}) });
      expect([url, r.statusCode, r.json()]).toEqual([url, 401, { erreur: "porte_essai" }]);
    }
  });

  it("laisse passer la porte, la surveillance, l'application installable et les avis signés des prestataires", async () => {
    expect((await env.app.inject({ url: "/sante" })).json()).toEqual({ statut: "ok" });
    expect((await env.app.inject({ url: "/manifest.json" })).statusCode).toBe(200);
    expect((await env.app.inject({ url: "/icone.svg" })).statusCode).toBe(200);
    expect((await env.app.inject({ url: "/robots.txt" })).body).toBe("User-agent: *\nDisallow: /\n");
    const porte = await env.app.inject({ url: "/porte-essai?retour=%2Fcaisse" });
    expect(porte.statusCode).toBe(200);
    expect(porte.body).toContain("Identifiant d'accès");
    expect(porte.body).toContain('name="retour" value="/caisse"');
    const avis = await env.app.inject({ method: "POST", url: `/paiements/avis/factice/${randomUUID()}`, headers: { "content-type": "application/json" }, payload: "{}" });
    expect(avis.json()?.erreur).not.toBe("porte_essai");
    // L'exemption porte sur la route des avis, pas sur un chemin qui commencerait de la même façon.
    const detour = await env.app.inject({ url: "/paiements/avis/factice/x/../../../app.js" });
    expect(detour.statusCode).not.toBe(200);
  });

  it("refuse un identifiant faux, et dépose un cookie protégé pour le bon", async () => {
    const faux = await entrer("pas-le-bon-identifiant-du-tout");
    expect(faux.statusCode).toBe(401);
    expect(faux.body).toContain("Identifiant incorrect.");
    expect(faux.headers["set-cookie"]).toBeUndefined();

    const juste = await entrer(IDENTIFIANT);
    expect(juste.statusCode).toBe(303);
    expect(juste.headers.location).toBe("/");
    const cookie = String(juste.headers["set-cookie"]);
    expect(cookie).toMatch(/^smarte_essai=[0-9]+\.[0-9a-f]{64}; /);
    for (const attribut of ["Path=/", "HttpOnly", "Secure", "SameSite=Lax", "Max-Age=2592000"]) expect(cookie).toContain(attribut);
  });

  it("ne renvoie qu'à une adresse de ce site après l'entrée", async () => {
    for (const [retour, attendu] of [
      ["/caisse?x=1", "/caisse?x=1"], ["//exemple.com", "/"], ["https://exemple.com", "/"], ["/\\exemple.com", "/"], ["", "/"],
    ]) {
      expect([retour, (await entrer(IDENTIFIANT, retour)).headers.location]).toEqual([retour, attendu]);
    }
  });

  it("avec le cookie, l'application et l'API répondent, jeton compris", async () => {
    const cookie = await cookieDeLaPorte();
    const accueil = await env.app.inject({ url: "/", headers: { ...HTML, cookie } });
    expect(accueil.statusCode).toBe(200);
    expect(accueil.body).toContain('<div id="app"></div>');

    const slug = `org-${randomUUID().slice(0, 8)}`;
    await provisionnerOrganisation(env.poolAdmin, {
      slug, nom: slug, racine: STRUCTURE_SGC, admin: { email: `admin@${slug}.test`, nom: "Admin", motDePasse: MOT_DE_PASSE },
    });
    const connexion = await env.app.inject({
      method: "POST", url: "/connexion", headers: { cookie }, payload: { organisation: slug, email: `admin@${slug}.test`, motDePasse: MOT_DE_PASSE },
    });
    expect(connexion.statusCode).toBe(200);
    const entites = await env.app.inject({ url: "/entites", headers: { cookie, authorization: `Bearer ${connexion.json().jeton}` } });
    expect(entites.statusCode).toBe(200);
    expect(entites.json().map((e: { code: string }) => e.code)).toContain("GLOMARI");
  });

  it("refuse un cookie expiré, modifié ou signé pour un autre identifiant", async () => {
    const appel = (cookie: string) => env.app.inject({ url: "/entites", headers: { cookie } });
    expect((await appel(cookieSigne(maintenant() + 3600))).json()).toEqual({ erreur: "non_authentifie" });
    expect((await appel(cookieSigne(maintenant() - 10))).json()).toEqual({ erreur: "porte_essai" });
    const modifie = cookieSigne(maintenant() + 3600).replace(/.$/, (c) => (c === "0" ? "1" : "0"));
    expect((await appel(modifie)).json()).toEqual({ erreur: "porte_essai" });
    expect((await appel(cookieSigne(maintenant() + 3600, "un-autre-identifiant-commun"))).json()).toEqual({ erreur: "porte_essai" });
    expect((await appel("smarte_essai=n-importe-quoi")).json()).toEqual({ erreur: "porte_essai" });
  });

  it("limite les essais à dix par minute et par adresse", async () => {
    const adresse = nouvelleAdresse();
    for (let i = 0; i < 10; i++) expect((await entrer(`faux-identifiant-numero-${i}`, "/", adresse)).statusCode).toBe(401);
    const bloque = await entrer(IDENTIFIANT, "/", adresse);
    expect(bloque.statusCode).toBe(429);
    expect(bloque.body).toContain("Trop d'essais. Réessayez dans une minute.");
    expect(bloque.headers["set-cookie"]).toBeUndefined();
    expect((await entrer(IDENTIFIANT)).statusCode).toBe(303);
  });

  it("demande aux moteurs de recherche de ne rien indexer", async () => {
    expect((await env.app.inject({ url: "/sante" })).headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect((await env.app.inject({ url: "/entites" })).headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect((await libre.app.inject({ url: "/sante" })).headers["x-robots-tag"]).toBeUndefined();
  });
});
