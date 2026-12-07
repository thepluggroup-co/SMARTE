"use strict";

// Cartes d'articles de la vitrine GLOMARI (specs/011-cartes-produits-interactives, contracts/carte.md) : état actif au
// toucher, au clavier et à la souris, inclinaison en modes Enhanced et Immersive. Rien ici pour GTA ni pour l'aperçu
// hors connexion. L'allure de chaque état est dans marketplaces.css ; ce fichier ne pose que la classe et l'angle.

const INCLINAISON_MAX = 9;
const mouvementsReduits = matchMedia("(prefers-reduced-motion: reduce)");

/** Inclinaison et lumière qui suit la souris : modes Enhanced et Immersive, sans réduction des mouvements. */
function inclinaisonPermise() {
  const mode = document.body.dataset.experience;
  return (mode === "enhanced" || mode === "immersive")
    && !mouvementsReduits.matches && !document.documentElement.classList.contains("still");
}

function brancherCartes() {
  if (formation || apercu || !grille) return;
  const dansCommande = (cible) => cible.closest("button, a, input, select, textarea, summary");

  // Une carte active qui sort de l'écran revient au repos : rien ne s'anime hors de la vue. Seule une carte déjà vue
  // à l'écran compte : le défilement doux de la vitrine amène la carte après son activation (focus au clavier).
  const vues = new WeakSet();
  const vue = new IntersectionObserver((entrees) => {
    for (const entree of entrees) {
      if (entree.isIntersecting) vues.add(entree.target);
      else if (vues.has(entree.target)) desactiver(entree.target);
    }
  });
  function desactiver(carte) {
    carte.classList.remove("active");
    vue.unobserve(carte);
    vues.delete(carte);
  }
  function toutDesactiver(sauf) {
    for (const carte of grille.querySelectorAll(".card-halo.active")) if (carte !== sauf) desactiver(carte);
  }
  function activer(carte) {
    toutDesactiver(carte);
    carte.classList.add("active");
    vue.observe(carte);
  }
  const basculer = (carte) => (carte.classList.contains("active") ? desactiver(carte) : activer(carte));

  // Toucher : un défilement se termine par pointercancel, jamais par pointerup ; les boutons gardent leur seul rôle.
  grille.addEventListener("pointerup", (evenement) => {
    if (evenement.pointerType !== "touch" || dansCommande(evenement.target)) return;
    const carte = evenement.target.closest(".card-halo");
    if (carte) basculer(carte);
  });
  document.addEventListener("pointerdown", (evenement) => {
    if (!evenement.target.closest(".card-halo")) toutDesactiver();
  });

  // Clavier : Entrée ou Espace sur la carte basculent l'état, Échap le retire et rend le focus à la carte.
  grille.addEventListener("keydown", (evenement) => {
    const carte = evenement.target.closest(".card-halo");
    if (!carte) return;
    if (evenement.key === "Escape") {
      desactiver(carte);
      if (evenement.target !== carte) carte.focus();
      return;
    }
    if (evenement.target === carte && (evenement.key === "Enter" || evenement.key === " ")) {
      evenement.preventDefault();
      basculer(carte);
    }
  });
  grille.addEventListener("focusout", (evenement) => {
    const carte = evenement.target.closest(".card-halo");
    if (carte && !carte.contains(evenement.relatedTarget)) desactiver(carte);
  });

  // Souris : angle et position de la lumière écrits au plus une fois par image (research.md, R3).
  let suivie = null;
  let image = 0;
  const remettre = (carte) => { for (const propriete of ["--rx", "--ry", "--mx", "--my"]) carte.style.removeProperty(propriete); };
  grille.addEventListener("pointermove", (evenement) => {
    if (evenement.pointerType === "touch") return;
    const carte = evenement.target.closest(".card-halo");
    if (carte !== suivie) {
      if (suivie) remettre(suivie);
      suivie = carte;
    }
    if (!carte) return;
    if (!inclinaisonPermise()) {
      remettre(carte);
      return;
    }
    const zone = carte.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (evenement.clientX - zone.left) / zone.width));
    const y = Math.min(1, Math.max(0, (evenement.clientY - zone.top) / zone.height));
    cancelAnimationFrame(image);
    image = requestAnimationFrame(() => {
      carte.style.setProperty("--rx", `${((0.5 - y) * 2 * INCLINAISON_MAX).toFixed(2)}deg`);
      carte.style.setProperty("--ry", `${((x - 0.5) * 2 * INCLINAISON_MAX).toFixed(2)}deg`);
      carte.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      carte.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    });
  });
  const quitter = () => {
    cancelAnimationFrame(image);
    if (suivie) remettre(suivie);
    suivie = null;
  };
  grille.addEventListener("pointerleave", quitter);
  grille.addEventListener("pointercancel", quitter);
}

brancherCartes();
