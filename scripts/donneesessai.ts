import type { HTTPMethods } from "fastify";
import pg from "pg";
import { creerServeur } from "../src/serveur.js";
import { peuplerDonneesFictives } from "./donneesfictives.js";

/**
 * Peuple le serveur d'essai avec les données fictives de la copie de démonstration, une seule fois, au nom du super
 * administrateur créé au provisionnement. Aucun compte n'est créé : chacun saisit son mot de passe sur le serveur.
 */
const { DATABASE_URL, ERP_CLE_SECRETS, ERP_URL_PUBLIQUE, SGC_ADMIN_EMAIL, SGC_ADMIN_MOT_DE_PASSE } = process.env;
// Jamais de données fictives dans une base qui recevra de vraies données.
if (process.env.ERP_ENVIRONNEMENT !== "essai") throw new Error("Refusé : ce serveur n'est pas déclaré d'essai (ERP_ENVIRONNEMENT=essai).");
if (!DATABASE_URL || !ERP_CLE_SECRETS || !ERP_URL_PUBLIQUE || !SGC_ADMIN_EMAIL || !SGC_ADMIN_MOT_DE_PASSE) {
  throw new Error("DATABASE_URL, ERP_CLE_SECRETS, ERP_URL_PUBLIQUE, SGC_ADMIN_EMAIL et SGC_ADMIN_MOT_DE_PASSE sont obligatoires");
}

const pool = new pg.Pool({ connectionString: DATABASE_URL });
// Ni tâches planifiées ni porte d'essai : ce serveur ne sert qu'à appeler l'API depuis ce processus.
const app = await creerServeur(pool, { cleSecrets: Buffer.from(ERP_CLE_SECRETS, "base64"), urlPublique: ERP_URL_PUBLIQUE });

type Id = { id: string };
async function requete<T>(method: HTTPMethods, url: string, payload?: object, jeton?: string) {
  const r = await app.inject({ method, url, ...(payload && { payload }), headers: jeton ? { authorization: `Bearer ${jeton}` } : {} });
  if (r.statusCode < 200 || r.statusCode >= 300) throw new Error(`${method} ${url} a renvoyé ${r.statusCode} ${r.body}`);
  return r.body ? r.json<T>() : undefined as T;
}

try {
  const { jeton } = await requete<{ jeton: string }>("POST", "/connexion", { organisation: "sgc", email: SGC_ADMIN_EMAIL, motDePasse: SGC_ADMIN_MOT_DE_PASSE });
  const api = <T = Id>(method: HTTPMethods, url: string, corps?: object) => requete<T>(method, url, corps, jeton);
  const entites = await api<(Id & { code: string; nom: string })[]>("GET", "/entites");
  const trouver = (libelle: string, test: (e: { code: string; nom: string }) => boolean) => {
    const e = entites.find(test);
    if (!e) throw new Error(`${libelle} introuvable : lancer d'abord le provisionnement de SGC puis celui des lieux de GLOMARI`);
    return e.id;
  };
  const cibles = {
    // Le jeton de session commence par l'identifiant de l'organisation, comme le lit le serveur.
    organisationId: jeton.split(".")[0]!,
    gta: trouver("GTA", (e) => e.code === "GTA"),
    glomari: trouver("GLOMARI", (e) => e.code === "GLOMARI"),
    mall: trouver("GLOMARI Mall Douala", (e) => e.nom === "GLOMARI Mall Douala"),
    agence: trouver("Agence de Yaoundé", (e) => e.nom === "Agence de Yaoundé"),
  };
  const deja = await api<{ code: string }[]>("GET", "/produits?q=MIX-DEMO");
  if (deja.some((p) => p.code === "MIX-DEMO")) {
    console.log("Données d'essai déjà présentes : rien n'est recréé.");
  } else {
    await peuplerDonneesFictives(api, requete, cibles);
    console.log("Données d'essai créées : formation GTA, boutique GLOMARI ouverte, articles en stock, commande en ligne, précommande, achat, facture et ticket.");
  }
} finally {
  await app.close();
  await pool.end();
}
