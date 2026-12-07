import type { FastifyInstance } from "fastify";
import { autoriserCatalogue } from "./catalogueacces.js";
import { lireFiche, rectifierNom, verrouillerCatalogue } from "./cataloguefiches.js";
import { publierEvenement } from "./base.js";
import { definitionsCatalogue, type DefinitionCatalogue } from "./catalogueattributs.js";
import { exporterCatalogue } from "./catalogueexports.js";
import { calculerIndicateurs } from "./catalogueindicateurs.js";
import { annulerLot, appliquerLot, lireApercu, preparerLot, type CorpsLot } from "./catalogueimport.js";
import { adopterCatalogue, transitionCatalogue } from "./cataloguepublication.js";
import { installerTaxonomie, taxonomieCatalogue } from "./cataloguetaxonomie.js";
import { ErreurApi, type Contexte, type Outils } from "./serveur.js";

const base = "/catalogue-intelligence";
const texte = (max: number) => ({ type: "string", minLength: 1, maxLength: max }) as const;
const uuid = { type: "string", format: "uuid" } as const;
const params = { type: "object", required: ["id"], properties: { id: uuid } } as const;
const branche = { type: "object", properties: { branche: uuid } } as const;
const empreinte = { type: "string", pattern: "^[0-9a-f]{64}$" } as const;
const revisionAttendue = { type: "integer", minimum: 1 } as const;
type Branche = { branche?: string };
type Id = { id: string };

export function enregistrerCatalogueIntelligence(app: FastifyInstance, outils: Outils) {
  const { protege } = outils;
  const autoriser = (ctx: Contexte, id?: string) =>
    autoriserCatalogue(ctx, outils, "catalogue.gerer", id);

  app.get<{ Querystring: Branche }>(`${base}/taxonomie`, { schema: { querystring: branche } }, (req) =>
    protege(req, async (ctx) => ({ taxonomie: await taxonomieCatalogue(ctx.client, await autoriser(ctx, req.query.branche)) })));

  app.put<{ Body: Branche & { code: string; categorieErpId: string | null } }>(`${base}/taxonomie/rattachement`, {
    schema: { body: { ...branche, required: ["code", "categorieErpId"], properties: { ...branche.properties,
      code: texte(120), categorieErpId: { anyOf: [uuid, { type: "null" }] },
    } } },
  }, (req) => protege(req, async (ctx) => {
    const { code, categorieErpId } = req.body;
    const b = await autoriser(ctx, req.body.branche);
    const c = ctx.client;
    await verrouillerCatalogue(c, b);
    if (categorieErpId && !(await c.query("select 1 from categories_articles where id = $1 and branche_id = $2 and actif", [categorieErpId, b])).rowCount) {
      throw new ErreurApi(400, "donnees_invalides");
    }
    await installerTaxonomie(c, b);
    const r = await c.query("update catalogue_taxonomie set categorie_erp_id = $3 where branche_id = $1 and code = $2", [b, code, categorieErpId]);
    if (!r.rowCount) throw new ErreurApi(404, "introuvable");
    await publierEvenement(c, "catalogue.taxonomie_modifiee", { branche: b, code });
    return { enregistre: true };
  }));

  app.get<{ Querystring: Branche }>(`${base}/attributs`, { schema: { querystring: branche } }, (req) =>
    protege(req, async (ctx) => ({ attributs: await definitionsCatalogue(ctx.client, await autoriser(ctx, req.query.branche)) })));

  app.put<{ Body: Branche & DefinitionCatalogue }>(`${base}/attributs`, {
    schema: { body: { ...branche, required: ["famille", "nom", "type"], properties: {
      ...branche.properties, famille: texte(120), nom: texte(80), unite: texte(30),
      type: { type: "string", enum: ["texte", "nombre", "booleen"] },
      multiple: { type: "boolean" }, obligatoire: { type: "boolean" }, public: { type: "boolean" }, filtrable: { type: "boolean" }, comparable: { type: "boolean" },
    } } },
  }, (req) => protege(req, async (ctx) => {
    const d = req.body;
    const b = await autoriser(ctx, d.branche);
    const c = ctx.client;
    await verrouillerCatalogue(c, b);
    const famille = (await taxonomieCatalogue(c, b)).find((f) => f.code === d.famille && f.rang >= 2 && f.actif !== false);
    if (!famille || !d.nom.trim() || ((d.filtrable || d.comparable) && !d.public)) throw new ErreurApi(400, "donnees_invalides");
    await installerTaxonomie(c, b);
    const r = await c.query(
      `insert into catalogue_attributs (organisation_id, branche_id, famille, nom, type, unite, multiple, obligatoire, filtrable, public, comparable)
        values (org_courante(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        on conflict (organisation_id, branche_id, famille, nom) do update set type = excluded.type, unite = excluded.unite,
          multiple = excluded.multiple, obligatoire = excluded.obligatoire, filtrable = excluded.filtrable, public = excluded.public,
          comparable = case when excluded.public then coalesce(excluded.comparable, catalogue_attributs.comparable) else excluded.comparable end
        where (catalogue_attributs.type, catalogue_attributs.unite, catalogue_attributs.multiple)
            is not distinct from (excluded.type, excluded.unite, excluded.multiple)
          or not exists (select 1 from catalogue_fiches f cross join lateral jsonb_array_elements(f.publication->'variantes') v
            where f.branche_id = $1 and f.publication->>'famille' = $2 and (v->'attributs') ? $3)`,
      [b, d.famille, d.nom.trim(), d.type, d.unite?.trim() || null, d.multiple ?? false, d.obligatoire ?? false, d.filtrable ?? false, d.public ?? false, d.comparable ?? null],
    );
    if (!r.rowCount) throw new ErreurApi(409, "catalogue_revision");
    return { enregistre: true };
  }));

  app.get<{ Querystring: Branche & { univers?: string } }>(`${base}/indicateurs`, {
    schema: { querystring: { ...branche, properties: { ...branche.properties, univers: texte(3) } } },
  }, (req) => protege(req, async (ctx) =>
    calculerIndicateurs(ctx.client, await autoriser(ctx, req.query.branche), req.query.univers)));

  app.get<{ Querystring: Branche & { famille?: string; statut?: string } }>(`${base}/exports`, {
    schema: { querystring: { ...branche, properties: { ...branche.properties, famille: texte(120), statut: texte(30) } } },
  }, (req) => protege(req, async (ctx) =>
    exporterCatalogue(ctx.client, await autoriser(ctx, req.query.branche), req.query)));

  app.get<{ Querystring: Branche & { limite?: number; apres?: string; statut?: string; famille?: string } }>(`${base}/fiches`, {
    schema: { querystring: { ...branche, properties: { ...branche.properties, apres: uuid, limite: { type: "integer", minimum: 1, maximum: 100 }, statut: texte(30), famille: texte(120) } } },
  }, (req) =>
    protege(req, async (ctx) => {
      const b = await autoriser(ctx, req.query.branche);
      const { limite = 24, apres = null, statut = null, famille = null } = req.query;
      const { rows } = await ctx.client.query(
        `select id, cle, slug, famille, revision, statut, donnees->>'nom' as nom, revision_publiee
         from catalogue_fiches where branche_id = $1 and ($2::uuid is null or id > $2)
           and ($3::text is null or statut = $3) and ($4::text is null or famille = $4)
         order by id limit $5`,
        [b, apres, statut, famille, limite + 1],
      );
      const fiches = rows.slice(0, limite);
      return { fiches, apres: rows.length > limite ? fiches.at(-1).id : null };
    }));

  app.get<{ Params: Id; Querystring: Branche }>(`${base}/fiches/:id`, { schema: { params, querystring: branche } }, (req) =>
    protege(req, async (ctx) => lireFiche(ctx.client, await autoriser(ctx, req.query.branche), req.params.id)));

  app.patch<{ Params: Id; Body: Branche & { revisionAttendue: number; nom: string } }>(`${base}/fiches/:id`, {
    schema: { params, body: { ...branche, required: ["revisionAttendue", "nom"],
      properties: { ...branche.properties, revisionAttendue, nom: texte(200) } } },
  }, (req) => protege(req, async (ctx) =>
    rectifierNom(ctx.client, await autoriser(ctx, req.body.branche), req.params.id, req.body.revisionAttendue, req.body.nom)));

  app.post<{ Params: Id; Body: Branche & { revisionAttendue: number; action: string; motif: string } }>(`${base}/fiches/:id/transitions`, {
    schema: { params, body: { ...branche, required: ["revisionAttendue", "action", "motif"],
      properties: { ...branche.properties, revisionAttendue, action: texte(30), motif: texte(500) } } },
  }, (req) => protege(req, async (ctx) =>
    transitionCatalogue(ctx, await autoriser(ctx, req.body.branche), req.params.id, req.body.revisionAttendue, req.body.action, req.body.motif)));

  app.post<{ Body: Branche }>(`${base}/adoption`, { schema: { body: branche } }, (req) =>
    protege(req, async (ctx) => adopterCatalogue(ctx, await autoriser(ctx, req.body.branche))));

  app.post<{ Body: CorpsLot & Branche }>(`${base}/imports`, {
    bodyLimit: 5 * 1024 * 1024,
    schema: { body: { ...branche, required: ["versionSchema", "origine", "fiches"], properties: {
      ...branche.properties, versionSchema: { const: 1 }, origine: texte(200), fiches: { type: "array", minItems: 1, maxItems: 500, items: {} },
    } } },
  }, async (req, reply) => {
    const { branche: id, ...lot } = req.body;
    const r = await protege(req, async (ctx) => preparerLot(ctx, await autoriser(ctx, id), lot));
    return reply.code(201).send(r);
  });

  app.get<{ Params: Id; Querystring: Branche & { page?: number; limite?: number } }>(`${base}/imports/:id`, {
    schema: { params, querystring: { ...branche, properties: { ...branche.properties,
      page: { type: "integer", minimum: 1, maximum: 10000 }, limite: { type: "integer", minimum: 1, maximum: 200 },
    } } },
  }, (req) => protege(req, async (ctx) =>
    lireApercu(ctx.client, await autoriser(ctx, req.query.branche), req.params.id, req.query.page, req.query.limite)));

  app.post<{ Params: Id; Body: Branche & { empreinte: string } }>(`${base}/imports/:id/appliquer`, {
    schema: { params, body: { ...branche, required: ["empreinte"], properties: { ...branche.properties, empreinte } } },
  }, (req) => protege(req, async (ctx) => appliquerLot(ctx.client, await autoriser(ctx, req.body.branche), req.params.id, req.body.empreinte)));

  app.post<{ Params: Id; Body: Branche & { empreinte?: string; apercu?: boolean } }>(`${base}/imports/:id/annuler`, {
    schema: { params, body: { ...branche, properties: { ...branche.properties, empreinte, apercu: { type: "boolean" } } } },
  }, (req) => protege(req, async (ctx) => annulerLot(ctx.client, await autoriser(ctx, req.body.branche), req.params.id, req.body)));
}
