import { animerAuPremierAffichage, noeud, PasserAnimations, qualiteReduite } from "./motion.js";

export function ProductFloatingAnimation(scene) {
  scene.classList.add("dispatch-float");
}

export function ProductVariantTransition(scene) {
  scene.classList.add("dispatch-variant-transition");
}

export function ProductShowcase(cible, produit, signal, transition = false) {
  const scene = cible.firstElementChild;
  const image = scene.firstElementChild;
  const dimensions = produit.dimensions;
  const categorie = produit.categorie.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const portrait = dimensions ? dimensions.hauteurMm > dimensions.largeurMm * 1.35 : /refrigerateur|armoire|ventilateur|vetement/.test(categorie);
  const paysage = dimensions ? dimensions.largeurMm > dimensions.hauteurMm * 1.65 : /ordinateur|televiseur|literie|meuble/.test(categorie);
  if (portrait) {
    scene.dataset.dispatchFormat = "portrait";
  } else if (paysage) {
    scene.dataset.dispatchFormat = "paysage";
  }
  const commandes = noeud("div", "dispatch-controls");
  cible.append(commandes);
  const photos = [...new Set([produit.photo, ...(produit.photos ?? [])].filter(Boolean))];
  const statut = noeud("p", "dispatch-media-status");
  statut.setAttribute("role", "status");
  const vue = (photo) => {
    const img = noeud("img", "detail-image");
    img.width = 500;
    img.height = 320;
    img.alt = produit.titre;
    img.decoding = "async";
    img.addEventListener("error", () => {
      img.replaceWith(noeud("div", "detail-image no-photo", "Photo indisponible"));
    }, { once: true });
    img.src = photo;
    return img;
  };
  if (image instanceof HTMLImageElement) {
    image.alt = produit.titre;
    ProductFloatingAnimation(scene);
    if (transition) ProductVariantTransition(scene);
    PasserAnimations(commandes);
  }
  if (photos.length > 1) {
    const choix = noeud("select", "");
    choix.setAttribute("aria-label", "Photo du produit");
    choix.append(...photos.map((_, i) => {
      const option = noeud("option", "", `Photo ${i + 1} sur ${photos.length}`);
      option.value = String(i);
      return option;
    }));
    choix.addEventListener("change", () => scene.replaceChildren(vue(photos[Number(choix.value)])));
    commandes.prepend(choix);
  }
  if (produit.modele3d) ajouterModele(scene, commandes, statut, produit, signal);
  cible.append(statut);
  animerAuPremierAffichage(scene, signal);
}

function ajouterModele(scene, commandes, statut, produit, signal) {
  const controle = noeud("button", "button button-secondary", "Voir en 3D");
  controle.type = "button";
  commandes.append(controle);
  let modele;
  let minuterie;
  let version = 0;
  function fermer() {
    version++;
    clearTimeout(minuterie);
    modele?.removeAttribute("src");
    modele?.remove();
    modele = undefined;
    scene.removeAttribute("data-dispatch-model");
    controle.disabled = false;
    controle.textContent = "Voir en 3D";
  }
  signal.addEventListener("abort", fermer, { once: true });
  commandes.querySelector("select")?.addEventListener("change", () => {
    fermer();
    statut.textContent = "";
  });
  controle.addEventListener("click", async () => {
    if (modele) {
      fermer();
      statut.textContent = "";
      return;
    }
    controle.disabled = true;
    statut.textContent = "Chargement du modèle 3D…";
    const demande = ++version;
    try {
      await import("/marketplaces/dispatch/model-viewer.min.js");
      if (signal.aborted || demande !== version) return;
      const Visionneuse = customElements.get("model-viewer");
      if (!Visionneuse) throw new Error("Visionneuse indisponible");
      Visionneuse.modelCacheSize = 0;
      const visionneuse = document.createElement("model-viewer");
      modele = visionneuse;
      const erreur = () => {
        if (modele !== visionneuse) return;
        fermer();
        statut.textContent = "Le modèle 3D est indisponible. Vous pouvez consulter les photos.";
      };
      minuterie = setTimeout(erreur, 20000);
      visionneuse.addEventListener("load", () => {
        if (modele !== visionneuse) return;
        clearTimeout(minuterie);
        statut.textContent = "";
      }, { once: true });
      visionneuse.addEventListener("error", erreur, { once: true });
      visionneuse.setAttribute("alt", produit.titre);
      visionneuse.setAttribute("camera-controls", "");
      visionneuse.setAttribute("touch-action", "pan-y");
      if (!qualiteReduite()) visionneuse.setAttribute("shadow-intensity", "0.75");
      visionneuse.setAttribute("src", produit.modele3d);
      scene.append(visionneuse);
      scene.dataset.dispatchModel = "";
      controle.textContent = "Revenir aux photos";
    } catch {
      if (!signal.aborted && demande === version) statut.textContent = "Le modèle 3D est indisponible. Vous pouvez consulter les photos.";
    } finally {
      if (!signal.aborted && demande === version) controle.disabled = false;
    }
  });
}
