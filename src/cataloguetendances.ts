import type { DonneesCatalogue } from "./cataloguefiches.js";

const poids = { demande: 25, pertinence: 25, accessibilite: 15, attractivite: 15, innovation: 10, approvisionnement: 10 } as const;

export function qualificationTendance(fiche: DonneesCatalogue, jour: string) {
  const valeurs = fiche.details?.tendance;
  const preuves = (fiche.preuves ?? []).filter((p) => p.type === "tendance" && p.date <= jour && (!p.expireLe || p.expireLe >= jour));
  if (!valeurs || typeof valeurs !== "object" || Array.isArray(valeurs) || !preuves.length) return { etat: "potentielle", score: null, preuves };
  const scores = valeurs as Record<string, unknown>;
  let total = 0;
  for (const [cle, facteur] of Object.entries(poids)) {
    const valeur = scores[cle];
    if (typeof valeur !== "number" || !Number.isFinite(valeur) || valeur < 0 || valeur > 100) return { etat: "potentielle", score: null, preuves };
    total += valeur * facteur;
  }
  return { etat: "documentee", version: 1, score: Math.round(total / 100), preuves,
    confiance: preuves.length > 1 ? "documentee" : "limitee" };
}
