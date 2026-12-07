"use strict";

const SIGNE_SMART = "/logosmart.png";

const lireLocal = (magasin, cle, defaut) => {
  try {
    const valeur = magasin.getItem(cle);
    return valeur ? JSON.parse(valeur) : defaut;
  } catch {
    return defaut;
  }
};
const ecrireLocal = (magasin, cle, valeur) => {
  try {
    magasin.setItem(cle, JSON.stringify(valeur));
    return true;
  } catch {
    return false;
  }
};

function appliquerAffichage() {
  const preference = lireLocal(localStorage, "affichage", {}) || {};
  document.documentElement.dataset.theme = preference.theme === "clair" ? "light" : "dark";
  document.documentElement.style.setProperty("--taille-texte", `${preference.taille || 16}px`);
}

function basculerThemeInterfaceV5() {
  const theme = document.documentElement.dataset.theme === "light" ? "sombre" : "clair";
  if (ecrireLocal(localStorage, "affichage", { ...lireLocal(localStorage, "affichage", {}), theme })) appliquerAffichage();
  else document.documentElement.dataset.theme = theme === "clair" ? "light" : "dark";
}

function boutonConfortV5(cle, libelle) {
  const mouvement = cle === "smarte.3d";
  const classe = mouvement ? "v5-motion-off" : "v5-compact";
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.className = "v5-button v5-confort";
  bouton.textContent = libelle;
  const actif = () => document.body.classList.contains(classe) !== mouvement;
  const synchroniser = () => bouton.setAttribute("aria-pressed", String(actif()));
  bouton.addEventListener("click", () => {
    document.body.classList.toggle(classe);
    ecrireLocal(localStorage, cle, actif());
    synchroniser();
  });
  synchroniser();
  return bouton;
}

function commandesAffichageV5() {
  const commandes = document.createElement("div");
  commandes.className = "v5-preferences pas-imprimer";
  const theme = document.createElement("button");
  theme.type = "button";
  theme.className = "v5-button";
  const anglais = document.documentElement.lang.startsWith("en");
  const synchroniser = () => {
    const clair = document.documentElement.dataset.theme === "light";
    theme.textContent = anglais ? (clair ? "Dark theme" : "Light theme") : (clair ? "Thème sombre" : "Thème clair");
  };
  theme.addEventListener("click", () => { basculerThemeInterfaceV5(); synchroniser(); });
  synchroniser();
  commandes.append(theme, boutonConfortV5("smarte.3d", "3D"), boutonConfortV5("smarte.densite", anglais ? "Density" : "Densité"));
  return commandes;
}

function marqueSmart() {
  const marque = document.createElement("span");
  marque.className = "v5-brand";
  const accent = document.createElement("b");
  accent.textContent = "A";
  marque.append("SM", accent, "RTE");
  return marque;
}

appliquerAffichage();
document.body.classList.toggle("v5-motion-off", lireLocal(localStorage, "smarte.3d", true) === false);
document.body.classList.toggle("v5-compact", lireLocal(localStorage, "smarte.densite", false) === true);

if (document.body.classList.contains("page-autonome")) {
  const bandeau = document.createElement("header");
  bandeau.className = "v5-bandeau-public pas-imprimer";
  const identite = document.createElement("div");
  const espace = document.documentElement.dataset.espace;
  const groupe = document.createElement("small");
  groupe.textContent = espace === "formation" ? "GTA" : espace === "commerce" ? "GLOMARI" : "SMART GLOBAL CONCEPTS";
  identite.append(marqueSmart(), groupe);
  bandeau.append(identite, commandesAffichageV5());
  document.body.prepend(bandeau);
}

(() => {
  const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)");
  let surface;
  let x;
  let y;
  let image = 0;

  const effacer = () => {
    if (surface) for (const nom of ["--reflet-x", "--reflet-y", "--inclinaison-x", "--inclinaison-y"]) {
      surface.style.removeProperty(nom);
    }
    surface = null;
  };

  document.addEventListener("pointermove", (e) => {
    if (mouvementReduit.matches || document.body.classList.contains("v5-motion-off") || e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
    const cible = e.target.closest("button:enabled, .chiffre, [data-relief]");
    if (surface !== cible) {
      effacer();
      surface = cible;
    }
    if (!surface) return;
    x = e.clientX;
    y = e.clientY;
    if (image) return;
    image = requestAnimationFrame(() => {
      image = 0;
      if (!surface?.isConnected || mouvementReduit.matches || document.body.classList.contains("v5-motion-off")) return;
      const cadre = surface.getBoundingClientRect();
      if (!cadre.width || !cadre.height) return;
      const horizontal = (x - cadre.left) / cadre.width;
      const vertical = (y - cadre.top) / cadre.height;
      surface.style.setProperty("--reflet-x", `${horizontal * 100}%`);
      surface.style.setProperty("--reflet-y", `${vertical * 100}%`);
      if (surface.matches("[data-relief], .caisse-vignette")) {
        surface.style.setProperty("--inclinaison-x", `${(0.5 - vertical) * 14}deg`);
        surface.style.setProperty("--inclinaison-y", `${(horizontal - 0.5) * 18}deg`);
      }
    });
  }, { passive: true });

  document.addEventListener("pointerout", (e) => {
    if (surface && !(e.relatedTarget instanceof Node && surface.contains(e.relatedTarget))) effacer();
  }, { passive: true });
  mouvementReduit.addEventListener("change", effacer);
})();
