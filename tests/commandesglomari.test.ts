import { randomBytes, randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { creerServeur } from "../src/serveur.js";
import { boutique, corpsCommande, suivre } from "./canaloutils.js";
import { environnement, OPTIONS } from "./outils.js";

describe("Transmission des commandes GLOMARI", () => {
  let env: Awaited<ReturnType<typeof environnement>>;
  let b: Awaited<ReturnType<typeof boutique>>;
  let service: FastifyInstance;
  const jeton = randomBytes(32).toString("hex");

  beforeEach(async () => {
    env = await environnement();
    b = await boutique(env);
    service = await creerServeur(env.poolApp, { ...OPTIONS, glomari: { organisationId: b.org, jeton } });
  });

  afterEach(async () => {
    await service?.close();
    await env?.fermer();
  });

  const transmettre = (payload: object, token = jeton, org = b.org) =>
    service.inject({ method: "POST", url: "/marketplace/" + org + "/commandes", payload, headers: { authorization: "Bearer " + token } });

  const panier = (produitId: string, prix = 1000) => ({
    ...corpsCommande(b, [{ produitId, quantite: 1, totalAttenduTtc: prix }]),
    glomari: { version: 1, devise: "XAF", reference: randomUUID(), totalAttenduTtc: prix + 1000 },
  });

  it("retourne le même reçu après deux transmissions concurrentes et refuse une référence réutilisée", async () => {
    const produitId = await b.article("GL-1", 1000, 0, 1);
    const corps = panier(produitId);
    const doubles = await Promise.all([transmettre(corps), transmettre(corps)]);
    expect(doubles.map((r) => r.statusCode)).toEqual([201, 201]);
    const recu = doubles[0]!.json();
    expect(doubles[1]!.json()).toEqual(recu);
    expect(recu.total_ttc).toBe(2000);
    expect(await b.dispo(produitId)).toBe(0);
    expect((await b.sql("select * from reservations_stock where produit_id = $1", [produitId])).rowCount).toBe(1);
    expect((await suivre(env, b.org, recu)).corps.statut).toBe("reservee");
    expect((await transmettre({ ...corps, nomClient: "Autre client" })).json().erreur).toBe("reference_glomari_en_conflit");
    expect((await transmettre(corps, "sans-acces")).statusCode).toBe(403);
    expect((await transmettre(corps, jeton, randomUUID())).statusCode).toBe(403);
  });

  it("calcule un devis en XAF puis refuse un prix obsolète sans consommer de stock", async () => {
    const produitId = await b.article("GL-2", 1200, 0, 1);
    const corps = panier(produitId, 1000);
    const devis = await transmettre({ ...corps, glomari: { version: 1, devise: "XAF", devis: true } });
    expect(devis.statusCode).toBe(200);
    expect(devis.json()).toMatchObject({ devise: "XAF", total_ttc: 2200 });
    const refuse = await transmettre(corps);
    expect(refuse.statusCode).toBe(409);
    expect(refuse.json().erreur).toBe("prix_modifie");
    expect(await b.dispo(produitId)).toBe(1);
    expect((await b.sql("select * from commandes_web")).rowCount).toBe(0);
  });

  it("ne réserve la dernière unité qu'une fois et la libère après annulation", async () => {
    const produitId = await b.article("GL-3", 1000, 0, 1);
    const commandes = await Promise.all([transmettre(panier(produitId)), transmettre(panier(produitId))]);
    expect(commandes.map((r) => r.statusCode).sort()).toEqual([201, 409]);
    const [commande] = (await b.sql("select id from commandes_web")).rows;
    const recu = commandes.find((r) => r.statusCode === 201)!.json();
    expect((await b.api("POST", "/commandes-web/" + commande.id + "/annuler", { motif: "Annulation de test" })).statut).toBe(200);
    expect((await suivre(env, b.org, recu)).corps.statut).toBe("annulee");
    expect(await b.dispo(produitId)).toBe(1);
  });

  it("convertit une réservation de retrait en une seule facture et une seule sortie physique", async () => {
    const produitId = await b.article("GL-4", 1000, 0, 2);
    expect((await b.api("PATCH", "/entites/" + b.G + "/identite", { raisonSociale: "GLOMARI Démo", niu: "TEST123" })).statut).toBe(200);
    const caisse = await b.api("POST", "/portefeuilles", { entiteId: b.G, nom: "Caisse test", type: "especes", soldeInitial: 0 });
    expect(caisse.statut).toBe(201);
    expect((await b.api("PUT", "/portefeuilles/defauts", { entiteId: b.G, moyen: "especes", portefeuilleId: caisse.corps.id })).statut).toBe(200);
    const { zoneId: _, adresse: __, ...corps } = panier(produitId);
    const r = await transmettre({ ...corps, modeLivraison: "retrait_magasin", glomari: { ...corps.glomari, totalAttenduTtc: 1000 } });
    expect(r.statusCode).toBe(201);
    const recu = r.json();
    const commandes = await b.api("GET", "/commandes-web?reference=" + recu.reference_glomari);
    expect(commandes.corps).toHaveLength(1);
    const id = commandes.corps[0].id;
    expect(await b.dispo(produitId)).toBe(1);
    const chemin = "/commandes-web/" + id + "/remettre";
    expect((await b.api("POST", chemin, { montant: 999 })).statut).toBe(409);
    const remises = await Promise.all([b.api("POST", chemin, { montant: 1000 }), b.api("POST", chemin, { montant: 1000 })]);
    expect(remises.map((remise) => remise.statut)).toEqual([200, 200]);
    expect(remises[1]!.corps).toEqual(remises[0]!.corps);
    expect(await b.dispo(produitId)).toBe(1);
    expect((await b.sql("select * from mouvements_stock where produit_id = $1 and type = 'vente'", [produitId])).rowCount).toBe(1);
    // Encaissée et remise au comptoir : la commande est livrée.
    expect((await suivre(env, b.org, recu)).corps.statut).toBe("livree");
  });

  it("enregistre depuis la vitrine, garde le même suivi sur rejeu et permet d’encaisser au retrait", async () => {
    const produitId = await b.article("VITRINE", 1200, 0, 1);
    await b.api("PATCH", `/entites/${b.G}/identite`, { raisonSociale: "GLOMARI Démo", niu: "TEST123" });
    const caisse = await b.api("POST", "/portefeuilles", { entiteId: b.G, nom: "Caisse vitrine", type: "especes", soldeInitial: 0 });
    expect((await b.api("PUT", "/portefeuilles/defauts", { entiteId: b.G, moyen: "especes", portefeuilleId: caisse.corps.id })).statut).toBe(200);
    const { zoneId: _, adresse: __, ...corps } = panier(produitId, 1200);
    const retrait = { ...corps, modeLivraison: "retrait_magasin", glomari: { ...corps.glomari, totalAttenduTtc: 1200 } };
    const envoyer = (payload: object) => service.inject({ method: "POST", url: `/marketplace/${b.org}/vitrine/commandes`, payload });
    const devis = await envoyer({ ...retrait, glomari: { version: 1, devise: "XAF", devis: true } });
    expect(devis.statusCode).toBe(200);
    expect(devis.json().total_ttc).toBe(1200);
    expect(await b.dispo(produitId)).toBe(1);
    expect((await envoyer({ ...retrait, glomari: { ...retrait.glomari, totalAttenduTtc: 999 } })).json().erreur).toBe("prix_modifie");
    const confirmations = await Promise.all([envoyer(retrait), envoyer(retrait)]);
    expect(confirmations.map((r) => r.statusCode)).toEqual([201, 201]);
    const recu = confirmations[0]!.json();
    expect(confirmations[1]!.json()).toEqual(recu);
    expect(await b.dispo(produitId)).toBe(0);
    const { rows: [commande] } = await b.sql("select id, reference_glomari, reference_vitrine from commandes_web");
    expect(commande).toMatchObject({ reference_glomari: null, reference_vitrine: retrait.glomari.reference });
    expect((await b.api("GET", `/commandes-web/${commande.id}`)).corps.depuis_vitrine).toBe(true);
    expect((await b.api("POST", `/commandes-web/${commande.id}/confirmer`)).corps.erreur).toBe("remise_en_magasin_requise");
    expect((await b.api("POST", `/commandes-web/${commande.id}/remettre`, { montant: 1200 })).statut).toBe(200);
    expect((await suivre(env, b.org, recu)).corps.statut).toBe("livree");
    expect((await envoyer({ ...retrait, nomClient: "Autre client" })).json().erreur).toBe("reference_glomari_en_conflit");
  });
});
