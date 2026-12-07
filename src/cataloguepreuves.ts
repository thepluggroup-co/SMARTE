import type { DonneesCatalogue, PreuveCatalogue } from "./cataloguefiches.js";

export function gtinValide(code: string): boolean {
  if (!/^(?:[0-9]{8}|[0-9]{12,14})$/.test(code)) return false;
  const chiffres = [...code].reverse().map(Number);
  return chiffres.reduce((total, valeur, position) => total + valeur * (position % 2 === 1 ? 3 : 1), 0) % 10 === 0;
}

export function dateCatalogue(valeur: unknown): valeur is string {
  if (typeof valeur !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return false;
  const date = new Date(valeur);
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === valeur;
}

export function preuveCatalogue(valeur: unknown): valeur is PreuveCatalogue {
  if (!valeur || typeof valeur !== "object") return false;
  const preuve = valeur as Partial<PreuveCatalogue>;
  return typeof preuve.type === "string" && /^[a-z][a-z_]{0,39}$/.test(preuve.type)
    && typeof preuve.reference === "string" && preuve.reference.trim().length > 0 && preuve.reference.length <= 1000
    && dateCatalogue(preuve.date) && (preuve.expireLe === undefined || (dateCatalogue(preuve.expireLe) && preuve.expireLe >= preuve.date))
    && (preuve.montant === undefined || (Number.isSafeInteger(preuve.montant) && preuve.montant >= 0 && preuve.devise === "XAF"))
    && (preuve.devise === undefined || preuve.devise === "XAF")
    && (preuve.nature === undefined || ["observe", "estime", "valide"].includes(preuve.nature))
    && [preuve.canal, preuve.unite, preuve.zone].every((x) => x === undefined || (typeof x === "string" && x.trim().length > 0 && x.length <= 120));
}

export function preuvesManquantes(fiche: DonneesCatalogue, jour: string): string[] {
  const attendues = ["identite", "prix", "fournisseur", "remise"];
  if (fiche.variantes.some((v) => v.gtin)) attendues.push("gtin");
  if (fiche.famille.startsWith("ALI-")) attendues.push("conformite");
  if (fiche.details?.chaineDuFroid === true) attendues.push("chaine_du_froid");
  const valides = new Set(fiche.preuves?.filter((p) => p.date <= jour && (!p.expireLe || p.expireLe >= jour)).map((p) => p.type));
  return attendues.filter((p) => !valides.has(p));
}
