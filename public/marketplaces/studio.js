"use strict";

function compositionPartageeStudio(parametres) {
  const choix = new Map();
  for (const valeur of (parametres.get("studio") || "").slice(0, 550).split(",")) {
    const [sku, q = "1", ...reste] = valeur.toLowerCase().split(":");
    if (reste.length || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(sku) || !/^[1-9]\d{0,4}$/.test(q)) continue;
    if (Number(q) <= 10000 && choix.size < 12 && !choix.has(sku)) choix.set(sku, Number(q));
  }
  const budget = Number(parametres.get("budget"));
  return { choix: [...choix], ...(Number.isSafeInteger(budget) && budget >= 1 && budget <= 1000000000 && { budget }) };
}

async function ouvrirStudio(composition = lire(`${stockage}-studio`, null) || { choix: [...selection] }) {
  const choix = new Map(composition.choix.slice(0, 12));
  if (!choix.size) {
    afficher("Studio 2D", element("p", {}, "Ajoutez des articles au panier ou choisissez une scène World pour préparer une composition."),
      bouton("Explorer les scènes", "button button-secondary", () => ouvrirContenusExperience("world", "World")));
    return;
  }
  try {
    const refs = await referencesCatalogue([...choix.keys()]);
    const pack = { slug: "studio", titre: "Mon espace · Studio 2D", budget: composition.budget ?? 300000,
      composants: refs.map((r) => ({ sku: r.id, nom: r.titre, prixTtc: r.prix, unite: r.unite, dimensions: r.dimensions,
        quantite: choix.get(r.id), essentiel: true })) };
    afficherPack(pack, false, { studio: true, manquants: choix.size - refs.length });
  } catch {
    afficher("Studio 2D", element("p", { role: "alert" }, "La composition n’a pas pu être chargée."));
  }
}
