"use strict";

let requeteCatalogue;
let curseurCatalogue;
let choixCategorieCatalogue;
let plafondCatalogue;
let marqueCatalogue;
let stockCatalogue;
let minuterieCatalogue;
let taxonomieVitrine = [];
const panierCatalogue = new Map();

function catalogueV3() {
  return !formation && !apercu && params.get("catalogue") !== "historique"
    && (contexte?.catalogueV3 === true || (contexte?.canalGlomari && params.get("v3") === "1"));
}

function adresseCatalogueV3(chemin) {
  return `/marketplace/${contexte.organisationId}/catalogue/v3/${chemin}`;
}

function depuisSku(sku) {
  return { id: sku.id, slug: sku.slug, titre: sku.nom, prix: sku.prixTtc, categorie: sku.categorie || "Autres produits",
    devise: sku.devise, unite: sku.unite, dimensions: sku.dimensions, emballage: sku.emballage,
    photos: sku.photos, modele3d: sku.modele3d,
    accroche: sku.accroche || "", photo: sku.photo, points: Object.entries(sku.attributs || {}).map(([k, v]) => `${k} · ${v}`) };
}

async function referencesCatalogue(ids) {
  if (!ids.length) return [];
  const r = await requetePublique(adresseCatalogueV3("references"), {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ skuIds: ids }),
  });
  return r.references.map(depuisSku);
}

async function demarrerRechercheCatalogue() {
  if (!catalogueV3()) return;
  const [{ noeuds }, zones] = await Promise.all([
    requetePublique(adresseCatalogueV3("taxonomie")),
    chargerZonesCommande().catch(() => ({ lieux: [] })),
  ]);
  taxonomieVitrine = noeuds;
  choixCategorieCatalogue = element("select", { "aria-label": "Univers ou famille" }, element("option", { value: "" }, "Tous les univers"));
  for (const parent of noeuds.filter((n) => !n.parentId)) {
    const groupe = element("optgroup", { label: parent.nom }, element("option", { value: parent.id }, parent.nom));
    for (const enfant of noeuds.filter((n) => n.parentId === parent.id)) groupe.append(element("option", { value: enfant.id }, enfant.nom));
    choixCategorieCatalogue.append(groupe);
  }
  choixCategorieCatalogue.value = params.get("categorie") || "";
  plafondCatalogue = element("input", { type: "number", min: "0", step: "1", placeholder: "Prix maximal", "aria-label": "Prix maximal en FCFA" });
  plafondCatalogue.value = params.get("prixMax") || "";
  marqueCatalogue = element("input", { type: "search", placeholder: "Marque", maxlength: "100", "aria-label": "Rechercher par marque" });
  marqueCatalogue.value = params.get("marque") || "";
  stockCatalogue = element("select", { "aria-label": "Disponibilité par magasin" }, element("option", { value: "" }, "Tous les magasins"),
    ...zones.lieux.map((l) => element("option", { value: l.id }, `En stock · ${l.nom}`)));
  stockCatalogue.value = params.get("lieu") || "";
  recherche.value = (params.get("q") || "").slice(0, 160);
  if (["reference", "asc", "desc"].includes(params.get("tri"))) tri.value = params.get("tri");
  curseurCatalogue = params.get("curseur") || "";
  choixCategorieCatalogue.addEventListener("change", relancerRechercheCatalogue);
  plafondCatalogue.addEventListener("change", relancerRechercheCatalogue);
  marqueCatalogue.addEventListener("change", relancerRechercheCatalogue);
  stockCatalogue.addEventListener("change", relancerRechercheCatalogue);
  filtres.replaceChildren(choixCategorieCatalogue, plafondCatalogue, marqueCatalogue, stockCatalogue);
  filtres.append(bouton("Mes produits", "button button-secondary", ouvrirListeDiscovery),
    bouton("Comparer", "button button-secondary", ouvrirComparateur),
    bouton("Composer un équipement", "button button-secondary", ouvrirPacks),
    bouton("Collections", "button button-secondary", () => ouvrirContenusExperience("collection", "Collections")),
    bouton("Explore", "button button-secondary", () => ouvrirContenusExperience("explore", "Explore")),
    bouton("World", "button button-secondary", () => ouvrirContenusExperience("world", "World")),
    bouton("Studio 2D", "button button-secondary", () => ouvrirStudio()),
    controleModeExperience(), controleMesureCatalogue());
  const suggestions = element("datalist", { id: "suggestions-catalogue" });
  recherche.setAttribute("list", suggestions.id);
  recherche.after(suggestions);
}

function relancerRechercheCatalogue() {
  if (!catalogueV3()) return renderCatalogue();
  curseurCatalogue = "";
  clearTimeout(minuterieCatalogue);
  requeteCatalogue?.abort();
  minuterieCatalogue = setTimeout(rendrePageCatalogueV3, 260);
}

function ouvrirCategorieDepuisExperience(code) {
  if (!choixCategorieCatalogue || !Array.from(choixCategorieCatalogue.options).some((o) => o.value === code)) return;
  recherche.value = "";
  choixCategorieCatalogue.value = code;
  plafondCatalogue.value = marqueCatalogue.value = stockCatalogue.value = "";
  tri.value = "reference";
  fenetre.close();
  relancerRechercheCatalogue();
  trouver("#catalogue").scrollIntoView();
  choixCategorieCatalogue.focus({ preventScroll: true });
}

async function rendrePageCatalogueV3(ajout = false) {
  if (!choixCategorieCatalogue) return;
  requeteCatalogue?.abort();
  const demande = new AbortController();
  requeteCatalogue = demande;
  const filtresV3 = new URLSearchParams();
  if (recherche.value.trim()) filtresV3.set("q", recherche.value.trim().slice(0, 160));
  if (choixCategorieCatalogue.value) filtresV3.set("categorie", choixCategorieCatalogue.value);
  if (plafondCatalogue.value && plafondCatalogue.validity.valid) filtresV3.set("prixMax", plafondCatalogue.value);
  if (marqueCatalogue.value.trim()) filtresV3.set("marque", marqueCatalogue.value.trim());
  if (stockCatalogue.value) {
    filtresV3.set("lieu", stockCatalogue.value);
    filtresV3.set("disponible", "true");
  }
  if (curseurCatalogue) filtresV3.set("curseur", curseurCatalogue);
  const adresse = new URL(location.href);
  for (const cle of ["q", "categorie", "prixMax", "marque", "lieu", "disponible", "curseur", "tri"]) adresse.searchParams.delete(cle);
  for (const [cle, valeur] of filtresV3) adresse.searchParams.set(cle, valeur);
  if (tri.value !== "reference") adresse.searchParams.set("tri", tri.value);
  history.replaceState(null, "", adresse);
  if (tri.value === "asc" || tri.value === "desc") filtresV3.set("tri", `prix_${tri.value}`);
  const suivants = trouver("#page-catalogue");
  suivants.replaceChildren();
  grille.setAttribute("aria-busy", "true");
  trouver("#resultats").textContent = "Recherche en cours…";
  try {
    const signal = AbortSignal.any([demande.signal, AbortSignal.timeout(12000)]);
    const { produits, curseurSuivant } = await requetePublique(adresseCatalogueV3(`produits?${filtresV3}`), { signal });
    if (demande.signal.aborted) return;
    if (!ajout) { catalogue = []; grille.replaceChildren(); }
    const cartes = produits.map((p) => ({
      id: p.skuIds[0], slug: p.slug, titre: p.nom, prix: p.prixMinTtc,
      categorie: taxonomieVitrine?.find((n) => n.code === p.categorie)?.nom || p.categorie || "Autres produits",
      accroche: p.accroche || p.marque || "", points: [], photo: p.photo, multiple: p.skuIds.length > 1,
      univers: p.univers, avis: p.avis,
    }));
    catalogue.push(...cartes);
    grille.append(...cartes.map(carte));
    trouver("#resultats").textContent = catalogue.length ? `${catalogue.length} produit(s) affiché(s)` : "Aucun résultat";
    if (!catalogue.length) grille.append(bouton("Réinitialiser les filtres", "button button-secondary", () => {
      recherche.value = choixCategorieCatalogue.value = plafondCatalogue.value = marqueCatalogue.value = stockCatalogue.value = "";
      tri.value = "reference";
      relancerRechercheCatalogue();
    }));
    if (curseurSuivant) suivants.append(bouton("Afficher la suite", "button button-secondary", () => {
      curseurCatalogue = curseurSuivant;
      rendrePageCatalogueV3(true);
    }));
    const q = filtresV3.get("q");
    if (q && !ajout) mesurerCatalogue("recherche");
    if (q?.length >= 3 && !ajout) {
      requetePublique(adresseCatalogueV3(`suggestions?${new URLSearchParams({ q })}`), { signal }).then(({ suggestions }) => {
        if (!demande.signal.aborted) trouver("#suggestions-catalogue").replaceChildren(...suggestions.map((s) => element("option", { value: s.nom })));
      }).catch(() => {});
    } else trouver("#suggestions-catalogue").replaceChildren();
  } catch (e) {
    if (demande.signal.aborted) return;
    if (e.statut === 409 && curseurCatalogue) {
      curseurCatalogue = "";
      return rendrePageCatalogueV3();
    }
    trouver("#resultats").textContent = "La recherche n’a pas abouti.";
    suivants.append(bouton("Réessayer", "button button-secondary", () => rendrePageCatalogueV3(ajout)));
  } finally {
    if (!demande.signal.aborted) grille.removeAttribute("aria-busy");
  }
}

async function ouvrirFicheCatalogueV3(offre) {
  afficher(offre.titre, element("p", { role: "status" }, "Chargement de la fiche…"));
  const service = dialogue.firstElementChild;
  const signalFiche = sceneDialogue.signal;
  try {
    const fiche = await requetePublique(adresseCatalogueV3(`produits/${encodeURIComponent(offre.slug)}`), {
      signal: signalFiche,
    });
    if (signalFiche.aborted || !service.isConnected || !fenetre.open) return;
    const variantes = fiche.variantes.map(depuisSku);
    const article = variantes.find((x) => x.id === offre.id) || variantes[0];
    enregistrerRecent(fiche);
    mesurerCatalogue("fiche");
    const produit = element("div");
    const recommandations = element("div", { class: "detail-copy" });
    const choix = variantes.length > 1 ? element("select", { "aria-label": "Variante" }, ...variantes.map((v) =>
      element("option", { value: v.id }, `${v.points.join(" · ") || v.titre} · ${prix(v.prix, v.devise)}`))) : null;
    afficher(fiche.nom, ...(choix ? [element("label", { class: "dispatch-variant" }, "Variante ", choix)] : []), produit, recommandations);
    let visuel;
    sceneDialogue.signal.addEventListener("abort", () => visuel?.abort(), { once: true });
    function actualiser(variante, transition) {
      visuel?.abort();
      visuel = new AbortController();
      const vue = presenterProduit(variante, fiche.nom, fiche.description || variante.accroche);
      vue.texte.append(actionsDiscovery(fiche, variante));
      produit.replaceChildren(vue.media, vue.texte, vue.actions);
      vue.activer(transition, visuel.signal);
      const relations = (fiche.recommandations || []).filter((p) => !p.skuSource || p.skuSource === variante.id).slice(0, 8);
      const motifs = { complement: "Complément", alternative: "Alternative", compatibilite: "Compatibilité" };
      recommandations.replaceChildren(...(relations.length ? [element("h3", {}, "Voir aussi"),
        element("ul", { class: "experiences" }, ...relations.map((p) => element("li", {},
          bouton(p.nom, "button button-secondary", () => ouvrirFicheCatalogueV3({ id: p.skuCible, slug: p.slug, titre: p.nom })),
          element("p", {}, p.type ? `${motifs[p.type]} · ${p.motif}` : p.motif))))] : []));
    }
    if (choix) {
      choix.value = article.id;
      choix.addEventListener("change", () => actualiser(variantes.find((v) => v.id === choix.value), true));
    }
    actualiser(article, false);
  } catch {
    if (service.isConnected && fenetre.open) afficher(offre.titre, element("p", { role: "alert" }, "Cette fiche est indisponible."));
  }
}

async function chargerPanierCatalogue() {
  const refs = await referencesCatalogue([...selection.keys()]);
  panierCatalogue.clear();
  for (const p of refs) panierCatalogue.set(p.id, p);
  return refs;
}
