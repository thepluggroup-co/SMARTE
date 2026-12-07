"use strict";

let arriveeCatalogueMesuree = false;

function mesurerArriveeCatalogue() {
  if (!arriveeCatalogueMesuree) arriveeCatalogueMesuree = mesurerCatalogue("arrivee");
}

function controleMesureCatalogue() {
  const controle = bouton("Mesures d’usage", "button button-secondary", () => {
    const accepte = controle.getAttribute("aria-pressed") !== "true";
    ecrire(`${stockage}-mesures`, accepte);
    controle.setAttribute("aria-pressed", String(accepte));
    annoncer(accepte ? "Mesures d’usage autorisées." : "Mesures d’usage désactivées.");
    if (accepte) mesurerArriveeCatalogue();
  }, "Autoriser les mesures d’usage agrégées");
  controle.setAttribute("aria-pressed", String(lire(`${stockage}-mesures`, false) === true));
  mesurerArriveeCatalogue();
  return controle;
}

function mesurerCatalogue(action) {
  if (!catalogueV3() || lire(`${stockage}-mesures`, false) !== true) return false;
  fetch(adresseCatalogueV3("mesures"), { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, accepte: true, mode: document.body.dataset.experience }), keepalive: true, cache: "no-store" }).catch(() => {});
  return true;
}
