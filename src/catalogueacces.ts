import type { Client } from "./base.js";
import { CANAL_GLOMARI } from "./canalenligne.js";
import { ErreurApi, type Contexte, type Outils } from "./serveur.js";

type Droit = "catalogue.gerer" | "marketing.gerer";

export async function brancheCatalogue(c: Client, branche?: string): Promise<string> {
  const { rows: [e] } = await c.query<{ id: string }>(
    `select e.id from entites e where ${CANAL_GLOMARI} and ($1::uuid is null or e.id = $1)`,
    [branche ?? null],
  );
  if (!e) throw new ErreurApi(404, "introuvable");
  return e.id;
}

export async function autoriserCatalogue(ctx: Contexte, outils: Outils, droit: Droit, branche?: string): Promise<string> {
  const id = await brancheCatalogue(ctx.client, branche);
  await outils.exigerSurEntite(ctx, droit, id);
  return id;
}
