import type { FastifyInstance } from "fastify";
import type pg from "pg";
import { parBoutique } from "./canalenligne.js";
import { autoriserCatalogue } from "./catalogueacces.js";
import { ErreurApi, type Outils } from "./serveur.js";

const parcours = {
  attention: ["arrivee"], interet: ["recherche", "comparaison"], desir: ["fiche", "pack"],
  action: ["panier"], satisfaction: ["suivi"], fidelisation: ["favori"],
} as const;
const actions = Object.values(parcours).flat();
const modes = ["non_precise", "essential", "enhanced", "immersive"] as const;
type Action = typeof actions[number];
type Mode = typeof modes[number];

export function enregistrerExperience(app: FastifyInstance, pool: pg.Pool, outils: Outils, recette: boolean) {
  const environnement = recette ? "recette" : "reel";
  app.post<{ Params: { org: string }; Body: { action: Action; accepte: true; mode?: Mode } }>(
    "/marketplace/:org/catalogue/v3/mesures", {
      config: { rateLimit: { max: 30, timeWindow: "1 minute" } },
      schema: { body: { type: "object", maxProperties: 3, required: ["action", "accepte"], properties: {
        action: { type: "string", enum: actions }, accepte: { const: true }, mode: { type: "string", enum: modes },
      } } },
    }, async (req, reply) => {
      if (Object.keys(req.body).some((cle) => !["action", "accepte", "mode"].includes(cle))) throw new ErreurApi(400, "donnees_invalides");
      await parBoutique(pool, req.params.org, async (c, b) => {
        await c.query(
          `insert into catalogue_experience_compteurs (organisation_id, branche_id, jour, action, environnement, mode)
           values (org_courante(), $1, (now() at time zone 'Africa/Douala')::date, $2, $3, $4)
           on conflict (organisation_id, branche_id, jour, action, environnement, mode)
           do update set nombre = catalogue_experience_compteurs.nombre + 1`,
          [b.branche, req.body.action, environnement, req.body.mode ?? "non_precise"],
        );
      }, "GLOMARI");
      return reply.code(204).send();
    });

  app.get<{ Querystring: { mode?: Mode } }>("/catalogue-intelligence/mesures", {
    schema: { querystring: { type: "object", properties: { mode: { type: "string", enum: modes } } } },
  }, (req) => outils.protege(req, async (ctx) => {
    const branche = await autoriserCatalogue(ctx, outils, "marketing.gerer");
    const { rows } = await ctx.client.query<{ action: Action; mode: Mode; nombre: number }>(
      `select action, mode, sum(nombre)::bigint as nombre from catalogue_experience_compteurs
       where branche_id = $1 and environnement = $2 and ($3::text is null or mode = $3)
         and jour >= (now() at time zone 'Africa/Douala')::date - 29
       group by action, mode order by action, mode`, [branche, environnement, req.query.mode ?? null],
    );
    const { rows: [commerce] } = await ctx.client.query<{ commandes: number; traitees: number; paiements: number; remises: number }>(
      `with commandes as (select id, cree_le, statut, colis_id from commandes_web where entite_id = $1),
       periode as (select (date_trunc('day', now() at time zone 'Africa/Douala') - interval '29 days') at time zone 'Africa/Douala' as debut)
       select (select count(*)::int from commandes, periode where cree_le >= debut) as commandes,
         (select count(*)::int from commandes, periode where cree_le >= debut and statut in ('payee','facturee','expediee','livree')) as traitees,
         (select count(distinct p.commande_id)::int from paiements_en_ligne p join commandes w on w.id = p.commande_id, periode
          where p.statut = 'reussi' and p.traite_le >= debut and ($2::boolean or p.prestataire <> 'factice')) as paiements,
         (select count(distinct w.id)::int from commandes w join colis k on k.id = w.colis_id, periode
          where k.statut = 'livre' and k.livre_le >= debut) as remises`, [branche, recette],
    );
    const parAction = new Map<Action, number>();
    for (const r of rows) parAction.set(r.action, (parAction.get(r.action) ?? 0) + r.nombre);
    const navigation = [...parAction].map(([action, nombre]) => ({ action, environnement, nombre }));
    const etapes = Object.entries(parcours).map(([etape, signaux]) => ({ etape,
      navigation: rows.filter(({ action }) => signaux.some((s) => s === action)),
      faits: etape === "action" ? { commandes: commerce!.commandes, paiements: commerce!.paiements }
        : etape === "satisfaction" ? { remises: commerce!.remises } : {},
    }));
    return { version: 1, periodeJours: 30, environnement, navigation, commerce, etapes };
  }));
}
