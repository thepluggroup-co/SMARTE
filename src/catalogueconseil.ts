import type { FastifyInstance } from "fastify";
import type pg from "pg";
import { parBoutique } from "./canalenligne.js";
import { chercherParents } from "./cataloguerecherche.js";

export function enregistrerConseilCatalogue(app: FastifyInstance, pool: pg.Pool) {
  app.get<{ Params: { org: string }; Querystring: { q: string; budget: number } }>("/marketplace/:org/catalogue/v3/conseil", {
    config: { rateLimit: { max: 30, timeWindow: "1 minute" } },
    schema: { querystring: { type: "object", required: ["q", "budget"], properties: {
      q: { type: "string", minLength: 2, maxLength: 160 }, budget: { type: "integer", minimum: 1, maximum: 1000000000 },
    } } },
  }, (req, reply) => {
    reply.header("Cache-Control", "no-store");
    return parBoutique(pool, req.params.org, async (c, b) => {
      const { q, budget } = req.query;
      const { page } = await chercherParents(c, b.branche, { q, prixMax: budget, limite: 8, tri: "prix_asc" });
      return { budget, suggestions: page.map((p) => ({ nom: p.titre, slug: p.slug, sku: p.sku_ids[0], prixTtc: p.prix,
        motif: "Correspondance avec votre recherche et votre budget" })) };
    }, "GLOMARI");
  });
}
