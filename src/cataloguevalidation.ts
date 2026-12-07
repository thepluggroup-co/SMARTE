import type { Client } from "./base.js";
import { fichierModeleCatalogue, fichierNoticeCatalogue, typesRelationCatalogue, type DonneesCatalogue } from "./cataloguefiches.js";
import { gtinValide, preuveCatalogue } from "./cataloguepreuves.js";
import { taxonomieCatalogue } from "./cataloguetaxonomie.js";
import { definitionsCatalogue, validerValeurCatalogue } from "./catalogueattributs.js";

export type DiagnosticCatalogue = { ligne: number; champ: string; code: string; gravite: "erreur" | "information"; message: string };

export function canonique(valeur: unknown): unknown {
  if (Array.isArray(valeur)) return valeur.map(canonique);
  if (!valeur || typeof valeur !== "object") return valeur;
  return Object.fromEntries(Object.entries(valeur).sort(([a], [b]) => a.localeCompare(b, "en")).map(([k, v]) => [k, canonique(v)]));
}

function ficheObjet(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === "object" && !Array.isArray(x);
}

const cleValide = (s: unknown) => typeof s === "string" && /^[a-z0-9][a-z0-9-]{0,119}$/.test(s);
const texte = (s: unknown, max: number) => typeof s === "string" && s.trim().length > 0 && s.length <= max;
const uuid = (s: unknown) => typeof s === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s);
const valeurAttribut = (a: unknown) => texte(a, 200) || typeof a === "boolean" || (typeof a === "number" && Number.isFinite(a));
const skuPresent = (f: DonneesCatalogue | undefined, code: string) => Array.isArray(f?.variantes)
  && f.variantes.some((v) => typeof v?.code === "string" && v.code.toUpperCase() === code.toUpperCase());

export async function controlerLot(c: Client, branche: string, fiches: unknown[]) {
  const taxonomie = new Set((await taxonomieCatalogue(c, branche)).filter((n) => n.rang >= 2 && n.actif !== false).map((n) => n.code));
  const definitions = await definitionsCatalogue(c, branche);
  const { rows: existantes } = await c.query<{ cle: string; slug: string; revision: number; donnees: DonneesCatalogue; publication: DonneesCatalogue | null }>(
    "select cle, slug, revision, donnees, publication from catalogue_fiches where branche_id = $1", [branche],
  );
  const versions = new Map(existantes.map((f) => [f.cle, f.revision]));
  const slugs = new Map<string, string>();
  const sku = new Map<string, string>();
  const gtin = new Map<string, string>();
  for (const f of existantes) {
    slugs.set(f.slug, f.cle);
    if (f.publication) slugs.set(f.publication.slug, f.cle);
    for (const v of [...f.donnees.variantes, ...(f.publication?.variantes ?? [])]) {
      sku.set(v.code.toUpperCase(), f.cle);
      if (v.gtin) gtin.set(v.gtin, v.code.toUpperCase());
    }
  }
  const { rows: alias } = await c.query<{ slug: string; cle: string }>(
    "select a.slug, f.cle from catalogue_alias a join catalogue_fiches f on f.id = a.fiche_id where a.branche_id = $1", [branche],
  );
  for (const a of alias) slugs.set(a.slug, a.cle);
  const dossiers = new Map(existantes.map(({ cle, donnees }) => [cle, donnees]));
  for (const f of fiches) if (ficheObjet(f) && typeof f.cle === "string") dossiers.set(f.cle, f as unknown as DonneesCatalogue);
  const lues = new Set<string>();
  const codes = new Set<string>();
  const diagnostics: DiagnosticCatalogue[] = [];

  fiches.forEach((brut, position) => {
    const note = (champ: string, code: string, message: string, gravite: DiagnosticCatalogue["gravite"] = "erreur") =>
      diagnostics.push({ ligne: position + 1, champ, code, gravite, message });
    if (!ficheObjet(brut)) {
      note("fiche", "invalide", "La ligne doit contenir un objet produit.");
      return;
    }
    const f = brut as unknown as DonneesCatalogue;
    if (!cleValide(f.cle) || lues.has(f.cle)) note("cle", "invalide", "Clé produit invalide ou dupliquée.");
    lues.add(f.cle);
    if (!cleValide(f.slug) || (slugs.has(f.slug) && slugs.get(f.slug) !== f.cle)) note("slug", "invalide", "Adresse de fiche invalide ou déjà utilisée.");
    slugs.set(f.slug, f.cle);
    if (!texte(f.nom, 200)) note("nom", "invalide", "Renseignez le nom du produit.");
    if (!taxonomie.has(f.famille)) note("famille", "introuvable", "Famille commerciale inconnue.");
    if (f.categoriesSecondaires !== undefined && (!Array.isArray(f.categoriesSecondaires) || f.categoriesSecondaires.length > 12
      || new Set(f.categoriesSecondaires).size !== f.categoriesSecondaires.length
      || f.categoriesSecondaires.some((s) => s === f.famille || !taxonomie.has(s)))) {
      note("categoriesSecondaires", "invalide", "Vérifiez les familles secondaires.");
    }
    if (f.details !== undefined && !ficheObjet(f.details)) note("details", "invalide", "Les caractéristiques doivent être un objet.");
    if (f.demo !== undefined && typeof f.demo !== "boolean") note("demo", "invalide", "Indiquez vrai ou faux.");
    if (f.marque !== undefined && !texte(f.marque, 100)) note("marque", "invalide", "Marque invalide.");
    if (f.modele !== undefined && !texte(f.modele, 120)) note("modele", "invalide", "Modèle invalide.");
    if (f.description !== undefined && !texte(f.description, 5000)) note("description", "invalide", "Description invalide.");
    if (f.usages !== undefined && (!Array.isArray(f.usages) || f.usages.length > 30 || f.usages.some((u) => !texte(u, 120)))) note("usages", "invalide", "Usages invalides.");
    if (f.relations !== undefined) {
      if (!Array.isArray(f.relations) || f.relations.length > 50) note("relations", "invalide", "Vérifiez la liste de relations.");
      else for (const [i, r] of f.relations.entries()) {
        const champ = `relations.${i + 1}`;
        const cible = typeof r === "string" ? r : r?.cible;
        if (typeof cible !== "string" || !cleValide(cible) || cible === f.cle || !dossiers.has(cible)) {
          note(typeof r === "string" ? "relations" : champ, "orpheline", "Une relation vise une fiche inexistante ou elle-même.");
          continue;
        }
        if (typeof r === "string") continue;
        if (!typesRelationCatalogue.includes(r.type) || !texte(r.justification, 500)
          || (r.skuSource !== undefined && (typeof r.skuSource !== "string" || !skuPresent(f, r.skuSource)))
          || (r.skuCible !== undefined && (typeof r.skuCible !== "string" || !skuPresent(dossiers.get(cible), r.skuCible)))) {
          note(champ, "invalide", "Vérifiez le type de relation, sa justification et les SKU associés.");
        }
        if (!texte(r.preuve, 1000) || !Array.isArray(f.preuves) || !f.preuves.some((p) => p?.type === "relation" && p.reference === r.preuve)) {
          note(champ, "invalide", "Reliez cette recommandation à une preuve de type relation du dossier.");
        }
      }
    }
    if (f.preuves !== undefined && (!Array.isArray(f.preuves) || f.preuves.length > 40 || f.preuves.some((p) => !preuveCatalogue(p)))) {
      note("preuves", "invalide", "Une preuve ou une date est invalide.");
    }
    if (!Array.isArray(f.preuves) || f.preuves.length === 0) note("preuves", "manquantes", "La fiche restera à qualifier.", "information");
    if (!Array.isArray(f.variantes) || f.variantes.length < 1 || f.variantes.length > 80) {
      note("variantes", "invalide", "Renseignez entre un et 80 SKU.");
      return;
    }
    const combinaisons = new Set<string>();
    for (const [i, v] of f.variantes.entries()) {
      const champ = `variantes.${i + 1}`;
      if (!v || !texte(v.code, 100) || !/^[a-z0-9][a-z0-9_.-]*$/i.test(v.code)) {
        note(champ, "invalide", "Code SKU invalide.");
        continue;
      }
      const code = v.code.toUpperCase();
      if (codes.has(code) || (sku.has(code) && sku.get(code) !== f.cle)) note(champ, "duplique", "SKU dupliqué.");
      codes.add(code);
      if (v.produitId !== undefined && !uuid(v.produitId)) note(champ, "invalide", "Identifiant ERP invalide.");
      if (v.gtin !== undefined && (typeof v.gtin !== "string" || !gtinValide(v.gtin))) note(champ, "invalide", "GTIN invalide.");
      else if (v.gtin && gtin.has(v.gtin) && gtin.get(v.gtin) !== code) note(champ, "duplique", "GTIN déjà rattaché à un SKU.");
      if (v.gtin) gtin.set(v.gtin, code);
      if (v.dimensions !== undefined && (!ficheObjet(v.dimensions) || !texte(v.dimensions.preuve, 1000)
        || ![v.dimensions.largeurMm, v.dimensions.profondeurMm, v.dimensions.hauteurMm].every((n) => Number.isSafeInteger(n) && n > 0)
        || !Array.isArray(f.preuves) || !f.preuves.some((p) => p?.type === "dimensions" && p.reference === v.dimensions?.preuve))) {
        note(`${champ}.dimensions`, "invalide", "Indiquez trois longueurs en millimètres et une preuve de dimensions du dossier.");
      }
      if (v.modele3d !== undefined && (!ficheObjet(v.modele3d) || typeof v.modele3d.fichier !== "string"
        || !fichierModeleCatalogue.test(v.modele3d.fichier) || !texte(v.modele3d.preuve, 1000)
        || !Array.isArray(f.preuves) || !f.preuves.some((p) => p?.type === "media" && p.reference === v.modele3d?.preuve))) {
        note(`${champ}.modele3d`, "invalide", "Indiquez un fichier GLB et une preuve de droits média du dossier.");
      }
      if (v.notice !== undefined && (!ficheObjet(v.notice) || typeof v.notice.fichier !== "string"
        || !fichierNoticeCatalogue.test(v.notice.fichier) || !texte(v.notice.preuve, 1000)
        || !Array.isArray(f.preuves) || !f.preuves.some((p) => p?.type === "notice" && p.reference === v.notice?.preuve))) {
        note(`${champ}.notice`, "invalide", "Indiquez un PDF et la preuve de diffusion de cette notice.");
      }
      if (v.attributs !== undefined && (!ficheObjet(v.attributs) || Object.keys(v.attributs).length > 30
        || Object.entries(v.attributs).some(([k, a]) => !texte(k, 80)
          || !(valeurAttribut(a) || (Array.isArray(a) && a.length <= 20 && a.length > 0 && a.every(valeurAttribut)))))) {
        note(champ, "invalide", "Un attribut de variante est invalide.");
      }
      for (const definition of definitions.filter((d) => d.famille === f.famille)) {
        if (!validerValeurCatalogue(definition, v.attributs?.[definition.nom])) {
          note(`${champ}.attributs.${definition.nom}`, "invalide", "Vérifiez le type, le nombre de valeurs ou la présence de cet attribut.");
        }
      }
      const combinaison = JSON.stringify(canonique(v.attributs ?? {}));
      if (combinaisons.has(combinaison)) note(champ, "duplique", "Attributs de variante déjà présents.");
      combinaisons.add(combinaison);
    }
  });
  const cibles = fiches.flatMap((f) => ficheObjet(f) && typeof f.cle === "string" ? [{ cle: f.cle, revision: versions.get(f.cle) ?? null }] : []);
  return { diagnostics, cibles };
}
