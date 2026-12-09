"use strict";

const adresseCollections = (fin = "") => `/marketplace/${contexte.organisationId}/catalogue/v3/collections${fin}`;

async function ouvrirPacks() {
  afficher("Composer un équipement", element("p", { role: "status" }, "Chargement…"));
  try {
    const { contenus } = await requetePublique(adresseCollections("?type=pack"));
    afficher("Composer un équipement", bouton("Chercher selon mon budget", "button button-primary", ouvrirConseil),
      contenus.length ? element("ul", {}, ...contenus.map((p) => element("li", {},
        bouton(p.titre, "button button-secondary", () => ouvrirPack(p.slug))))) : null);
  } catch {
    afficher("Composer un équipement", element("p", { role: "alert" }, "Les packs sont temporairement indisponibles."));
  }
}

async function ouvrirPack(slug) {
  try {
    const pack = await requetePublique(adresseCollections("/" + encodeURIComponent(slug)));
    if (!formation) mesurerCatalogue("pack");
    afficherPack(pack);
  } catch {
    afficher("Équipement", element("p", { role: "alert" }, "Cette sélection est indisponible."));
  }
}

function afficherPack(pack, demonstration = false, options = {}) {
  const sauve = demonstration || options.studio ? null : lire(`${stockage}-pack-${pack.slug}`, null);
  const budget = element("input", { type: "number", min: "1", max: "1000000000", step: "1", required: "", "aria-label": "Budget en FCFA" });
  if (demonstration) for (const [k, v] of Object.entries({ type: "range", min: "100000", max: "600000", step: "10000" })) budget.setAttribute(k, v);
  budget.value = sauve?.budget ?? pack.budget;
  const resume = element("output", { role: "status" });
  const progression = element("progress", { max: 100, value: 0, "aria-label": "Part du budget utilisée" });
  const idGta = pack.formation?.id;
  const lignes = (pack.composants || []).map((p) => {
    const actif = element("input", { type: "checkbox" });
    const choix = [p, ...(p.alternatives || [])].filter((x) => !x.indisponible && x.disponible !== false);
    actif.disabled = !choix.length;
    const alternatives = choix.length > 1 ? element("select", { "aria-label": `Alternative · ${p.nom}` },
      ...choix.map((x) => element("option", { value: x.sku }, `${x.nom} · ${prix(x.prixTtc)}`))) : null;
    const enregistre = sauve?.choix.find((x) => choix.some((v) => v.sku === x));
    if (alternatives && enregistre) alternatives.value = enregistre;
    actif.checked = !actif.disabled && (sauve ? Boolean(enregistre) : p.essentiel === true);
    const selectionner = () => alternatives ? choix.find((x) => x.sku === alternatives.value) : choix[0];
    const montant = p.prixTtc === undefined ? "Indisponible" : prix(p.prixTtc * (options.studio ? 1 : p.quantite));
    const quantite = options.studio ? element("input", { type: "number", min: "1", max: "10000", step: "1", required: "",
      value: String(p.quantite), "aria-label": `Quantité · ${p.nom}` }) : null;
    const dimensions = p.dimensions ? `Dimensions attestées · ${p.dimensions.largeurMm} × ${p.dimensions.profondeurMm} × ${p.dimensions.hauteurMm} mm`
      : "Dimensions à confirmer";
    return { actif, alternatives, quantite, nombre: () => quantite ? (quantite.validity.valid ? quantite.valueAsNumber : 0) : p.quantite, selectionner,
      noeud: element("li", {}, element("label", {}, actif, ` ${p.nom || "Référence retirée"} · ${montant}${quantite && p.unite ? ` / ${p.unite}` : ""}`),
        ...(alternatives ? [alternatives] : []), ...(quantite ? [element("label", {}, "Quantité ", quantite), element("p", {}, dimensions)] : [])) };
  });
  const selections = () => lignes.filter((l) => l.actif.checked).map((l) => ({ article: l.selectionner(), quantite: l.nombre() }));
  const valider = ({ exigerBudget = false } = {}) => {
    if (exigerBudget && !budget.validity.valid) { budget.reportValidity(); return null; }
    const quantiteInvalide = lignes.find((l) => l.actif.checked && l.quantite && !l.quantite.validity.valid);
    if (quantiteInvalide) { quantiteInvalide.quantite.reportValidity(); return null; }
    const choix = selections();
    if (!choix.length) { annoncer("Choisissez au moins un article."); return null; }
    return choix;
  };
  function recalculer() {
    const val = budget.validity.valid ? Number(budget.value) : 0;
    const total = selections().reduce((n, { article, quantite }) => n + article.prixTtc * quantite, 0);
    const part = val > 0 ? Math.round(total / val * 100) : 0;
    progression.value = Math.min(part, 100);
    resume.textContent = `Budget ${prix(val)} · Total ${prix(total)} · ${val >= total ? "Reste" : "Dépassement"} ${prix(Math.abs(val - total))} · ${part} %`;
  }
  budget.addEventListener("input", recalculer);
  for (const l of lignes) {
    l.actif.addEventListener("change", recalculer);
    l.alternatives?.addEventListener("change", recalculer);
    l.quantite?.addEventListener("input", recalculer);
  }
  recalculer();
  const actions = [];
  if (!demonstration && !formation) actions.push(
    bouton("Sauvegarder la sélection", "button button-secondary", () => {
      const choix = valider({ exigerBudget: true });
      if (!choix) return;
      if (options.studio) ecrire(`${stockage}-studio`, { budget: budget.valueAsNumber, choix: choix.map((r) => [r.article.sku, r.quantite]) });
      else ecrire(`${stockage}-pack-${pack.slug}`, { budget: budget.valueAsNumber, choix: choix.map((r) => r.article.sku) });
      annoncer("Sélection sauvegardée.");
    }),
    bouton("Ajouter les articles choisis au panier", "button button-primary", () => {
      const choisis = valider();
      if (!choisis) return;
      const nouveau = new Map(selection);
      for (const { article, quantite } of choisis) nouveau.set(article.sku, (nouveau.get(article.sku) ?? 0) + quantite);
      if (nouveau.size > 50 || [...nouveau.values()].some((q) => q > 10000)) { annoncer("Le panier a atteint sa capacité."); return; }
      for (const [id, q] of nouveau) selection.set(id, q);
      enregistrerSelection();
      ouvrirSelection();
    }));
  if (idGta && !formation) actions.push(lien(`Découvrir ${pack.formation.titre}`,
    `gta.html?${new URLSearchParams({ o: contexte.organisationId, produit: idGta })}`, "button button-secondary"));
  if (options.studio) actions.push(bouton("Préparer le lien de la composition", "button button-secondary", () => {
    const choix = valider({ exigerBudget: true });
    if (!choix) return;
    const adresse = new URL("glomari.html", location.href);
    adresse.search = new URLSearchParams({ v3: "1", o: contexte.organisationId,
      studio: choix.map(({ article, quantite }) => `${article.sku}:${quantite}`).join(","), budget: budget.value }).toString();
    afficher("Lien de la composition", lien("Ouvrir la composition", adresse.href, "button button-secondary"),
      bouton("Copier le lien", "button button-primary", async () => {
        try { await navigator.clipboard.writeText(adresse.href); annoncer("Lien copié."); }
        catch { annoncer("Copiez l’adresse depuis le lien de la composition."); }
      }));
  }));
  afficher(pack.titre, ...(demonstration ? [element("p", {}, "Démonstration · tarifs indicatifs")] : []),
    ...(pack.description ? [element("p", {}, pack.description)] : []),
    ...(pack.contraintes?.length ? [element("p", {}, "À prévoir"), element("ul", {}, ...pack.contraintes.map((c) => element("li", {}, c)))] : []),
    ...(options.manquants ? [element("p", { role: "status" }, `${options.manquants} référence(s) indisponible(s) dans cette composition.`)] : []),
    element("label", {}, "Budget ", budget),
    element("ul", {}, ...lignes.map((l) => l.noeud)), resume, progression, element("div", { class: "actions" }, ...actions));
}

function ouvrirConseil() {
  const besoin = element("input", { name: "q", required: "", minlength: "2", maxlength: "160" });
  const budget = element("input", { name: "budget", type: "number", required: "", min: "1", max: "1000000000", step: "1" });
  const resultat = element("div", { role: "status" });
  const envoyer = element("button", { type: "submit", class: "button button-primary" }, "Voir les options");
  const formulaire = element("form", { class: "contact-form" }, element("label", {}, "Que recherchez-vous ?", besoin),
    element("label", {}, "Budget en FCFA", budget), envoyer);
  formulaire.addEventListener("submit", async (e) => {
    e.preventDefault();
    envoyer.disabled = true;
    try {
      const { suggestions } = await requetePublique(adresseCatalogueV3(`conseil?${new URLSearchParams(new FormData(formulaire))}`));
      resultat.replaceChildren(suggestions.length ? element("ul", {}, ...suggestions.map((s) => element("li", {},
        bouton(`${s.nom} · ${prix(s.prixTtc)}`, "button button-secondary", () => ouvrirFicheCatalogueV3({ slug: s.slug, titre: s.nom })),
        element("p", {}, s.motif)))) : element("p", {}, "Aucune offre ne correspond à ces critères. Essayez un autre usage ou budget."));
    } catch { resultat.textContent = "La recherche n’a pas abouti."; }
    finally { envoyer.disabled = false; }
  });
  afficher("Conseil d’achat", formulaire, resultat);
}

async function equipementsFormation(offre) {
  const q = new URLSearchParams({ cours: offre.id });
  try {
    const { contenus } = await requetePublique(adresseCollections(`?${q}`));
    // Une passerelle mène au pack GLOMARI qu'elle vise, et rappelle la compétence travaillée.
    afficher("Équipements associés", contenus.length ? element("ul", {}, ...contenus.map((p) => element("li", {},
      lien(p.titre, `glomari.html?${new URLSearchParams({ v3: "1", o: contexte.organisationId, pack: p.cible || p.slug })}`, "button button-secondary"),
      ...(p.competence ? [element("p", {}, p.competence)] : []))))
      : element("p", {}, "Aucun équipement associé n’est publié pour ce cours."));
  } catch {
    afficher("Équipements associés", element("p", { role: "alert" }, "La sélection GLOMARI est indisponible."));
  }
}

function demonstrateurPack() {
  const exemples = [["Smartphone professionnel", 95000], ["Ordinateur portable", 145000], ["Ring light LED", 12500],
    ["Trépied smartphone", 8500], ["Power bank", 15000], ["Kit microphone", 12000], ["Fond photo produit", 7500]];
  afficherPack({ titre: "Pack e-commerce de démonstration", budget: 300000, composants: exemples.map(([nom, prixTtc], i) => ({
    sku: String(i), nom, prixTtc, quantite: 1, essentiel: i < 4,
  })) }, true);
}
