import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { access, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer as creerRelaisHttp, type Server } from "node:http";
import { createServer as creerSondePort } from "node:net";
import { join, resolve } from "node:path";
import type { FastifyInstance, HTTPMethods } from "fastify";
import pg from "pg";
import { prestataireMessagesFactice } from "../src/messages.js";
import { migrer } from "../src/migrations.js";
import { prestataireFactice } from "../src/paiementenligne.js";
import { provisionnerLieuxGlomari, provisionnerOrganisation, STRUCTURE_SGC } from "../src/provisionnement.js";
import { creerServeur, type OptionsServeur } from "../src/serveur.js";

const hote = "127.0.0.1";
const apercuVitrines = process.argv.includes("--vitrines");
const integrationGlomari = apercuVitrines || process.env.SMARTE_APERCU_GLOMARI === "1";
const port = Number(process.env.SMARTE_APERCU_PORT ?? (apercuVitrines ? 3104 : integrationGlomari ? 3101 : 3100));
const portPostgres = Number(process.env.SMARTE_APERCU_PG_PORT ?? (integrationGlomari ? 55424 : 55421));
const url = `http://${hote}:${port}`;
const dossier = resolve(import.meta.dirname, "..", process.env.SMARTE_APERCU_DOSSIER
  || (integrationGlomari ? ".glomari-local/smarte" : ".apercu"));
const donneesPostgres = join(dossier, "postgres");
const fichierConfiguration = join(dossier, "configuration.json");
const fichierBase = join(dossier, "base.txt");
const binSmarte = process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "SmarteBase", "pgsql", "bin");
const organisation = "demo";
const urlConnexion = `${url}/?organisation=${organisation}`;
const urlVitrine = `${url}/marketplaces/glomari.html`;
const portAncienneVitrine = Number(process.env.SMARTE_APERCU_RELAIS_PORT ?? 3103);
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
    if (apercuVitrines) console.log(`GLOMARI : ${urlVitrine}\nGTA : ${url}/marketplaces/gta.html`);
    return;
  }
  console.error(`Le port ${port} est déjà utilisé. Choisis un autre port avec SMARTE_APERCU_PORT.`);
  process.exitCode = 1;
}

const identifiantProduit = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const desinstallerAncienneVitrine = `
  self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
  self.addEventListener("activate", (event) => event.waitUntil((async () => {
    const noms = await caches.keys();
    await Promise.all(noms.filter((nom) => nom.startsWith("glomari-")).map((nom) => caches.delete(nom)));
    await self.registration.unregister();
  })()));
`;

async function demarrerRelaisVitrine(): Promise<Server> {
  const relais = creerRelaisHttp((req, rep) => {
    const chemin = req.url?.startsWith("/") ? req.url : "/";
    const ancienne = new URL(`http://${hote}:${portAncienneVitrine}${chemin}`);
    if (ancienne.pathname === "/sw.js" && (req.method === "GET" || req.method === "HEAD")) {
      rep.writeHead(200, { "Content-Type": "application/javascript", "Cache-Control": "no-store" }).end(desinstallerAncienneVitrine);
      return;
    }
    if ((req.method !== "GET" && req.method !== "HEAD") || /^\/(api|marketplace)(\/|$)/.test(ancienne.pathname)) {
      rep.writeHead(410).end();
      return;
    }
    const destination = new URL(urlVitrine);
    const segments = ancienne.pathname.split("/").filter(Boolean);
    if (segments[0] === "fr" || segments[0] === "en") segments.shift();
    const [section, identifiant] = segments;
    const jeton = ancienne.searchParams.get("jeton") ?? "";
    if ((section === "suivi" || section === "commande") && identifiant && /^WEB-\d{4}-\d{6}$/.test(identifiant) && /^[\w-]{43}$/.test(jeton)) {
      destination.hash = new URLSearchParams({ suivi: identifiant, jeton }).toString();
    } else if (section === "panier" || section === "commande") {
      destination.hash = "panier";
    } else if (section === "boutique" || section === "produits") {
      const variante = ancienne.searchParams.get("variante") ?? "";
      const produit = identifiantProduit.test(variante) ? variante : identifiant?.slice(-36);
      if (section === "produits" && produit && identifiantProduit.test(produit)) destination.searchParams.set("produit", produit.toLowerCase());
      else destination.hash = "catalogue";
    } else if (section && ["formation", "affiliation", "entreprises", "revendeur", "franchise"].includes(section)) {
      destination.hash = "business";
    }
    rep.writeHead(308, { Location: destination.href, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }).end();
  });
  await new Promise<void>((resolve, reject) => {
    relais.once("error", reject);
    relais.listen(portAncienneVitrine, hote, () => {
      relais.removeListener("error", reject);
      resolve();
    });
  });
  return relais;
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
  const cours = await api("POST", "/cours", { entiteId: gta, titre: "Premiers pas en e-commerce",
    description: "Préparer un premier catalogue en ligne et organiser le suivi des produits à vendre." });
  await api("POST", `/cours/${cours.id}/lecons`, { titre: "Préparer son catalogue", contenu: "Lister ses produits, leurs prix et les quantités disponibles." });
  await api("PATCH", `/cours/${cours.id}`, { publie: true });
  await api("PUT", `/cours/${cours.id}/boutique`, { enBoutique: true, prix: 65000 });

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
  let maison: Id | undefined;
  let cuisine: Id | undefined;
  if (integrationGlomari) {
    const parent = await api("POST", "/categories-articles", { entiteId: glomari, nom: "Maison" });
    const famille = await api("POST", "/categories-articles", { entiteId: glomari, nom: "Cuisine", parentId: parent.id });
    [maison, cuisine] = [parent, famille];
    await api("PUT", "/produits/" + mixeur.id + "/classement", { categorieId: famille.id });
    const violet = await api("POST", "/produits/" + mixeur.id + "/variantes", {
      code: "MIX-VIOLET-DEMO", attributs: { Couleur: "violet" }, prixVente: 47500,
    });
    await api("POST", "/stocks/mouvements", { entiteId: mall, produitId: violet.id, type: "entree", quantite: 4, coutUnitaire: 28000 });
  }
  const robot = await api("POST", "/produits", {
    entiteId: glomari, code: "ROB-DEMO", nom: "Robot pâtissier", suiviStock: true, prixVente: 85000,
  });
  if (maison && cuisine) {
    // Cartes de la vitrine (specs/011) : deux univers de la taxonomie et des avis publiés sur le mixeur, données fictives.
    const petit = await api("POST", "/categories-articles", { entiteId: glomari, nom: "Petit électroménager", parentId: maison.id });
    await api("PUT", "/produits/" + robot.id + "/classement", { categorieId: petit.id });
    for (const [code, categorieErpId] of [["CUI-MIXEURS-ET-BLENDERS", cuisine.id], ["ELM-PETIT-ELECTROMENAGER-ET-ACCESSOIRES", petit.id]]) {
      await api("PUT", "/catalogue-intelligence/taxonomie/rattachement", { branche: glomari, code, categorieErpId });
    }
    const client = await poolAdmin.connect();
    try {
      await client.query("begin");
      await client.query("select set_config('app.organisation_id', $1, true)", [organisationId]);
      for (const [nom, note, commentaire] of [["Awa Démo", 5, "Puissant et facile à nettoyer."], ["Paul Démo", 4, "Bon mixeur pour la maison."]] as const) {
        await client.query(
          `with t as (insert into tiers (organisation_id, type, nom, roles, branche_id) values ($1, 'personne', $2, '{client}', $3) returning id),
           d as (insert into demandes_retour (organisation_id, entite_id, code, cible_type, cible, source_type, source_id, tiers_id, repondu_le)
                 select $1, $3, md5(random()::text), 'commande', 'Commande de démonstration', 'colis', gen_random_uuid(), t.id, now() from t returning id)
           insert into retours_clients (organisation_id, demande_id, produit_id, note, commentaire, statut)
           select $1, d.id, $4, $5, $6, 'publie' from d`,
          [organisationId, nom, glomari, mixeur.id, note, commentaire],
        );
      }
      await client.query("commit");
    } catch (erreur) {
      await client.query("rollback");
      throw erreur;
    } finally {
      client.release();
    }
  }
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
  let relaisVitrine: Server | undefined;
  let pool: pg.Pool | undefined;
  let arret: Promise<void> | undefined;

  function fermer() {
    return arret ??= (async () => {
      try {
        const relais = relaisVitrine;
        await Promise.all([
          app?.close(),
          relais && new Promise<void>((resolve, reject) => relais.close((erreur) => erreur ? reject(erreur) : resolve())),
        ]);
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
        vitrines: { organisation, recette: true },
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
      if (integrationGlomari && !apercuVitrines) {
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
      if (apercuVitrines) {
        try {
          relaisVitrine = await demarrerRelaisVitrine();
        } catch (erreur) {
          if (!portOccupe(erreur)) throw erreur;
          console.warn(`Le port de l’ancienne vitrine (${portAncienneVitrine}) est occupé. GLOMARI répond sur ${urlVitrine}.`);
        }
      }
    } finally {
      await initialisation.end();
    }

    console.log(`SMARTE Démonstration — ${urlConnexion}\nOrganisation : ${organisation}\nE-mail : ${email}\nMot de passe de démonstration : ${motDePasseDemo}`);
    if (apercuVitrines) console.log(`GLOMARI : ${urlVitrine}\nGTA : ${url}/marketplaces/gta.html`);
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
