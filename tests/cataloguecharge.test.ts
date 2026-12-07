import { afterAll, expect, it } from "vitest";
import { dansOrganisation } from "../src/base.js";
import { ajouterArticlesFictifs, PALIERS_CHARGE, percentile } from "../scripts/cataloguecharge.js";
import { boutique } from "./canaloutils.js";
import { environnement } from "./outils.js";

it.runIf(process.env.SMARTE_CATALOGUE_CHARGE === "1")("mesure la recherche sur quatre catalogues fictifs", async () => {
  const env = await environnement();
  onFermer = env.fermer;
  const b = await boutique(env);
  let debut = 1;
  for (const fin of PALIERS_CHARGE) {
    for (let i = debut; i <= fin; i += 5000) {
      await dansOrganisation(env.poolApp, b.org, (c) => ajouterArticlesFictifs(c, b.G, i, Math.min(fin, i + 4999)));
    }
    debut = fin + 1;
    const mesures: number[] = [];
    let octets = 0;
    const base = `/marketplace/${b.org}/catalogue/v3/produits`;
    let froid = 0;
    for (const filtre of ["?q=ventilateur+rechargeable&tri=prix_asc", "", "?q=absentzzxxmm", "?tri=prix_desc", "?q=ordinateur+etudiant"]) {
      const t = performance.now();
      const r = await env.api("GET", base + filtre);
      mesures.push(performance.now() - t);
      if (mesures.length === 1) froid = mesures[0]!;
      expect(r.statut).toBe(200);
      expect(r.corps.produits.length).toBeLessThanOrEqual(24);
      octets = Math.max(octets, Buffer.byteLength(JSON.stringify(r.corps)));
      if (r.corps.curseurSuivant) {
        const page = await env.api("GET", base + filtre + (filtre ? "&" : "?") + "curseur=" + encodeURIComponent(r.corps.curseurSuivant));
        expect(page.statut).toBe(200);
        expect(page.corps.produits.some((p: { id: string }) => r.corps.produits.some((a: { id: string }) => a.id === p.id))).toBe(false);
      }
    }
    console.log(JSON.stringify({ parents: fin, premierMs: Math.round(froid), p50Ms: percentile(mesures, 0.5),
      p95Ms: percentile(mesures, 0.95), reponseMaxOctets: octets }));
  }
}, 600_000);

let onFermer: (() => Promise<void>) | undefined;
afterAll(async () => { await onFermer?.(); });
