"use strict";

function sceneWorld(c) {
  const scene = element("div", { class: "scene-world" });
  const produits = new Map(c.composants.filter((p) => p.slug).map((p) => [p.sku, p]));
  const points = (c.points ?? []).filter((p) => produits.has(p.sku));
  if (c.media?.url) {
    const img = element("img", { alt: c.media.alt, loading: "lazy" });
    const repere = element("div", { class: "scene-reperes", hidden: "" }, ...points.map((p) => {
      const marqueur = bouton("+", "scene-point", () => {
        const article = produits.get(p.sku);
        ouvrirFicheCatalogueV3({ id: article.sku, slug: article.slug, titre: article.nom });
      }, `Dans l’image · ${p.libelle}`);
      marqueur.style.setProperty("--position-x", `${p.x}%`);
      marqueur.style.setProperty("--position-y", `${p.y}%`);
      return marqueur;
    }));
    const cadre = element("div", { class: "scene-image" }, img, repere);
    img.addEventListener("load", () => { repere.hidden = false; }, { once: true });
    img.addEventListener("error", () => cadre.replaceWith(element("p", { role: "status" }, "L’image de cette scène est indisponible.")), { once: true });
    img.src = c.media.url;
    scene.append(cadre);
  }
  if (produits.size) {
    const skus = new Set(points.map((p) => p.sku));
    const liens = [...points.map((p) => boutonProduitExperience(produits.get(p.sku), p.libelle)),
      ...Array.from(produits.values()).filter((p) => !skus.has(p.sku)).map((p) => boutonProduitExperience(p))];
    scene.append(element("h3", {}, "Articles de la scène"), element("ul", { class: "experiences" }, ...liens.map((lien) => element("li", {}, lien))),
      bouton("Composer à partir de cette scène", "button button-primary", () =>
        ouvrirStudio({ choix: Array.from(produits.values(), (p) => [p.sku, p.quantite]), budget: c.budget })));
  }
  const cible = taxonomieVitrine.find((n) => n.code === (c.famille || c.univers));
  if (cible) scene.append(bouton(`Voir ${cible.nom} dans la boutique`, "button button-secondary", () => ouvrirCategorieDepuisExperience(cible.code)));
  return scene;
}
