import type { FastifyInstance } from "fastify";
import type pg from "pg";
import { ARTICLE_EN_LIGNE, parBoutique } from "./canalenligne.js";
import { vignetteCatalogue } from "./cataloguepublic.js";
import { offresCatalogue } from "./cataloguerecherche.js";
import { ErreurApi } from "./serveur.js";

const echapper = (texte: string) => texte.replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const slug = /^[a-z0-9][a-z0-9-]{0,119}$/;
type Resolve = (valeur: string) => Promise<string | undefined>;

export function enregistrerFichesIndexables(app: FastifyInstance, pool: pg.Pool, urlPublique: string,
  parDefaut: string | undefined, resoudre: Resolve) {
  app.get<{ Querystring: { apercu?: string; o?: string; organisation?: string } }>("/marketplaces/glomari.html", {
    helmet: {
      contentSecurityPolicy: {
        // La visionneuse décode les textures GLB intégrées à partir d’URL blob locales.
        directives: {
          "img-src": ["'self'", "data:", "blob:"],
          "connect-src": ["'self'", "blob:"],
          "media-src": ["'self'", "blob:"],
        },
      },
    },
  }, (req, reply) => {
    if (req.query.apercu === "1" || req.query.o || req.query.organisation) reply.header("X-Robots-Tag", "noindex");
    return reply.sendFile("marketplaces/glomari.html");
  });

  app.get<{ Params: { slug: string }; Querystring: { o?: string; organisation?: string } }>("/marketplaces/glomari/produits/:slug", {
    config: { rateLimit: { max: 60, timeWindow: "1 minute" } },
  }, async (req, reply) => {
    const valeur = req.query.o || req.query.organisation || parDefaut;
    const org = valeur && await resoudre(valeur);
    if (!org || !slug.test(req.params.slug)) throw new ErreurApi(404, "introuvable");
    const organisationParDefaut = parDefaut ? await resoudre(parDefaut) : undefined;
    return parBoutique(pool, org, async (c, b) => {
      const offres = await offresCatalogue(c, b.branche, { slug: req.params.slug });
      const produit = offres[0];
      if (!produit) throw new ErreurApi(404, "introuvable");
      const nom = echapper(produit.titre);
      const description = echapper(produit.accroche || produit.titre);
      const canonique = new URL(`/marketplaces/glomari/produits/${produit.slug}`, urlPublique);
      if (org !== organisationParDefaut) {
        canonique.searchParams.set("o", org);
        reply.header("X-Robots-Tag", "noindex");
      }
      if (req.params.slug !== produit.slug) return reply.redirect(canonique.href, 308);
      const photo = vignetteCatalogue(org, produit.id, produit.photo, produit.version);
      const lien = `/marketplaces/glomari.html?o=${org}&amp;produit=${produit.id}`;
      const prix = new Intl.NumberFormat("fr-CM").format(produit.prix);
      const bibliographie = JSON.stringify({ "@context": "https://schema.org", "@type": "Product", name: produit.titre,
        sku: produit.code, ...(photo ? { image: new URL(photo, urlPublique).href } : {}),
        offers: { "@type": "Offer", price: produit.prix, priceCurrency: "XAF", url: canonique.href },
      }).replaceAll("<", "\\u003c");
      reply.header("Cache-Control", "no-store").type("text/html; charset=utf-8");
      return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${nom} | GLOMARI</title><meta name="description" content="${description}">
        <meta property="og:title" content="${nom}"><meta property="og:description" content="${description}">
        <link rel="canonical" href="${echapper(canonique.href)}"><link rel="stylesheet" href="/marketplaces/marketplaces.css">
        <script type="application/ld+json">${bibliographie}</script></head>
        <body data-marketplace="glomari"><header class="site-header"><div class="wrap header-inner"><a href="/marketplaces/glomari.html?o=${org}">GLOMARI</a></div></header>
        <main class="wrap section"><h1>${nom}</h1>
        ${photo ? `<img class="detail-image" src="${echapper(photo)}" alt="${nom}" width="500" height="320">` : ""}
        <p>${description}</p><p class="price">${offres.length > 1 ? "À partir de " : ""}${prix} FCFA</p>
        <p><a class="button button-primary" href="${lien}">Consulter la disponibilité et les variantes</a></p></main></body></html>`;
    }, "GLOMARI");
  });

  app.get("/marketplaces/glomari/sitemap.xml", { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } }, async (_req, reply) => {
    const org = parDefaut ? await resoudre(parDefaut) : undefined;
    if (!org) throw new ErreurApi(404, "introuvable");
    return parBoutique(pool, org, async (c, b) => {
      const { rows } = await c.query<{ slug: string }>(
        `select distinct coalesce(f.publication->>'slug', coalesce(p.parent_id, p.id)::text) as slug
         from produits p left join catalogue_skus s on s.produit_id = p.id and s.branche_id = $1 and s.visible
         left join catalogue_fiches f on f.id = s.fiche_id
         where ${ARTICLE_EN_LIGNE} and entite_branche(p.entite_id) = $1 order by slug limit 50000`, [b.branche],
      );
      const fiches = rows.map((p) => `<url><loc>${echapper(new URL(`/marketplaces/glomari/produits/${p.slug}`, urlPublique).href)}</loc></url>`).join("");
      reply.header("Cache-Control", "no-store").type("application/xml; charset=utf-8");
      return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${fiches}</urlset>`;
    }, "GLOMARI");
  });
}
