import type { HTTPMethods } from "fastify";

type Id = { id: string };
export type Appel = <T = Id>(method: HTTPMethods, url: string, corps?: object) => Promise<T>;

/** Organisation, branches et lieux où créer les données. */
export interface Cibles {
  organisationId: string;
  gta: string;
  glomari: string;
  mall: string;
  agence: string;
}

/**
 * Données métier fictives, communes à la copie de démonstration et au serveur d'essai : formation GTA, boutique GLOMARI
 * ouverte, articles en stock, commande en ligne, précommande, achat, facture réglée et ticket. Aucun compte n'est créé.
 * `api` agit avec la session d'un administrateur ; `appelPublic` passe sans session, comme la Marketplace.
 */
export async function peuplerDonneesFictives(api: Appel, appelPublic: Appel, { organisationId, gta, glomari, mall, agence }: Cibles) {
  const jour = (decalage = 0) => new Date(Date.now() + 3_600_000 + decalage * 86_400_000).toISOString().slice(0, 10);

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
  const robot = await api("POST", "/produits", {
    entiteId: glomari, code: "ROB-DEMO", nom: "Robot pâtissier", suiviStock: true, prixVente: 85000,
  });
  for (const [entiteId, quantite] of [[mall, 24], [agence, 12]] as const) {
    await api("POST", "/stocks/mouvements", { entiteId, produitId: mixeur.id, type: "entree", quantite, coutUnitaire: 28000 });
  }
  await appelPublic("POST", `/marketplace/${organisationId}/commandes`, {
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
  return { mixeur: mixeur.id, robot: robot.id };
}
