"use strict";

const SIGNE_SMART = "/logosmart.png";

function marqueSmart() {
  const marque = document.createElement("span");
  marque.className = "marque-produit";
  const signe = document.createElement("img");
  signe.src = SIGNE_SMART;
  signe.alt = "";
  signe.width = signe.height = 40;
  const nom = document.createElement("span");
  nom.textContent = "Smart Solutions";
  marque.append(signe, nom);
  return marque;
}

if (document.body.classList.contains("page-autonome")) {
  const bandeau = document.createElement("header");
  bandeau.className = "bandeau-smart pas-imprimer";
  bandeau.append(marqueSmart());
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
    if (mouvementReduit.matches || e.pointerType !== "mouse" || !(e.target instanceof Element)) return;
    const cible = e.target.closest("button, [data-relief]");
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
      if (!surface?.isConnected || mouvementReduit.matches) return;
      const cadre = surface.getBoundingClientRect();
      if (!cadre.width || !cadre.height) return;
      const horizontal = (x - cadre.left) / cadre.width;
      const vertical = (y - cadre.top) / cadre.height;
      surface.style.setProperty("--reflet-x", `${horizontal * 100}%`);
      surface.style.setProperty("--reflet-y", `${vertical * 100}%`);
      if (surface.hasAttribute("data-relief")) {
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
