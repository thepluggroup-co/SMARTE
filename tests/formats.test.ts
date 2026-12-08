import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { environnement } from "./outils.js";

const env = await environnement();
afterAll(env.fermer);

describe("formats des demandes", () => {
  it("lit une demande sans contenu qu'un intermédiaire déclare comme formulaire, au lieu de la refuser", async () => {
    const o = await env.nouvelleOrganisation();
    const r = await env.app.inject({
      method: "POST", url: `/commandes-web/${randomUUID()}/confirmer`,
      headers: { authorization: `Bearer ${o.jeton}`, "content-type": "application/x-www-form-urlencoded" },
    });
    expect([r.statusCode, r.json()]).toEqual([404, { erreur: "introuvable" }]);
  });

  it("lit une demande vide qu'un tunnel transmet par morceaux et sans type", async () => {
    const o = await env.nouvelleOrganisation();
    const r = await env.app.inject({
      method: "POST", url: `/commandes-web/${randomUUID()}/confirmer`,
      headers: { authorization: `Bearer ${o.jeton}`, "transfer-encoding": "chunked" },
    });
    expect([r.statusCode, r.json()]).toEqual([404, { erreur: "introuvable" }]);
  });

  it("refuse toujours un vrai contenu d'un type que le serveur ne lit pas", async () => {
    const o = await env.nouvelleOrganisation();
    const r = await env.app.inject({
      method: "POST", url: `/commandes-web/${randomUUID()}/confirmer`,
      headers: { authorization: `Bearer ${o.jeton}`, "content-type": "application/octet-stream" },
      payload: "abc",
    });
    expect([r.statusCode, r.json()]).toEqual([415, { erreur: "requete_invalide" }]);
  });
});
