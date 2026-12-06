import type { FastifyInstance } from "fastify";
import type pg from "pg";
import { lstat } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { parBoutique } from "./canalenligne.js";
import { criteresComparaison, definitionsCatalogue } from "./catalogueattributs.js";
import { fichierModeleCatalogue } from "./cataloguefiches.js";
import { chercherParents, offresCatalogue, type FiltreCatalogue, type OffreCatalogue } from "./cataloguerecherche.js";
import { relationsPubliees } from "./cataloguerelations.js";
import { taxonomieCatalogue } from "./cataloguetaxonomie.js";
import { ErreurApi } from "./serveur.js";

const base = "/marketplace/:org/catalogue/v3";
const config = { rateLimit: { max: 60, timeWindow: "1 minute" } };
const texte = (maxLength: number) => ({ type: "string", maxLength }) as const;
const uuid = { type: "string", format: "uuid" } as const;
const montant = { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER } as const;
const filtres = { type: "object", properties: {
  q: texte(160), categorie: texte(120), marque: texte(100), usage: texte(120), attribut: texte(1500), prixMin: montant, prixMax: montant,
  lieu: uuid, disponible: { type: "boolean" }, tri: { type: "string", enum: ["pertinence", "prix_asc", "prix_desc", "nom"] },
  limite: { type: "integer", minimum: 1, maximum: 60 }, curseur: { type: "string", maxLength: 800 },
} } as const;
const slugSchema = { type: "string", pattern: "^[a-z0-9][a-z0-9-]{0,119}$" } as const;
const visionneuse = createRequire(import.meta.url).resolve("@google/model-viewer");

export function vignetteCatalogue(org: string, id: string, position: number | null, version: string | null) {
  return position ? `/marketplace/${org}/produits/${id}/photos/${position}?branche=GLOMARI${version ? "&v=" + encodeURIComponent(version) : ""}` : null;
}

function publicSku(org: string, sku: OffreCatalogue) {
  const { id, parent, slug, nom, code, marque, categorie, accroche, prix, unite, dimensions, attributs, garantie, photo, version } = sku;
  return { id, parent, slug, nom, code, marque, categorie, accroche, prixTtc: prix, devise: "XAF", unite, ...(dimensions && { dimensions }), attributs, garantieMois: garantie,
    photo: vignetteCatalogue(org, id, photo, version) };
}

export function enregistrerCataloguePublic(app: FastifyInstance, pool: pg.Pool, dossierMedias?: string) {
  app.get("/marketplaces/dispatch/model-viewer.min.js", (_req, reply) =>
    reply.sendFile(basename(visionneuse), dirname(visionneuse)));

  app.get<{ Params: { org: string; id: string } }>(`${base}/references/:id/modele`, {
    config, schema: { params: { type: "object", required: ["id"], properties: { id: uuid } } },
  }, async (req, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!dossierMedias) throw new ErreurApi(404, "introuvable");
    const media = await parBoutique(pool, req.params.org, async (c, b) => {
      const [sku] = await offresCatalogue(c, b.branche, { ids: [req.params.id] });
      const fichier = sku?.modele_3d;
      if (!fichier || !fichierModeleCatalogue.test(fichier)) throw new ErreurApi(404, "introuvable");
      return { dossier: join(dossierMedias, "modeles-catalogue", b.org), fichier };
    }, "GLOMARI");
    const infos = await lstat(join(media.dossier, media.fichier)).catch(() => null);
    if (!infos?.isFile() || infos.size > 8 * 1024 * 1024) throw new ErreurApi(404, "introuvable");
    return reply.type("model/gltf-binary").sendFile(media.fichier, media.dossier, { cacheControl: false });
  });

  app.get<{ Params: { org: string }; Querystring: { parent?: string } }>(`${base}/taxonomie`, {
    config, schema: { querystring: { type: "object", properties: { parent: texte(120) } } },
  }, (req, reply) => {
    reply.header("Cache-Control", "no-store");
    return parBoutique(pool, req.params.org, async (c, b) => {
      const taxonomie = (await taxonomieCatalogue(c, b.branche)).filter((x) => x.actif !== false);
      const { rows: erp } = await c.query(
        "select id, nom, parent_id as parent from categories_articles where branche_id = $1 and actif order by nom", [b.branche],
      );
      const noeuds = [
        ...taxonomie.map(({ code, parent, nom, rang }) => ({ id: code, code, slug: code.toLowerCase(), nom, parentId: parent, rang })),
        ...erp.map(({ id, nom, parent }) => ({ id, code: id, slug: id, nom, parentId: parent, rang: parent ? 2 : 1, heritee: true })),
      ];
      return { noeuds: req.query.parent === undefined ? noeuds : noeuds.filter((n) => n.parentId === req.query.parent) };
    }, "GLOMARI");
  });

  app.get<{ Params: { org: string }; Querystring: FiltreCatalogue }>(`${base}/produits`, {
    config, schema: { querystring: filtres },
  }, (req, reply) => {
    reply.header("Cache-Control", "no-store");
    return parBoutique(pool, req.params.org, async (c, b) => {
      const { page, curseurSuivant } = await chercherParents(c, b.branche, req.query);
      const produits = page.map((p) => ({ id: p.parent, slug: p.slug, nom: p.titre, marque: p.marque, categorie: p.categorie,
        prixMinTtc: p.prix, devise: "XAF", skuIds: p.sku_ids, photo: vignetteCatalogue(b.org, p.id_photo, p.photo, p.version),
        // Contenu des cartes de la vitrine (specs/011) : null sans donnée, jamais inventé.
        univers: p.univers, accroche: p.accroche, avis: p.avis }));
      return { produits, curseurSuivant };
    }, "GLOMARI");
  });

  app.get<{ Params: { org: string; slug: string } }>(`${base}/produits/:slug`, {
    config, schema: { params: { type: "object", properties: { slug: slugSchema }, required: ["slug"] } },
  }, (req, reply) => {
    reply.header("Cache-Control", "no-store");
    return parBoutique(pool, req.params.org, async (c, b) => {
      const offres = await offresCatalogue(c, b.branche, { slug: req.params.slug });
      const premiere = offres[0];
      if (!premiere) throw new ErreurApi(404, "introuvable");
      return {
        id: premiere.parent, slug: premiere.slug, nom: premiere.titre, description: premiere.accroche,
        categorie: premiere.categorie, variantes: offres.map((v) => ({
          ...publicSku(b.org, v),
          photos: v.photos?.map(({ position, version }) => vignetteCatalogue(b.org, v.id, position, version)) ?? [],
          ...(v.type_colis && { emballage: v.type_colis }),
          ...(dossierMedias && v.modele_3d && fichierModeleCatalogue.test(v.modele_3d) && {
            modele3d: `/marketplace/${b.org}/catalogue/v3/references/${v.id}/modele`,
          }),
        })),
        recommandations: await relationsPubliees(c, b.branche, premiere.parent, offres),
      };
    }, "GLOMARI");
  });

  app.post<{ Params: { org: string }; Body: { skuIds: string[]; comparaison?: boolean } }>(`${base}/references`, {
    config, schema: { body: { type: "object", required: ["skuIds"], properties: {
      skuIds: { type: "array", minItems: 1, maxItems: 50, uniqueItems: true, items: uuid }, comparaison: { type: "boolean" },
    } } },
  }, (req, reply) => {
    reply.header("Cache-Control", "no-store");
    return parBoutique(pool, req.params.org, async (c, b) => {
      const ids = [...new Set(req.body.skuIds.map((id) => id.toLowerCase()))];
      const offres = await offresCatalogue(c, b.branche, { ids });
      const definitions = req.body.comparaison ? await definitionsCatalogue(c, b.branche) : [];
      const references = offres.map((v) => ({ ...publicSku(b.org, v),
        ...(req.body.comparaison && { comparaison: criteresComparaison(v, definitions) }) }));
      const presentes = new Set(references.map((r) => r.id));
      return { references, indisponibles: ids.filter((id) => !presentes.has(id)) };
    }, "GLOMARI");
  });

  app.get<{ Params: { org: string }; Querystring: { q: string; limite?: number } }>(`${base}/suggestions`, {
    config, schema: { querystring: { type: "object", required: ["q"], properties: {
      q: { ...texte(160), minLength: 2 }, limite: { type: "integer", minimum: 1, maximum: 10 },
    } } },
  }, (req, reply) => {
    reply.header("Cache-Control", "no-store");
    return parBoutique(pool, req.params.org, async (c, b) => {
      const r = await chercherParents(c, b.branche, { q: req.query.q, limite: req.query.limite ?? 5 });
      return { suggestions: r.page.map((p) => ({ id: p.parent, slug: p.slug, nom: p.titre })) };
    }, "GLOMARI");
  });
}
