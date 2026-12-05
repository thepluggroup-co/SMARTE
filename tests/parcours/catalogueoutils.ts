import type { APIRequestContext } from "@playwright/test";

export async function jetonRecette(requete: APIRequestContext, utilisateur = "direction") {
  const r = await requete.post("/connexion", { data: {
    organisation: "demo", email: `${utilisateur}@demo.test`, motDePasse: "Smarte-Demo-3100",
  } });
  if (!r.ok()) throw new Error(`Connexion de recette refusée (${r.status()}).`);
  return (await r.json() as { jeton: string }).jeton;
}

export async function referencesVitrine(requete: APIRequestContext) {
  const contexte = await requete.get("/marketplaces/contexte");
  if (!contexte.ok()) throw new Error(`Contexte de vitrine indisponible (${contexte.status()}).`);
  const { organisationId } = await contexte.json() as { organisationId: string };
  const catalogue = await requete.get(`/marketplace/${organisationId}/catalogue?branche=GLOMARI`);
  if (!catalogue.ok()) throw new Error(`Catalogue de recette indisponible (${catalogue.status()}).`);
  return await catalogue.json() as { catalogue: { id: string; code: string; nom: string }[] };
}

export const adresseRelais = () => `http://127.0.0.1:${process.env.SMARTE_RECETTE_RELAIS_PORT ?? "3193"}`;
