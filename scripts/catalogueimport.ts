import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const [action, cible, empreinte] = process.argv.slice(2);
const url = new URL(process.env.SMARTE_CATALOGUE_URL ?? "http://127.0.0.1:3194");
const jeton = process.env.SMARTE_CATALOGUE_JETON;
const actions = ["preparer", "appliquer", "apercu-annulation", "annuler", "exporter"];
if (!action || !actions.includes(action) || !cible || !jeton) {
  throw new Error("Attendus : action, fichier ou identifiant de lot, empreinte si nécessaire, et SMARTE_CATALOGUE_JETON.");
}
if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
  throw new Error("Utilisez une URL HTTPS ou un aperçu local.");
}

async function requete(chemin: string, data?: unknown) {
  const reponse = await fetch(new URL(`/catalogue-intelligence/${chemin}`, url), {
    method: data ? "POST" : "GET", redirect: "error",
    headers: { authorization: `Bearer ${jeton}`, ...(data ? { "content-type": "application/json" } : {}) },
    body: data ? JSON.stringify(data) : undefined,
  });
  const r = await reponse.json();
  if (!reponse.ok) throw new Error(JSON.stringify(r));
  return r;
}

if (action === "preparer") {
  console.log(JSON.stringify(await requete("imports", JSON.parse(await readFile(cible, "utf8"))), null, 2));
} else if (action === "exporter") {
  const { fichiers, tableur } = await requete("exports") as { fichiers: Record<string, unknown>; tableur: string[][] };
  await mkdir(cible, { recursive: true });
  for (const [nom, donnee] of Object.entries(fichiers)) {
    if (/^[a-z-]+\.json$/.test(nom)) await writeFile(join(cible, nom), JSON.stringify(donnee, null, 2) + "\n");
  }
  const cellule = (s: string) => `"${(/^(\s*[=+\-@]|[\t\r])/.test(s) ? "'" + s : s).replaceAll('"', '""')}"`;
  await writeFile(join(cible, "catalogue-master.csv"), "\uFEFF" + tableur.map((l) => l.map(cellule).join(";")).join("\r\n"));
  console.log("Exports JSON et CSV disponibles dans " + cible);
} else {
  const commande = action === "appliquer" ? "appliquer" : "annuler";
  const data = action === "apercu-annulation" ? { apercu: true } : { empreinte };
  if (!/^[0-9a-f-]{36}$/i.test(cible) || (!("apercu" in data) && !empreinte)) throw new Error("Lot ou empreinte invalide.");
  console.log(JSON.stringify(await requete(`imports/${cible}/${commande}`, data), null, 2));
}
