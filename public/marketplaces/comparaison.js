"use strict";

const cleVitrine = (nom) => `${stockage}-${nom}`;
const lireFichesMémorisées = (cle) => lire(cleVitrine(cle), []).map((fiche) =>
  typeof fiche === "string" ? { slug: fiche, nom: fiche.replaceAll("-", " ") } : fiche);

const enregistrerRecent = ({ slug, nom }) => {
  const anterieurs = lireFichesMémorisées("recents").filter((r) => r.slug !== slug);
  ecrire(cleVitrine("recents"), [{ slug, nom }, ...anterieurs].slice(0, 10));
};

function ouvrirListeDiscovery() {
  const fabriquer = (nom, cle) => {
    const liste = lireFichesMémorisées(cle);
    return element("section", {}, element("h3", {}, nom), liste.length
      ? element("ul", {}, ...liste.map(({ slug, nom }) => element("li", {}, bouton(nom, "button button-secondary",
        () => ouvrirFicheCatalogueV3({ slug, titre: nom })))))
      : element("p", {}, "Aucune fiche enregistrée."));
  };
  afficher("Mes produits", fabriquer("Favoris", "favoris"), fabriquer("Consultations récentes", "recents"));
}

function ajouterFavori({ slug, nom }, controle) {
  const favoris = lireFichesMémorisées("favoris");
  const dejaFavori = favoris.some((f) => f.slug === slug);
  const nouveaux = dejaFavori ? favoris.filter((f) => f.slug !== slug) : [...favoris, { slug, nom }];
  if (!dejaFavori) mesurerCatalogue("favori");
  ecrire(cleVitrine("favoris"), nouveaux.slice(-30));
  controle.setAttribute("aria-pressed", String(!dejaFavori));
}

function actionsDiscovery(fiche, sku) {
  const favori = bouton("Favori", "button button-secondary", () => ajouterFavori(fiche, favori));
  favori.setAttribute("aria-pressed", String(lireFichesMémorisées("favoris").some((f) => f.slug === fiche.slug)));
  return element("div", { class: "actions" }, favori,
    bouton("Ajouter au comparateur", "button button-secondary", async () => {
      const selection = lire(cleVitrine("comparer"), []).filter((x) => x !== sku.id);
      ecrire(cleVitrine("comparer"), [...selection, sku.id].slice(-4));
      await ouvrirComparateur();
    }));
}

const nombreComparaison = new Intl.NumberFormat("fr-FR");

function formaterCritere(valeur) {
  if (valeur === null || valeur === undefined) return "Non renseigné";
  if (Array.isArray(valeur)) return valeur.map(formaterCritere).join(", ");
  if (typeof valeur === "boolean") return valeur ? "Oui" : "Non";
  return typeof valeur === "number" ? nombreComparaison.format(valeur) : String(valeur);
}

function tableauComparaison(famille, articles, retirer) {
  const titre = taxonomieVitrine.find((n) => n.code === famille)?.nom || articles[0].categorie || "Variantes du produit";
  const colonnes = articles.map((s) => new Map((s.comparaison?.criteres || []).map((c) => [c.nom, c])));
  const criteres = new Map(colonnes.flatMap((p) => [...p]));
  const ligne = (libelle, cellules) => element("tr", {}, element("th", { scope: "row" }, libelle),
    ...cellules.map((v) => element("td", {}, v)));
  const entete = element("thead", {}, element("tr", {}, element("th", { scope: "col" }, "Critère"), ...articles.map((s) =>
    element("th", { scope: "col" }, s.nom, " ", bouton("Retirer", "button button-secondary", () => retirer([s.id]), `Retirer ${s.nom} du comparateur`)))));
  return element("div", { class: "comparaison-table" }, element("table", {}, element("caption", {}, titre), entete,
    element("tbody", {}, ligne("Prix TTC par unité", articles.map((s) => `${prix(s.prixTtc, s.devise)}${s.unite ? ` / ${s.unite}` : ""}`)),
      ...[...criteres].slice(0, 30).map(([nom, c]) => ligne(c.unite ? `${nom} (${c.unite})` : nom,
        colonnes.map((p) => formaterCritere(p.get(nom)?.valeur)))))));
}

async function ouvrirComparateur() {
  const titre = "Comparer les variantes";
  const ids = lire(cleVitrine("comparer"), []);
  if (!ids.length) return afficher(titre, element("p", {}, "Sélectionnez une variante depuis sa fiche."));
  const attente = element("p", { role: "status" }, "Chargement de la comparaison…");
  afficher(titre, attente);
  const retirer = (retires) => {
    ecrire(cleVitrine("comparer"), ids.filter((id) => !retires.includes(id)));
    ouvrirComparateur();
  };
  try {
    const r = await requetePublique(adresseCatalogueV3("references"), {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ skuIds: ids, comparaison: true }),
    });
    if (!attente.isConnected || !fenetre.open) return;
    const references = new Map(r.references.map((s) => [s.id, s]));
    const groupes = new Map();
    for (const id of ids) {
      const sku = references.get(id);
      if (!sku) continue;
      const famille = sku.comparaison?.famille || sku.parent;
      if (!groupes.has(famille)) groupes.set(famille, []);
      groupes.get(famille).push(sku);
    }
    if ([...groupes.values()].some((g) => g.length > 1)) mesurerCatalogue("comparaison");
    afficher(titre, ...[...groupes].map(([famille, articles]) => tableauComparaison(famille, articles, retirer)),
      ...(r.indisponibles.length ? [element("p", {}, "Des variantes retirées sont désormais indisponibles."),
        bouton("Retirer les références indisponibles", "button button-secondary", () => retirer(r.indisponibles))] : []));
  } catch {
    if (attente.isConnected && fenetre.open) afficher(titre, element("p", { role: "alert" }, "La sélection est indisponible."));
  }
}
