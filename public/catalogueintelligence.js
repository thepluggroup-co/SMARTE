"use strict";

const ETATS_CATALOGUE = { demo: "Démonstration", brouillon: "Brouillon", non_verifie: "À vérifier", verifie: "Vérifié",
  approuve: "Approuvé", publie: "Publié", archive: "Archivé" };
const ACTIONS_CATALOGUE = {
  brouillon: [["soumettre", "Soumettre"]], non_verifie: [["verifier", "Vérifier"], ["corriger", "Demander une correction"]],
  verifie: [["approuver", "Approuver"], ["corriger", "Demander une correction"]],
  approuve: [["publier", "Publier"], ["corriger", "Demander une correction"]],
};
const ROUTE_CATALOGUE = "/catalogue-intelligence";

function lignesQualification(rangs) {
  const entetes = (rangs[0] || []).map(sansAccent);
  const colonnes = ["Cle", "Slug", "Nom", "Famille", "SKU"].map(sansAccent);
  if (colonnes.some((c) => !entetes.includes(c))) throw Object.assign(new Error(), { code: "import_colonnes" });
  const parents = new Map();
  function json(texte, defaut) {
    if (!texte) return defaut;
    try { return JSON.parse(texte); }
    catch { throw Object.assign(new Error(), { code: "donnees_invalides" }); }
  }
  for (const rang of rangs.slice(1)) {
    const lire = (c) => String(rang[entetes.indexOf(sansAccent(c))] ?? "").trim();
    const cle = lire("Cle");
    const f = { cle, slug: lire("Slug"), nom: lire("Nom"), famille: lire("Famille"), marque: lire("Marque") || undefined,
      modele: lire("Modele") || undefined, description: lire("Description") || undefined,
      preuves: json(lire("Preuves JSON"), []), relations: json(lire("Relations JSON"), []),
      demo: lire("Statut") === "demo", variantes: [] };
    const precedent = parents.get(cle);
    if (precedent && ["slug", "nom", "famille", "marque", "modele", "description", "demo", "preuves", "relations"].some(
      (champ) => JSON.stringify(precedent[champ]) !== JSON.stringify(f[champ]))) {
      throw Object.assign(new Error(), { code: "catalogue_parent_conflit" });
    }
    const parent = precedent || f;
    parent.variantes.push({ code: lire("SKU"), produitId: lire("Produit ERP") || undefined,
      gtin: lire("GTIN") || undefined, attributs: json(lire("Attributs JSON"), {}),
      dimensions: json(lire("Dimensions JSON"), undefined) });
    parents.set(cle, parent);
  }
  return [...parents.values()];
}

async function ecranCatalogueIntelligence(message, lot, apres) {
  const [liste, taxonomie, qualite] = await Promise.all([
    api("GET", `${ROUTE_CATALOGUE}/fiches${apres ? `?apres=${encodeURIComponent(apres)}` : ""}`),
    api("GET", `${ROUTE_CATALOGUE}/taxonomie`),
    api("GET", `${ROUTE_CATALOGUE}/indicateurs`),
  ]);
  const familles = new Map(taxonomie.taxonomie.map((n) => [n.code, n.nom]));
  const exporter = async (format) => {
    const r = await api("GET", `${ROUTE_CATALOGUE}/exports`);
    if (format === "Excel") fichierExcel("cataloguemaster", "Catalogue", r.tableur, { grasses: [0] });
    else fichierCsv("cataloguemaster", r.tableur);
  };
  const controls = (f) => h("tr", {}, h("td", {}, f.nom), h("td", {}, familles.get(f.famille) || f.famille),
    h("td", {}, ETATS_CATALOGUE[f.statut]), h("td", {}, String(f.revision)),
    h("td", {}, h("button", { class: "discret", onclick: () => voirDossierCatalogue(f.id) }, "Ouvrir")));
  vue(enteteStock("qualification", message), panneauQualiteCatalogue(qualite, taxonomie.taxonomie.filter((n) => n.rang === 1)),
    h("section", { class: "carte" }, h("h2", {}, "Qualification GLOMARI"),
      h("p", {}, "Préparez un lot JSON, Excel ou CSV et vérifiez ses diagnostics avant l’application."),
      formulaire(async (v, formulaireImport) => {
        const fichier = formulaireImport.querySelector("input[type=file]").files[0];
        if (fichier.size > 5 * 1024 * 1024) throw Object.assign(new Error(), { code: "donnees_invalides" });
        let corps;
        if (fichier.name.toLowerCase().endsWith(".json")) {
          try { corps = JSON.parse(await fichier.text()); }
          catch { throw Object.assign(new Error(), { code: "fichier_illisible" }); }
        } else corps = { versionSchema: 1, origine: fichier.name, fiches: lignesQualification(await lireTableur(fichier)) };
        const r = await api("POST", `${ROUTE_CATALOGUE}/imports`, corps);
        await ecranCatalogueIntelligence(undefined, r, apres);
      }, [h("label", {}, "Lot de qualification", h("input", { type: "file", accept: ".json,.csv,.xlsx", required: true }))], "Préparer le lot"),
      formulaire(async (v) => {
        const r = await api("GET", `${ROUTE_CATALOGUE}/imports/${encodeURIComponent(v.reference.trim())}`);
        await ecranCatalogueIntelligence(undefined, r, apres);
      }, [h("label", {}, "Référence du lot", h("input", { name: "reference", required: "", maxlength: "36",
        pattern: "[0-9a-fA-F\\-]{36}", value: lot?.id || "" }))], "Consulter un lot"),
      lot ? panneauLotCatalogue(lot, apres) : null),
    h("section", { class: "carte" }, h("h2", {}, "Dossiers du catalogue"),
      h("div", { class: "actions" }, ...["Excel", "CSV"].map((f) => h("button", { type: "button", class: "discret", onclick: () => exporter(f) }, f))),
      liste.fiches.length ? h("table", {}, h("thead", {}, h("tr", {}, ...["Produit", "Famille", "État", "Révision", "Dossier"].map((l) => h("th", {}, l)))),
        h("tbody", {}, ...liste.fiches.map(controls))) : h("p", {}, "Aucun dossier."),
      liste.apres ? h("button", { class: "discret", onclick: () => ecranCatalogueIntelligence(undefined, lot, liste.apres) }, "Page suivante") : null,
      apres ? h("button", { class: "discret", onclick: () => ecranCatalogueIntelligence(undefined, lot) }, "Première page") : null));
}

function panneauQualiteCatalogue(initiale, univers) {
  const resultat = h("div", {});
  const erreur = h("p", { role: "status" });
  const filtre = h("select", {}, h("option", { value: "" }, "Tous les univers"),
    ...univers.map(({ code, nom }) => h("option", { value: code }, nom)));
  const afficher = (qualite) => resultat.replaceChildren(
    h("p", {}, `${qualite.chargees} dossier(s) chargé(s) · ${qualite.aQualifier} à qualifier · ${qualite.publiees} publié(s) · ${qualite.pretes} prêt(s) à vendre`),
    h("p", {}, `Prix : ${qualite.prix.valides} validé(s) · ${qualite.prix.observes} observé(s) · ${qualite.prix.estimes} estimé(s) · ${qualite.prix.sansPrix} sans prix`),
    h("p", {}, `Fournisseurs : ${qualite.sourcing.avecFournisseur} dossier(s) avec preuve · ${qualite.sourcing.sansFournisseur} sans preuve`),
    h("details", {}, h("summary", {}, `${qualite.lacunes.length} famille(s) à enrichir`),
      h("ul", {}, ...qualite.lacunes.map((f) => h("li", {}, f.nom)))),
    h("details", {}, h("summary", {}, `${qualite.ventilation.length} famille(s) chargée(s)`),
      h("ul", {}, ...qualite.ventilation.map((f) =>
        h("li", {}, `${f.nom} · ${f.chargees} chargé(s) · ${f.aQualifier} à qualifier · ${f.publiees} publié(s) · ${f.pretes} prêt(s)`)))),
    h("details", {}, h("summary", {}, "Diagnostic des dossiers"),
      ...qualite.dossiers.map((f) => h("div", { class: "apprenant" }, h("h3", {}, f.nom),
        h("p", {}, `Qualité ${f.scoreQualite}/100 · Préparation ${f.scorePreparation}/100 · ${f.preparation.enLigne ? "Prêt en ligne" : "Pas prêt en ligne"}`),
        f.preparation.lieux.length ? h("p", {}, f.preparation.lieux.map((l) => `${l.nom} : ${l.disponible ? "en stock" : "sans stock"}`).join(" · ")) : null,
        h("ul", {}, ...f.recommandations.map((a) => h("li", {}, a)))))));
  filtre.addEventListener("change", async () => {
    filtre.disabled = true;
    erreur.textContent = "";
    try { afficher(await api("GET", `${ROUTE_CATALOGUE}/indicateurs${filtre.value ? `?univers=${encodeURIComponent(filtre.value)}` : ""}`)); }
    catch { erreur.textContent = "Les indicateurs de cet univers sont indisponibles."; }
    finally { filtre.disabled = false; }
  });
  afficher(initiale);
  return h("section", { class: "carte" }, h("h2", {}, "Qualité du catalogue"), h("label", {}, "Univers des indicateurs", filtre), erreur, resultat);
}

function panneauLotCatalogue(lot, apres) {
  const action = (chemin, donnees) => api("POST", `${ROUTE_CATALOGUE}/imports/${lot.id}/${chemin}`, donnees);
  const mettreAJour = async (message) => ecranCatalogueIntelligence(message, await api("GET", `${ROUTE_CATALOGUE}/imports/${lot.id}`), apres);
  const page = async (numero) => ecranCatalogueIntelligence(undefined, await api("GET", `${ROUTE_CATALOGUE}/imports/${lot.id}?page=${numero}`), apres);
  return h("div", {}, h("h3", {}, "Aperçu du lot"),
    h("p", {}, "Référence du lot ", h("code", {}, lot.id)),
    h("p", {}, `${lot.compteurs.recues} ligne(s), ${lot.compteurs.erreurs} avec erreur · ${lot.etat}`),
    lot.diagnostics.length ? h("ul", {}, ...lot.diagnostics.map((d) => h("li", {}, `Ligne ${d.ligne}, ${d.champ} · ${d.message}`))) : null,
    lot.pageDiagnostics > 1 ? h("button", { class: "discret", onclick: () => page(lot.pageDiagnostics - 1) }, "Diagnostics précédents") : null,
    lot.pageDiagnostics < lot.pagesDiagnostics ? h("button", { class: "discret", onclick: () => page(lot.pageDiagnostics + 1) }, "Diagnostics suivants") : null,
    lot.etat === "valide" ? formulaire(async () => {
      await action("appliquer", { empreinte: lot.empreinte });
      await mettreAJour("Lot appliqué.");
    }, [], "Appliquer en brouillon") : null,
    lot.etat === "applique" ? formulaire(async () => {
      const r = await action("annuler", { apercu: true });
      if (r.conflits.length) throw Object.assign(new Error(), { code: "catalogue_revision" });
      if (confirm(`Annuler les modifications de ${r.fiches} fiche(s) ?`)) {
        await action("annuler", { empreinte: lot.empreinte });
        await mettreAJour("Lot annulé.");
      }
    }, [], "Vérifier l’annulation") : null);
}

async function voirDossierCatalogue(id, message) {
  const f = await api("GET", `${ROUTE_CATALOGUE}/fiches/${id}`);
  const actions = [...(ACTIONS_CATALOGUE[f.statut] || [])];
  if (f.publication) actions.push(["retirer", "Retirer de la vente"]);
  if (f.statut !== "archive") actions.push(["archiver", "Archiver"]);
  vue(enteteStock("qualification", message), h("section", { class: "carte" },
    h("button", { class: "discret", onclick: () => ecranCatalogueIntelligence() }, "Revenir aux dossiers"),
    h("h2", {}, f.donnees.nom), h("p", {}, ETATS_CATALOGUE[f.statut]),
    formulaire(async (v) => {
      await api("PATCH", `${ROUTE_CATALOGUE}/fiches/${id}`, { nom: v.nom, revisionAttendue: f.revision });
      await voirDossierCatalogue(id, "Révision enregistrée.");
    }, [champ("Nom de la fiche", { name: "nom", value: f.donnees.nom, required: true, maxlength: 200 })], "Enregistrer"),
    h("h3", {}, "SKU et preuves"), h("ul", {}, ...f.donnees.variantes.map((v) => h("li", {}, v.code))),
    h("ul", {}, ...(f.donnees.preuves || []).map((p) => h("li", {}, `${p.type} · ${p.reference} · ${p.date}`))),
    actions.length ? formulaire(async (v) => {
      await api("POST", `${ROUTE_CATALOGUE}/fiches/${id}/transitions`, { ...v, revisionAttendue: f.revision });
      await voirDossierCatalogue(id, "État mis à jour.");
    }, [choix("action", "Action", actions), champ("Motif", { name: "motif", required: true, maxlength: 500 })], "Confirmer l’action") : null));
}
