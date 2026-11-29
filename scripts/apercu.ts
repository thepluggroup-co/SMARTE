import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer as creerSondePort } from "node:net";
import { join } from "node:path";
import type { FastifyInstance, HTTPMethods } from "fastify";
import pg from "pg";
import { prestataireMessagesFactice } from "../src/messages.js";
import { migrer } from "../src/migrations.js";
import { prestataireFactice } from "../src/paiementenligne.js";
import { provisionnerLieuxGlomari, provisionnerOrganisation, STRUCTURE_SGC } from "../src/provisionnement.js";
import { creerServeur, type OptionsServeur } from "../src/serveur.js";

const hote = "127.0.0.1";
const integrationGlomari = process.env.SMARTE_APERCU_GLOMARI === "1";
const port = Number(process.env.SMARTE_APERCU_PORT ?? (integrationGlomari ? 3101 : 3100));
const portPostgres = Number(process.env.SMARTE_APERCU_PG_PORT ?? (integrationGlomari ? 55424 : 55421));
const url = `http://${hote}:${port}`;
const dossier = join(import.meta.dirname, "..", integrationGlomari ? ".glomari-local/smarte" : ".apercu");
const donneesPostgres = join(dossier, "postgres");
const fichierConfiguration = join(dossier, "configuration.json");
const fichierBase = join(dossier, "base.txt");
const binSmarte = process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "SmarteBase", "pgsql", "bin");
const organisation = "demo";
const urlConnexion = `${url}/?organisation=${organisation}`;
const email = "direction@demo.test";
const motDePasseDemo = "Smarte-Demo-3100";

interface Configuration {
  postgres: string;
  application: string;
  chiffrement: string;
}

async function lireSiPresent(chemin: string) {
  try {
    return await readFile(chemin, "utf8");
  } catch (erreur) {
    if ((erreur as NodeJS.ErrnoException).code !== "ENOENT") throw erreur;
    return null;
  }
}

async function configurationLocale(): Promise<Configuration> {
  const existante = await lireSiPresent(fichierConfiguration);
  if (existante) return JSON.parse(existante) as Configuration;
  const nouvelle = {
    postgres: randomBytes(24).toString("hex"),
    application: randomBytes(24).toString("hex"),
    chiffrement: randomBytes(32).toString("base64"),
  };
  await writeFile(fichierConfiguration, JSON.stringify(nouvelle), { flag: "wx", mode: 0o600 });
  return nouvelle;
}

function commandePostgres(bin: string | undefined, nom: string, argumentsCommande: string[], demarrage = false) {
  const exe = nom + (process.platform === "win32" ? ".exe" : "");
  const resultat = spawnSync(bin ? join(bin, exe) : exe, argumentsCommande, {
    encoding: "utf8", windowsHide: true, stdio: demarrage ? "inherit" : "pipe",
  });
  if (resultat.error) {
    throw new Error(`PostgreSQL est inaccessible. Indiquez son répertoire bin dans SMARTE_APERCU_PG_BIN.`, { cause: resultat.error });
  }
  return resultat;
}

function verifierCommande(resultat: ReturnType<typeof commandePostgres>) {
  if (resultat.status !== 0) throw new Error(resultat.stderr?.trim() || resultat.stdout?.trim() || "Échec de la commande PostgreSQL. Consultez .apercu/postgres.log.");
}

function urlBase(base: string, utilisateur: string, motDePasse: string) {
  return `postgresql://${utilisateur}:${encodeURIComponent(motDePasse)}@${hote}:${portPostgres}/${base}`;
}

function portOccupe(erreur: unknown) {
  return (erreur as NodeJS.ErrnoException | undefined)?.code === "EADDRINUSE";
}

async function verifierPort() {
  await new Promise<void>((resolve, reject) => {
    const sonde = creerSondePort((socket) => socket.destroy());
    sonde.once("error", reject);
    sonde.listen(port, hote, () => sonde.close((erreur) => erreur ? reject(erreur) : resolve()));
  });
}

async function signalerPortOccupe() {
  const smarteRepond = await fetch(url, { signal: AbortSignal.timeout(1500) })
    .then(async (reponse) => reponse.ok && /<title>Smarte? Solutions<\/title>/.test(await reponse.text()))
    .catch(() => false);
  if (smarteRepond) {
    console.log(`SMARTE est déjà lancé. Ouvre ${urlConnexion} dans ton navigateur.`);
    return;
  }
  console.error(`Le port ${port} est déjà utilisé. Choisis un autre port avec SMARTE_APERCU_PORT.`);
  process.exitCode = 1;
}

async function peupler(app: FastifyInstance, poolAdmin: pg.Pool) {
  const { entites, organisationId } = await provisionnerOrganisation(poolAdmin, {
    slug: organisation, nom: "SMARTE Démonstration", racine: STRUCTURE_SGC,
    admin: { email, nom: "Direction Démo", motDePasse: motDePasseDemo },
  });
  await provisionnerLieuxGlomari(poolAdmin, organisationId);

  type Id = { id: string };
  async function requete<T>(method: HTTPMethods, url: string, payload?: object, jeton?: string) {
    const r = await app.inject({ method, url, ...(payload && { payload }), headers: jeton ? { authorization: `Bearer ${jeton}` } : {} });
    if (r.statusCode < 200 || r.statusCode >= 300) throw new Error(`${method} ${url} a renvoyé ${r.statusCode} ${r.body}`);
    return r.body ? r.json<T>() : undefined as T;
  }
  const { jeton } = await requete<{ jeton: string }>("POST", "/connexion", { organisation, email, motDePasse: motDePasseDemo });
  const api = <T = Id>(method: HTTPMethods, url: string, corps?: object) => requete<T>(method, url, corps, jeton);
  const gta = entites.GTA!;
  const glomari = entites.GLOMARI!;
  const lieux = await api<(Id & { nom: string })[]>("GET", "/entites");
  const mall = lieux.find((lieu) => lieu.nom === "GLOMARI Mall Douala")!.id;
  const agence = lieux.find((lieu) => lieu.nom === "Agence de Yaoundé")!.id;
  const jour = (decalage = 0) => new Date(Date.now() + 3_600_000 + decalage * 86_400_000).toISOString().slice(0, 10);

  const roles = await api<(Id & { code: string })[]>("GET", "/roles");
  const comptes = [
    ["formateur", "Formateur Démo", gta],
    ["magasinier", "Magasinier Démo", glomari],
    ["service_client", "Service client Démo", glomari],
  ] as const;
  for (const [role, nom, entiteId] of comptes) {
    await api("POST", "/utilisateurs", {
      nom, email: `${role.replace("_", ".")}@demo.test`, entiteId, motDePasse: motDePasseDemo,
      roleId: roles.find((r) => r.code === role)!.id,
    });
  }

  const programme = await api("POST", "/programmes", {
    entiteId: gta, code: "ECOM", nom: "E-commerce pratique",
    planPaiement: [{ libelle: "Inscription", montant: 65000, jours_apres_debut: 0 }],
  });
  for (const [code, ville, debut, fin] of [["ECOM-DLA", "Douala", -2, 14], ["ECOM-YDE", "Yaoundé", 5, 20]] as const) {
    const session = await api("POST", "/sessions", { programmeId: programme.id, code, ville, debut: jour(debut), fin: jour(fin), capacite: 16 });
    const apprenant = await api("POST", "/tiers", { entiteId: gta, type: "personne", nom: `Apprenant Démo ${ville}` });
    const inscription = await api("POST", `/sessions/${session.id}/inscriptions`, { tiersId: apprenant.id });
    await api("POST", `/inscriptions/${inscription.id}/paiements`, { montant: 25000, moyen: "especes" });
  }
  const cours = await api("POST", "/cours", { entiteId: gta, titre: "Premiers pas en e-commerce" });
  await api("POST", `/cours/${cours.id}/lecons`, { titre: "Préparer son catalogue", contenu: "Lister ses produits, leurs prix et les quantités disponibles." });
  await api("PATCH", `/cours/${cours.id}`, { publie: true });

  await api("PATCH", `/entites/${glomari}/identite`, { raisonSociale: "GLOMARI Démonstration", niu: "DEMO3100" });
  for (const [type, nom] of [["especes", "Caisse Démo"], ["orange_money", "Orange Démo"], ["mtn_momo", "MTN Démo"]] as const) {
    const portefeuille = await api("POST", "/portefeuilles", { entiteId: glomari, nom, type, soldeInitial: type === "especes" ? 500000 : 0 });
    await api("PUT", "/portefeuilles/defauts", { entiteId: glomari, moyen: type, portefeuilleId: portefeuille.id });
  }
  const zone = await api("POST", "/zones-livraison", { entiteId: glomari, nom: "Akwa", frais: 1000, delaiJours: 1 });
  await api("POST", "/canal-config", { entiteId: glomari, actif: true });
  for (const [lieuEntiteId, nomPublic] of [[mall, "GLOMARI Mall Douala"], [agence, "Agence de Yaoundé"]]) {
    await api("POST", "/canal-config/lieux", { entiteId: glomari, lieuEntiteId, nomPublic });
  }
  const mixeur = await api("POST", "/produits", {
    entiteId: glomari, code: "MIX-DEMO", nom: "Mixeur compact", suiviStock: true, prixVente: 46000,
  });
  if (integrationGlomari) {
    const maison = await api("POST", "/categories-articles", { entiteId: glomari, nom: "Maison" });
    const cuisine = await api("POST", "/categories-articles", { entiteId: glomari, nom: "Cuisine", parentId: maison.id });
    await api("PUT", "/produits/" + mixeur.id + "/classement", { categorieId: cuisine.id });
    const violet = await api("POST", "/produits/" + mixeur.id + "/variantes", {
      code: "MIX-VIOLET-DEMO", attributs: { Couleur: "violet" }, prixVente: 47500,
    });
    await api("POST", "/stocks/mouvements", { entiteId: mall, produitId: violet.id, type: "entree", quantite: 4, coutUnitaire: 28000 });
  }
  const robot = await api("POST", "/produits", {
    entiteId: glomari, code: "ROB-DEMO", nom: "Robot pâtissier", suiviStock: true, prixVente: 85000,
  });
  for (const [entiteId, quantite] of [[mall, 24], [agence, 12]] as const) {
    await api("POST", "/stocks/mouvements", { entiteId, produitId: mixeur.id, type: "entree", quantite, coutUnitaire: 28000 });
  }
  await requete("POST", `/marketplace/${organisationId}/commandes`, {
    lieuId: mall, lignes: [{ produitId: mixeur.id, quantite: 2 }], nomClient: "Client Démo Akwa", telephone: "699000010",
    modeLivraison: "domicile", zoneId: zone.id, adresse: "Adresse de démonstration", moyenPaiement: "a_la_livraison",
  });
  const fournisseur = await api("POST", "/tiers", { entiteId: glomari, type: "entreprise", nom: "Fournisseur Démo" });
  await api("POST", "/precommandes/campagnes", {
    entiteId: glomari, lieuId: mall, produitId: robot.id, fournisseurId: fournisseur.id, titre: "Arrivage de robots pâtissiers",
    prixTtc: 85000, acompteType: "pourcentage", acompteValeur: 30, seuil: 5, dateLimite: jour(14), delaiSoldeJours: 7, prixAchatPrevu: 40000,
  });
  const achat = await api("POST", "/achats/commandes", {
    entiteId: mall, fournisseurId: fournisseur.id, date: jour(), lignes: [{ produitId: mixeur.id, quantite: 8, prixUnitaire: 28000 }],
  });
  await api("POST", `/achats/commandes/${achat.id}/approbation`);
  const client = await api("POST", "/tiers", { entiteId: glomari, type: "entreprise", nom: "Boutique Démo Bonanjo" });
  const facture = await api("POST", "/documents-vente", {
    entiteId: glomari, tiersId: client.id, type: "facture", date: jour(),
    lignes: [{ designation: "Équipements de démonstration", quantite: 1, prixUnitaire: 440000 }],
  });
  await api("POST", `/documents-vente/${facture.id}/emission`);
  await api("POST", `/factures/${facture.id}/reglements`, { moyen: "especes", montant: 440000 });
  await api("POST", "/tickets", {
    entiteId: glomari, tiersId: client.id, sujet: "Suivi de la livraison Démo", message: "Le client souhaite confirmer son créneau de livraison.",
  });
}

async function demarrerApercu() {
  await mkdir(dossier, { recursive: true });
  const configuration = await configurationLocale();
  const bin = process.env.SMARTE_APERCU_PG_BIN ?? (binSmarte && await access(binSmarte).then(() => true, () => false) ? binSmarte : undefined);
  const pgCtl = (...args: string[]) => commandePostgres(bin, "pg_ctl", ["-D", donneesPostgres, ...args]);
  let posteDemarre = false;
  let app: FastifyInstance | undefined;
  let pool: pg.Pool | undefined;
  let arret: Promise<void> | undefined;

  function fermer() {
    return arret ??= (async () => {
      try {
        await app?.close();
      } finally {
        await pool?.end();
        if (posteDemarre) verifierCommande(pgCtl("-m", "fast", "-w", "stop"));
      }
    })();
  }

  try {
    if (!(await lireSiPresent(join(donneesPostgres, "PG_VERSION")))) {
      const fichierMotDePasse = join(dossier, "initialisation.txt");
      await writeFile(fichierMotDePasse, configuration.postgres, { mode: 0o600 });
      try {
        verifierCommande(commandePostgres(bin, "initdb", [
          "-D", donneesPostgres, "-U", "postgres", "-A", "scram-sha-256", "--no-locale", "-E", "UTF8", "--pwfile", fichierMotDePasse,
        ]));
      } finally {
        await rm(fichierMotDePasse, { force: true });
      }
    }
    if (pgCtl("status").status !== 0) {
      verifierCommande(commandePostgres(bin, "pg_ctl", [
        "-D", donneesPostgres, "-l", join(dossier, "postgres.log"), "-o", `-h ${hote} -p ${portPostgres}`, "-w", "start",
      ], true));
      posteDemarre = true;
    }

    const initialisation = new pg.Client({ connectionString: urlBase("postgres", "postgres", configuration.postgres) });
    await initialisation.connect();
    try {
      await initialisation.query("select pg_advisory_lock(727013)");
      await verifierPort();
      const basePrete = (await lireSiPresent(fichierBase))?.trim();
      const nomBase = basePrete || `apercu_${randomBytes(6).toString("hex")}`;
      const adminUrl = urlBase(nomBase, "postgres", configuration.postgres);
      if (!basePrete) await initialisation.query(`create database ${initialisation.escapeIdentifier(nomBase)}`);
      await migrer(adminUrl, configuration.application);
      pool = new pg.Pool({ connectionString: urlBase(nomBase, "erp_app", configuration.application) });
      const options: OptionsServeur = {
        cleSecrets: Buffer.from(configuration.chiffrement, "base64"), urlPublique: url,
        prestatairesPaiement: [prestataireFactice(configuration.postgres)],
        prestataireMessages: prestataireMessagesFactice(),
      };
      if (!basePrete) {
        const poolAdmin = new pg.Pool({ connectionString: adminUrl });
        const appPeuplement = await creerServeur(pool, options);
        try {
          await peupler(appPeuplement, poolAdmin);
          await writeFile(fichierBase, nomBase);
        } finally {
          await appPeuplement.close();
          await poolAdmin.end();
        }
      }
      if (integrationGlomari) {
        const admin = new pg.Client({ connectionString: adminUrl });
        await admin.connect();
        try {
          const { rows: [org] } = await admin.query("select id from organisations where slug = $1", [organisation]);
          const fichier = join(dossier, "glomari.json");
          const existante = await lireSiPresent(fichier);
          const jeton = existante ? (JSON.parse(existante) as { jeton: string }).jeton : randomBytes(32).toString("base64url");
          options.glomari = { organisationId: org.id, jeton };
          const contexte = { ...options.glomari, url };
          await writeFile(fichier, JSON.stringify(contexte), { mode: 0o600 });
        } finally {
          await admin.end();
        }
      }
      app = await creerServeur(pool, options);
      await app.listen({ host: hote, port });
    } finally {
      await initialisation.end();
    }

    console.log(`SMARTE Démonstration — ${urlConnexion}\nOrganisation : ${organisation}\nE-mail : ${email}\nMot de passe de démonstration : ${motDePasseDemo}`);
    for (const signal of ["SIGINT", "SIGTERM"] as const) {
      process.once(signal, () => { fermer().catch((erreur) => { console.error(erreur); process.exitCode = 1; }); });
    }
  } catch (erreur) {
    await fermer();
    throw erreur;
  }
}

try {
  await verifierPort();
  await demarrerApercu();
} catch (erreur) {
  if (!portOccupe(erreur)) throw erreur;
  await signalerPortOccupe();
}
