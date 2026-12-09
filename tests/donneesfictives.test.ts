import { afterAll, describe, expect, it } from "vitest";
import { dansOrganisation } from "../src/base.js";
import { provisionnerLieuxGlomari } from "../src/provisionnement.js";
import { peuplerDonneesFictives, type Appel } from "../scripts/donneesfictives.js";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);

describe("données fictives de la démonstration et du serveur d'essai", () => {
  it("se créent sur une organisation provisionnée comme SGC, sans aucun compte", async () => {
    const o = await env.nouvelleOrganisation();
    await provisionnerLieuxGlomari(env.poolAdmin, o.organisationId);
    const requete = async (methode: string, url: string, corps?: object, jeton?: string) => {
      const r = await env.api(methode, url, jeton, corps);
      if (r.statut < 200 || r.statut >= 300) throw new Error(`${methode} ${url} a renvoyé ${r.statut} ${JSON.stringify(r.corps)}`);
      return r.corps;
    };
    const api: Appel = (methode, url, corps) => requete(methode, url, corps, o.jeton);
    const entites = await api<{ id: string; nom: string }[]>("GET", "/entites");
    const lieu = (nom: string) => entites.find((e) => e.nom === nom)!.id;
    const sql = async (texte: string) => (await dansOrganisation(env.poolApp, o.organisationId, (c) => c.query(texte))).rows[0];
    const comptesAvant = await sql("select count(*)::int as n from utilisateurs");

    await peuplerDonneesFictives(api, requete, {
      organisationId: o.organisationId, gta: o.entites.GTA!, glomari: o.entites.GLOMARI!,
      mall: lieu("GLOMARI Mall Douala"), agence: lieu("Agence de Yaoundé"),
    });

    expect(await sql("select count(*)::int as n from utilisateurs")).toEqual(comptesAvant);
    expect(await sql("select string_agg(code, ',' order by code) as codes from produits")).toEqual({ codes: "MIX-DEMO,ROB-DEMO" });
    expect(await sql("select count(*)::int as n from sessions_formation")).toEqual({ n: 2 });
    expect(await sql("select count(*)::int as n from commandes_web")).toEqual({ n: 1 });
    expect(await sql("select count(*)::int as n from campagnes_arrivage")).toEqual({ n: 1 });
    expect(await sql("select count(*)::int as n from documents_vente where type = 'facture'")).toEqual({ n: 1 });
    // La vitrine GTA montre le cours : publié et proposé en boutique.
    const vitrine = await requete("GET", `/boutique/${o.organisationId}?branche=GTA`);
    expect(vitrine).toEqual([expect.objectContaining({ titre: "Premiers pas en e-commerce", prix: 65000 })]);
  });
});
