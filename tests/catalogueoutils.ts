import { boutique, utilisateur } from "./canaloutils.js";
import type { environnement } from "./outils.js";

type Env = Awaited<ReturnType<typeof environnement>>;

export async function catalogueEssai(env: Env) {
  const magasin = await boutique(env);
  const identites = {
    catalogue: await utilisateur(env, magasin.o, "acheteur", magasin.G),
    marketing: await utilisateur(env, magasin.o, "marketing", magasin.G),
    lecture: await utilisateur(env, magasin.o, "auditeur", magasin.G),
    gta: await utilisateur(env, magasin.o, "administrateur", magasin.o.entites.GTA!),
  };
  return { ...magasin, identites };
}
