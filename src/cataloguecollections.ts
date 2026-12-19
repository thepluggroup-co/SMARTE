import type { FastifyInstance } from "fastify";
import type pg from "pg";
import { publierEvenement, type Client } from "./base.js";
import { parBoutique } from "./canalenligne.js";
import { autoriserCatalogue } from "./catalogueacces.js";
import { composantsPublies, type ComposantPack } from "./cataloguepacks.js";
import { dateCatalogue } from "./cataloguepreuves.js";
import { taxonomieCatalogue } from "./cataloguetaxonomie.js";
import { ErreurApi, type Outils } from "./serveur.js";

const typesPublics = ["collection", "pack", "world", "explore", "passerelle"] as const;
const types = [...typesPublics, "avantage"] as const;
const naturesAvantage = ["avantage", "niveau", "parrainage", "rappel"] as const;
type Type = typeof types[number];
type Point = { sku: string; libelle: string; x: number; y: number };
type Contenu = {
  titre: string; slug: string; type: Type; description?: string; budget?: number; cours?: string;
  univers?: string; famille?: string; debut?: string; fin?: string;
  points?: Point[];
  avantage?: { nature: typeof naturesAvantage[number]; seuilPoints: number; referenceValidation: string };
  composants?: ComposantPack[];
  /** Pack : ce qu'il faut prévoir (prise, place, abonnement…). Passerelle : compétence visée et pack GLOMARI associé. */
  contraintes?: string[]; competence?: string; cible?: string;
  media?: { url: string; source: string; expireLe?: string; sousTitres?: string; alt: string };
};
type Ligne = { id: string; revision: number; etat: string; donnees: Contenu; publication: Contenu | null };
const uuid = { type: "string", format: "uuid" } as const;
const slug = { type: "string", pattern: "^[a-z0-9][a-z0-9-]{0,119}$" } as const;
const texte = (maxLength: number) => ({ type: "string", minLength: 1, maxLength }) as const;
const position = { type: "number", minimum: 0, maximum: 100 } as const;
const codeUnivers = { type: "string", pattern: "^[A-Z]{3}$" } as const;
const proprietes = {
  titre: texte(200), slug, description: texte(2500), type: { type: "string", enum: types },
  univers: codeUnivers, famille: texte(120), debut: texte(10), fin: texte(10),
  points: { type: "array", maxItems: 12, items: { type: "object", required: ["sku", "libelle", "x", "y"], properties: {
    sku: uuid, libelle: texte(100), x: position, y: position,
  } } },
  budget: { type: "integer", minimum: 1, maximum: 1000000000 }, cours: uuid,
  avantage: { type: "object", required: ["nature", "seuilPoints", "referenceValidation"], properties: {
    nature: { type: "string", enum: naturesAvantage }, seuilPoints: { type: "integer", minimum: 0, maximum: Number.MAX_SAFE_INTEGER },
    referenceValidation: texte(500),
  } },
  composants: { type: "array", maxItems: 12, items: { type: "object", required: ["sku", "quantite"], properties: {
    sku: uuid, quantite: { type: "integer", minimum: 1, maximum: 100 }, essentiel: { type: "boolean" },
    alternatives: { type: "array", maxItems: 3, uniqueItems: true, items: uuid },
  } } },
  contraintes: { type: "array", maxItems: 6, items: texte(200) }, competence: texte(200), cible: slug,
  media: { type: "object", required: ["url", "source", "alt"], properties: {
    url: texte(500), source: texte(500), alt: texte(300), expireLe: texte(10), sousTitres: texte(500),
  } },
};
const schema = { type: "object", required: ["slug", "titre", "type"], properties: proprietes } as const;
const config = { rateLimit: { max: 60, timeWindow: "1 minute" } };
const baseAdmin = "/catalogue-intelligence/contenus";
const basePublic = "/marketplace/:org/catalogue/v3";

const cheminMedia = (s: string) => /^\/(?:medias|marketplaces\/images)\/[a-z0-9][a-z0-9/_.-]*$/i.test(s) && !s.includes("..");
const video = (url: string) => /\.(mp4|webm)$/i.test(url);
const image = (url: string) => /\.(avif|jpe?g|png|webp)$/i.test(url);
const sousTitresValides = (url: string) => cheminMedia(url) && /\.vtt$/i.test(url);
const coursGta = `c.en_boutique and c.publie and exists (select 1 from entites e
  where e.id = entite_branche(c.entite_id) and e.code = 'GTA' and e.domaine = 'formation' and e.actif)`;
const periodePublique = `publication is not null
  and coalesce(publication->>'debut', jour) <= jour and coalesce(publication->>'fin', jour) >= jour
  and (type = 'world' or coalesce(publication#>>'{media,expireLe}', jour) >= jour)`;

async function verifierContenu(c: Client, branche: string, d: Contenu) {
  if ((d.type === "pack" && (!d.budget || !d.composants?.length)) || (d.type === "passerelle" && !d.cours)) {
    throw new ErreurApi(400, "donnees_invalides");
  }
  if ((d.contraintes && (d.type !== "pack" || d.contraintes.some((x) => !x.trim())))
    || ((d.competence !== undefined || d.cible) && d.type !== "passerelle") || d.competence?.trim() === "") {
    throw new ErreurApi(400, "donnees_invalides");
  }
  if (d.cible && !(await c.query(
    "select 1 from catalogue_contenus where branche_id = $1 and slug = $2 and type = 'pack' and publication is not null", [branche, d.cible],
  )).rowCount) throw new ErreurApi(409, "catalogue_preuves");
  if (d.cours && !(await c.query(`select 1 from cours c where c.id = $1 and ${coursGta}`, [d.cours])).rowCount) {
    throw new ErreurApi(409, "catalogue_preuves");
  }
  if ((d.debut && !dateCatalogue(d.debut)) || (d.fin && !dateCatalogue(d.fin)) || (d.debut && d.fin && d.debut > d.fin)) {
    throw new ErreurApi(400, "donnees_invalides");
  }
  if (d.type === "avantage") {
    if (!d.avantage?.referenceValidation.trim() || !d.description?.trim()) throw new ErreurApi(409, "catalogue_preuves");
    if (d.cours || d.points?.length || d.composants?.length || d.media) throw new ErreurApi(400, "donnees_invalides");
    return;
  }
  if (d.avantage) throw new ErreurApi(400, "donnees_invalides");
  if (d.univers || d.famille) {
    const taxonomie = (await taxonomieCatalogue(c, branche)).filter((n) => n.actif !== false);
    if (!taxonomie.some((n) => n.code === d.univers && n.rang === 1)
      || (d.famille && !taxonomie.some((n) => n.code === d.famille && n.parent === d.univers && n.rang === 2))) {
      throw new ErreurApi(400, "donnees_invalides");
    }
  }
  if (d.type === "explore" && !d.media && !d.description?.trim()) throw new ErreurApi(409, "catalogue_preuves");
  if (d.media && (!cheminMedia(d.media.url) || (!image(d.media.url) && (d.type !== "explore" || !video(d.media.url)))
    || (d.media.sousTitres && !sousTitresValides(d.media.sousTitres))
    || (d.media.expireLe && !dateCatalogue(d.media.expireLe)) || !d.media.alt.trim() || !d.media.source.trim())) {
    throw new ErreurApi(400, "donnees_invalides");
  }
  if (d.media && video(d.media.url) && !d.media.sousTitres) throw new ErreurApi(409, "catalogue_preuves");
  const composants = d.composants ?? [];
  const skus = new Set(composants.map((p) => p.sku.toLowerCase()));
  if (skus.size !== composants.length || d.points?.some((p) => d.type !== "world" || !p.libelle.trim() || !skus.has(p.sku.toLowerCase()))) {
    throw new ErreurApi(400, "donnees_invalides");
  }
  if ((await composantsPublies(c, branche, composants)).some((p) => "indisponible" in p)) throw new ErreurApi(409, "catalogue_preuves");
}

function mediaPublic(d: Contenu, jour: string) {
  const m = d.media;
  if (!m || (m.expireLe && m.expireLe < jour) || !cheminMedia(m.url)) return undefined;
  if (image(m.url)) return { url: m.url, alt: m.alt };
  if (d.type === "explore" && video(m.url) && m.sousTitres && sousTitresValides(m.sousTitres)) {
    return { url: m.url, alt: m.alt, sousTitres: m.sousTitres };
  }
  return undefined;
}

/** Pack visé par une passerelle, seulement s'il est publié et dans sa période. */
async function packPublie(c: Client, branche: string, slug: string) {
  const { rows: [p] } = await c.query<{ slug: string; titre: string }>(
    `select slug, publication->>'titre' as titre from catalogue_contenus
     cross join (select (now() at time zone 'Africa/Douala')::date::text as jour) date_locale
     where slug = $1 and branche_id = $2 and type = 'pack' and ${periodePublique}`, [slug, branche],
  );
  return p ?? null;
}

export function enregistrerContenusCatalogue(app: FastifyInstance, pool: pg.Pool, outils: Outils) {
  const { protege } = outils;
  app.get(baseAdmin, (req) => protege(req, async (ctx) => {
    const branche = await autoriserCatalogue(ctx, outils, "marketing.gerer");
    const { rows } = await ctx.client.query<Ligne>(
      "select id, revision, etat, donnees, publication from catalogue_contenus where branche_id = $1 order by maj_le desc, id limit 100", [branche],
    );
    return { contenus: rows };
  }));

  app.post<{ Body: Contenu }>(baseAdmin, { schema: { body: schema } }, async (req, reply) => {
    const contenu = await protege(req, async (ctx) => {
      const branche = await autoriserCatalogue(ctx, outils, "marketing.gerer");
      const d = req.body;
      const { rows: [r] } = await ctx.client.query<Ligne>(
        `insert into catalogue_contenus (organisation_id, branche_id, auteur_id, slug, type, donnees)
        values (org_courante(), $1, $2, $3, $4, $5) returning id, revision, etat, donnees`,
        [branche, ctx.utilisateurId, d.slug, d.type, d],
      );
      await publierEvenement(ctx.client, "catalogue.contenu_cree", { id: r!.id, branche });
      return r;
    });
    return reply.code(201).send(contenu);
  });

  app.patch<{ Params: { id: string }; Body: Contenu & { revision: number } }>(`${baseAdmin}/:id`, {
    schema: {
      params: { type: "object", required: ["id"], properties: { id: uuid } },
      body: { ...schema, required: [...schema.required, "revision"], properties: { ...proprietes, revision: { type: "integer", minimum: 1 } } },
    },
  }, (req) => protege(req, async (ctx) => {
    const branche = await autoriserCatalogue(ctx, outils, "marketing.gerer");
    const { revision, ...d } = req.body;
    const { rows: [r] } = await ctx.client.query<Ligne>(
      `update catalogue_contenus set donnees = $4, etat = 'brouillon', revision = revision + 1, maj_le = now()
       where id = $1 and branche_id = $2 and revision = $3 and slug = $5 and type = $6 and etat <> 'archive'
       returning id, revision, etat, donnees`, [req.params.id, branche, revision, d, d.slug, d.type],
    );
    if (!r) throw new ErreurApi(409, "catalogue_revision");
    await publierEvenement(ctx.client, "catalogue.contenu_modifie", { id: r.id, branche });
    return r;
  }));

  app.post<{ Params: { id: string }; Body: { action: "approuver" | "publier" | "archiver"; revision: number } }>(`${baseAdmin}/:id/transitions`, {
    schema: {
      params: { type: "object", required: ["id"], properties: { id: uuid } },
      body: { type: "object", required: ["action", "revision"], properties: {
        action: { type: "string", enum: ["approuver", "publier", "archiver"] }, revision: { type: "integer", minimum: 1 },
      } },
    },
  }, (req) => protege(req, async (ctx) => {
    const branche = await autoriserCatalogue(ctx, outils, "marketing.gerer");
    const c = ctx.client;
    const { rows: [r] } = await c.query<Ligne>(
      "select id, revision, etat, donnees, publication from catalogue_contenus where id = $1 and branche_id = $2 for update",
      [req.params.id, branche],
    );
    if (!r) throw new ErreurApi(404, "introuvable");
    const { action, revision } = req.body;
    const autorise = action === "archiver" ? r.etat !== "archive" : r.etat === (action === "publier" ? "approuve" : "brouillon");
    if (!autorise || revision !== r.revision) throw new ErreurApi(409, "catalogue_revision");
    if (action !== "archiver") await verifierContenu(c, branche, r.donnees);
    const etat = action === "approuver" ? "approuve" : action === "publier" ? "publie" : "archive";
    const publication = action === "publier" ? r.donnees : action === "archiver" ? null : r.publication;
    await c.query("update catalogue_contenus set etat = $2, publication = $3, revision = revision + 1, maj_le = now() where id = $1",
      [r.id, etat, publication]);
    await publierEvenement(c, "catalogue.contenu_transition", { id: r.id, branche, action });
    return { id: r.id, revision: revision + 1, etat };
  }));

  app.get<{ Params: { org: string; slug: string } }>(`${basePublic}/collections/:slug`, { config }, (req, reply) => {
    reply.header("Cache-Control", "no-store");
    return parBoutique(pool, req.params.org, async (c, b) => {
    const { rows: [r] } = await c.query<{ publication: Contenu; jour: string }>(
      `select publication, jour from catalogue_contenus
       cross join (select (now() at time zone 'Africa/Douala')::date::text as jour) date_locale
       where slug = $1 and branche_id = $2 and type <> 'avantage' and ${periodePublique}`, [req.params.slug, b.branche],
    );
    if (!r) throw new ErreurApi(404, "introuvable");
    const { titre, slug, type, description, budget, cours, univers, famille, contraintes, competence } = r.publication;
      const formation = cours ? (await c.query<{ id: string; titre: string }>(`select c.id, c.titre from cours c where c.id = $1 and ${coursGta}`, [cours])).rows[0] : null;
    const media = mediaPublic(r.publication, r.jour);
    const composants = await composantsPublies(c, b.branche, r.publication.composants ?? []);
    const actifs = new Set(composants.filter((p) => !("indisponible" in p)).map((p) => p.sku.toLowerCase()));
    const points = Array.isArray(r.publication.points) ? r.publication.points.filter((p) =>
      typeof p?.sku === "string" && actifs.has(p.sku.toLowerCase()) && typeof p.libelle === "string" && p.libelle.trim()
      && Number.isFinite(p.x) && p.x >= 0 && p.x <= 100 && Number.isFinite(p.y) && p.y >= 0 && p.y <= 100,
    ).map(({ sku, libelle, x, y }) => ({ sku: sku.toLowerCase(), libelle, x, y })) : [];
    const cible = type === "passerelle" && r.publication.cible ? await packPublie(c, b.branche, r.publication.cible) : null;
    return { titre, slug, type, description, budget, formation, univers, famille, media, composants, ...(type === "world" && { points }),
      ...(type === "pack" && { contraintes: contraintes ?? [] }), ...(type === "passerelle" && { competence: competence ?? null, cible }) };
    }, "GLOMARI");
  });

  app.get<{ Params: { org: string }; Querystring: { type?: Type; cours?: string; univers?: string } }>(`${basePublic}/collections`, {
    config, schema: { querystring: { type: "object", properties: { type: { type: "string", enum: typesPublics }, cours: uuid, univers: codeUnivers } } },
  }, (req, reply) => {
    reply.header("Cache-Control", "no-store");
    return parBoutique(pool, req.params.org, async (c, b) => {
      // La cible d'une passerelle ne sort que si son pack est encore publié et dans sa période.
      const { rows } = await c.query<{ publication: Contenu; cible: string | null }>(
        `select publication, (select x.slug from catalogue_contenus x where x.branche_id = $1 and x.type = 'pack'
           and x.slug = catalogue_contenus.publication->>'cible' and ${periodePublique}) as cible
         from catalogue_contenus
         cross join (select (now() at time zone 'Africa/Douala')::date::text as jour) date_locale
         where branche_id = $1 and type <> 'avantage' and ($2::text is null or type = $2) and ${periodePublique}
         and ($4::text is null or publication->>'univers' = $4)
         and ($3::text is null or (publication->>'cours' = $3 and exists (
           select 1 from cours c where c.id::text = $3 and ${coursGta}
         ))) order by slug limit 60`, [b.branche, req.query.type ?? null, req.query.cours?.toLowerCase() ?? null, req.query.univers ?? null],
      );
      return { contenus: rows.map(({ publication: { titre, slug, type, description, univers, famille, competence }, cible }) => ({
        titre, slug, type, description, univers, famille, ...(type === "passerelle" && { competence: competence ?? null, cible }),
      })) };
    }, "GLOMARI");
  });
}
