"use strict";

function controleModeExperience() {
  const modes = [["essential", "Essential"], ["enhanced", "Enhanced"], ["immersive", "Immersive"]];
  const controle = element("select", { "aria-label": "Mode d’expérience" },
    ...modes.map(([id, titre]) => element("option", { value: id }, titre)));
  const choix = lire(`${stockage}-mode`, "essential");
  controle.value = modes.some(([id]) => id === choix) ? choix : "essential";
  function appliquer() {
    document.body.dataset.experience = controle.value;
    ecrire(`${stockage}-mode`, controle.value);
  }
  controle.addEventListener("change", appliquer);
  appliquer();
  return controle;
}
