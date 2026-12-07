"use strict";

function ouvrirContenusExperience(type, titre, univers = "") {
  const universPublies = taxonomieVitrine.filter((n) => n.rang === 1 && !n.heritee);
  const filtre = element("select", {}, element("option", { value: "" }, "Tous les univers"),
    ...universPublies.map(({ code, nom }) => element("option", { value: code }, nom)));
  filtre.value = univers;
  const statut = element("p", { role: "status" });
  const liste = element("ul", { class: "experiences" });
  let demande;
  async function charger() {
    demande?.abort();
    demande = new AbortController();
    const signal = demande.signal;
    const choix = filtre.value;
    statut.textContent = "Chargement…";
    liste.replaceChildren();
    try {
      const params = new URLSearchParams({ type, ...(choix && { univers: choix }) });
      const { contenus } = await requetePublique(adresseCollections(`?${params}`), { signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]) });
      if (signal.aborted || !liste.isConnected || !fenetre.open) return;
      statut.textContent = contenus.length ? "" : "Aucun contenu publié pour le moment.";
      liste.replaceChildren(...contenus.map((c) => element("li", {},
        bouton(c.titre, "button button-secondary", () => ouvrirContenuExperience(c.slug, { type, titre, univers: choix })))));
    } catch {
      if (!signal.aborted) statut.textContent = "Les contenus sont temporairement indisponibles.";
    }
  }
  filtre.addEventListener("change", charger);
  afficher(titre, ...(universPublies.length ? [element("label", {}, "Univers des contenus ", filtre)] : []), statut, liste);
  charger();
}

async function ouvrirContenuExperience(slug, retour) {
  const attente = element("p", { role: "status" }, "Chargement…");
  const revenir = () => ouvrirContenusExperience(retour.type, retour.titre, retour.univers);
  afficher(retour.titre, attente);
  try {
    const c = await requetePublique(adresseCollections(`/${encodeURIComponent(slug)}`));
    if (!attente.isConnected || !fenetre.open) return;
    const contenu = c.type === "world" ? sceneWorld(c) : contenuExplore(c);
    afficher(c.titre, ...(c.description ? [element("p", {}, c.description)] : []), contenu,
      bouton(`Revenir à ${retour.titre}`, "button button-secondary", revenir));
  } catch {
    if (attente.isConnected && fenetre.open) afficher(retour.titre, element("p", { role: "alert" }, "Ce contenu est indisponible."),
      bouton(`Revenir à ${retour.titre}`, "button button-secondary", revenir));
  }
}

function boutonProduitExperience(p, libelle = p.nom) {
  return bouton(libelle, "button button-secondary", () => ouvrirFicheCatalogueV3({ id: p.sku, slug: p.slug, titre: p.nom }));
}

function produitsExperience(c) {
  const composants = c.composants.filter((p) => p.slug);
  return composants.length ? element("ul", {}, ...composants.map((p) =>
    element("li", {}, boutonProduitExperience(p)))) : null;
}

function contenuExplore(c) {
  const zone = element("div", {});
  if (c.media?.url && /\.(mp4|webm)$/i.test(c.media.url)) {
    const lancer = bouton("Charger la vidéo", "button button-primary", () => {
      const piste = element("track", { src: c.media.sousTitres, kind: "captions", srclang: "fr", label: "Français", default: "" });
      const media = element("video", { src: c.media.url, controls: "", preload: "metadata", playsinline: "", "aria-label": c.media.alt, tabindex: "0" }, piste);
      function repli(message) {
        if (!media.isConnected) return;
        const erreur = element("p", { role: "status", tabindex: "-1" }, message);
        const focus = document.activeElement === media;
        media.replaceWith(erreur);
        media.removeAttribute("src");
        media.load();
        if (focus) erreur.focus();
      }
      media.addEventListener("error", () => repli("La vidéo est indisponible. Les fiches associées restent accessibles."), { once: true });
      piste.addEventListener("error", () => repli("Les sous-titres sont indisponibles. Les fiches associées restent accessibles."), { once: true });
      lancer.replaceWith(media);
      media.focus();
    });
    zone.append(lancer, element("p", {}, c.media.alt));
  } else if (c.media?.url) {
    const image = element("img", { alt: c.media.alt, loading: "lazy" });
    image.addEventListener("error", () => image.replaceWith(element("p", { role: "status" }, "L’image de ce contenu est indisponible.")), { once: true });
    image.src = c.media.url;
    zone.append(image);
  }
  const liste = produitsExperience(c);
  if (liste) zone.append(liste);
  return zone;
}
