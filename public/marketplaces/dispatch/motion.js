export function noeud(tag, classe, ...contenu) {
  const node = document.createElement(tag);
  node.className = classe;
  node.append(...contenu);
  return node;
}

export function qualiteReduite() {
  const connexion = navigator.connection;
  return connexion?.saveData || ["slow-2g", "2g", "3g"].includes(connexion?.effectiveType)
    || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2);
}

export function PasserAnimations(cible) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches
    || document.documentElement.classList.contains("still") || qualiteReduite()) return;
  const dialogue = cible.closest("dialog");
  if (!dialogue) return;
  const bouton = noeud("button", "dispatch-skip button button-secondary", "Passer les animations");
  bouton.type = "button";
  bouton.setAttribute("aria-pressed", String(dialogue.hasAttribute("data-dispatch-skip")));
  bouton.addEventListener("click", () => {
    bouton.setAttribute("aria-pressed", String(dialogue.toggleAttribute("data-dispatch-skip")));
  });
  cible.append(bouton);
}

export function animerAuPremierAffichage(cible, signal) {
  if (qualiteReduite()) {
    cible.dataset.dispatchLite = "";
    return;
  }
  if (!("IntersectionObserver" in window)) return;
  const arreter = () => observateur.disconnect();
  const observateur = new IntersectionObserver(([entree]) => {
    if (!entree.isIntersecting) return;
    cible.dataset.dispatchVisible = "";
    arreter();
    signal.removeEventListener("abort", arreter);
  }, { threshold: 0.2 });
  signal.addEventListener("abort", arreter, { once: true });
  observateur.observe(cible);
}
