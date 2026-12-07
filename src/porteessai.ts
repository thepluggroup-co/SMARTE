import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";

/** Le cookie de la porte d'essai vaut 30 jours ; changer l'identifiant commun les invalide tous. */
const DUREE_SECONDES = 30 * 24 * 3600;
const ESSAIS_PAR_MINUTE = 10;
const LONGUEUR_MIN = 16;
const COOKIE = "smarte_essai";
/** Sans donnée : la porte elle-même, la surveillance et ce que le navigateur charge sans cookie pour l'application installable. */
const CHEMINS_LIBRES = new Set(["/porte-essai", "/sante", "/robots.txt", "/manifest.json", "/icone.svg"]);
/** Les avis des prestataires sont déjà protégés par leur signature. On compare la route, pas le chemin, qui pourrait contenir « .. ». */
const ROUTES_LIBRES = new Set(["/paiements/avis/:prestataire/:org"]);

/**
 * Refuse une configuration dangereuse avant tout démarrage : un prestataire factice encaisse ou « envoie » sans rien faire,
 * il ne doit jamais tourner ailleurs que sur un serveur déclaré d'essai.
 */
export function controlerEnvironnement(env: NodeJS.ProcessEnv): void {
  const essai = env.ERP_ENVIRONNEMENT === "essai";
  if (env.ERP_PAIEMENT_FACTICE_SECRET && !essai) {
    throw new Error("ERP_PAIEMENT_FACTICE_SECRET n'est permis que sur un serveur d'essai (ERP_ENVIRONNEMENT=essai)");
  }
  if (env.ERP_MESSAGES_FACTICE === "1" && !essai) {
    throw new Error("ERP_MESSAGES_FACTICE n'est permis que sur un serveur d'essai (ERP_ENVIRONNEMENT=essai)");
  }
  if (env.ERP_ESSAI_PORTE && env.ERP_ESSAI_PORTE.length < LONGUEUR_MIN) {
    throw new Error(`ERP_ESSAI_PORTE doit faire au moins ${LONGUEUR_MIN} caractères`);
  }
}

const egal = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Un chemin local seulement : « //site » ou « /\site » mèneraient ailleurs. */
const retourSur = (retour: unknown) =>
  typeof retour === "string" && retour.length <= 2000 && /^\/(?![/\\])/.test(retour) ? retour : "/";

/** Les attributs de la page sont entre guillemets doubles : l'apostrophe n'a pas à être échappée. */
const echapper = (texte: string) =>
  texte.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function page(retour: string, message?: string) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Essai privé de SMARTE</title>
<style>
body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 16px; box-sizing: border-box; font: 16px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1c2230; background: #f5f6f9; }
main { width: 100%; max-width: 380px; background: #fff; border: 1px solid #dfe2e8; border-radius: 12px; padding: 24px; box-sizing: border-box; }
h1 { font-size: 1.3rem; margin: 0 0 8px; color: #232f8c; }
p { margin: 0 0 16px; }
.erreur { color: #a3261a; font-weight: 600; }
label { display: grid; gap: 6px; font-weight: 600; }
input { font: inherit; padding: 10px; border: 1px solid #b9bfca; border-radius: 8px; }
button { margin-top: 16px; width: 100%; font: inherit; font-weight: 600; padding: 10px; border: 0; border-radius: 8px; color: #fff; background: #232f8c; cursor: pointer; }
@media (prefers-color-scheme: dark) {
  body { background: #14171d; color: #e7eaf0; }
  main { background: #1e222b; border-color: #3a4150; }
  h1 { color: #aeb8ff; }
  .erreur { color: #f19a8f; }
  input { background: #14171d; color: #e7eaf0; border-color: #3a4150; }
}
</style>
</head>
<body>
<main>
<h1>Essai privé de SMARTE</h1>
<p>Données fictives seulement. Accès réservé aux testeurs.</p>
${message ? `<p class="erreur" role="alert">${echapper(message)}</p>\n` : ""}<form method="post" action="/porte-essai">
<input type="hidden" name="retour" value="${echapper(retour)}">
<label>Identifiant d'accès<input name="identifiant" type="password" autocomplete="current-password" required autofocus></label>
<button type="submit">Entrer</button>
</form>
</main>
</body>
</html>
`;
}

/**
 * Porte du serveur d'essai : un identifiant commun, donné de vive voix aux testeurs, avant même la page de connexion.
 * Un cookie plutôt que l'authentification HTTP de base, que le navigateur n'ajoute pas à un appel qui porte déjà
 * « Authorization: Bearer ».
 */
export async function enregistrerPorteEssai(app: FastifyInstance, options: { identifiant: string; cleSecrets: Buffer }) {
  if (options.identifiant.length < LONGUEUR_MIN) throw new Error(`L'identifiant de la porte d'essai doit faire au moins ${LONGUEUR_MIN} caractères`);
  const empreinte = createHash("sha256").update(options.identifiant).digest("hex");
  const signer = (expiration: number) => createHmac("sha256", options.cleSecrets).update(`porte-essai:${expiration}:${empreinte}`).digest("hex");
  const sceller = (texte: string) => createHmac("sha256", options.cleSecrets).update(`identifiant:${texte}`).digest("hex");
  const attendu = sceller(options.identifiant);

  function cookieValide(req: FastifyRequest) {
    const valeur = (req.headers.cookie ?? "").split(";").map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
    const [expiration, signature] = (valeur ?? "").split(".");
    if (!expiration || !signature || !/^[0-9]{1,12}$/.test(expiration)) return false;
    return Number(expiration) > Date.now() / 1000 && egal(signature, signer(Number(expiration)));
  }

  const essais = new Map<string, { depuis: number; nombre: number }>();
  function essaiPermis(adresse: string) {
    const maintenant = Date.now();
    if (essais.size > 10_000) for (const [a, e] of essais) if (maintenant - e.depuis >= 60_000) essais.delete(a);
    const e = essais.get(adresse);
    if (!e || maintenant - e.depuis >= 60_000) {
      essais.set(adresse, { depuis: maintenant, nombre: 1 });
      return true;
    }
    e.nombre += 1;
    return e.nombre <= ESSAIS_PAR_MINUTE;
  }

  app.addHook("onRequest", async (req, reponse) => {
    if (CHEMINS_LIBRES.has(req.url.split("?")[0]!) || ROUTES_LIBRES.has(req.routeOptions.url ?? "")) return;
    if (cookieValide(req)) return;
    if ((req.method === "GET" || req.method === "HEAD") && String(req.headers.accept ?? "").includes("text/html")) {
      return reponse.redirect(`/porte-essai?retour=${encodeURIComponent(req.url)}`, 303);
    }
    return reponse.status(401).send({ erreur: "porte_essai" });
  });

  app.get("/robots.txt", { schema: { hide: true } }, async (_req, reponse) =>
    reponse.type("text/plain; charset=utf-8").send("User-agent: *\nDisallow: /\n"));

  app.get<{ Querystring: { retour?: string } }>("/porte-essai", { schema: { hide: true } }, async (req, reponse) =>
    reponse.header("cache-control", "no-store").type("text/html; charset=utf-8").send(page(retourSur(req.query.retour))));

  await app.register(async (porte) => {
    // Le formulaire envoie ce format ; lu ici seulement, sans changer le reste du serveur.
    porte.addContentTypeParser("application/x-www-form-urlencoded", { parseAs: "string", bodyLimit: 4096 }, (_req, corps, fait) => {
      fait(null, Object.fromEntries(new URLSearchParams(corps as string)));
    });
    porte.post("/porte-essai", { schema: { hide: true } }, async (req, reponse) => {
      const corps = (req.body ?? {}) as Record<string, unknown>;
      const retour = retourSur(corps.retour);
      reponse.header("cache-control", "no-store").type("text/html; charset=utf-8");
      if (!essaiPermis(req.ip)) return reponse.status(429).send(page(retour, "Trop d'essais. Réessayez dans une minute."));
      const saisi = typeof corps.identifiant === "string" ? corps.identifiant : "";
      if (!egal(sceller(saisi), attendu)) return reponse.status(401).send(page(retour, "Identifiant incorrect."));
      const expiration = Math.floor(Date.now() / 1000) + DUREE_SECONDES;
      return reponse
        .header("set-cookie", `${COOKIE}=${expiration}.${signer(expiration)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DUREE_SECONDES}`)
        .redirect(retour, 303);
    });
  });
}
