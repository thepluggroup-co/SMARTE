"use strict";
/* Suivi de bout en bout d'une commande ou d'une précommande. Chaque module (vente, stock, paiement, facture, colis,
   messages, achats) a déjà écrit son étape : l'écran les montre dans l'ordre, avec la prochaine action en évidence. */

const ETAPES_WEB = [["a_traiter", "À traiter"], ["attente_client", "Paiement attendu"], ["a_expedier", "À expédier"], ["en_route", "En livraison"], ["livree", "Livrées"], ["close", "Closes"]];
const LIBELLES_ETAPE_WEB = { a_traiter: "À traiter", attente_client: "Paiement attendu", a_expedier: "À expédier", en_route: "En livraison", livree: "Livrée", close: "Close" };
const pastilleEtapeWeb = (e) => ({ a_traiter: "pastille retard", a_expedier: "pastille attente", en_route: "pastille attente", livree: "pastille ok" })[e] || "pastille";
const momentSuivi = (d) => new Date(d).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Les étapes, de la plus ancienne à la plus récente, chacune avec le module qui l'a écrite. */
function friseSuivi(etapes) {
  if (!etapes.length) return h("p", { class: "discret-texte" }, "Aucune étape pour l'instant.");
  return h("ol", { class: "suivi-frise" }, etapes.map((e) => h("li", {},
    h("time", { datetime: e.le }, momentSuivi(e.le)),
    h("span", { class: "suivi-module" }, e.module),
    h("div", {}, h("b", {}, e.titre), e.detail ? h("small", {}, e.detail) : null))));
}

/** Avancement de gauche à droite : `pas` est une liste de [libellé, fait]. La première étape non faite est l'étape en cours. */
function progressionSuivi(pas, interrompu) {
  const courant = interrompu ? -1 : pas.findIndex(([, fait]) => !fait);
  return h("ol", { class: `suivi-progression${interrompu ? " interrompu" : ""}`, "aria-label": "Avancement" }, pas.map(([libelle, fait], i) =>
    h("li", { class: fait ? "fait" : i === courant ? "encours" : "", "aria-current": i === courant ? "step" : null }, libelle)));
}

/** Le bandeau « Prochaine étape » : ce qu'il reste à faire, et le bouton pour le faire, à droite. */
function prochaineSuivi(texte, ...actions) {
  return h("section", { class: "suivi-prochaine" }, h("div", {}, h("small", {}, "PROCHAINE ÉTAPE"), h("p", {}, texte)),
    actions.some(Boolean) ? h("div", { class: "actions" }, actions) : null);
}

/** Fiche latérale de suivi. `remplir(corps, fermer)` charge et pose le contenu ; une erreur s'affiche dans la fiche. */
function ouvrirFicheSuivi(declencheur, titre, remplir) {
  const corps = h("div", { class: "suivi-fiche" }, h("p", { role: "status" }, "Chargement du suivi…"));
  const dialogue = h("dialog", { class: "fiche-laterale", "aria-label": titre },
    h("div", { class: "ligne" }, h("h2", {}, titre), h("button", { type: "button", class: "discret", autofocus: true, onclick: () => fermer() }, "Fermer")), corps);
  const fermer = (enregistree = false) => {
    if (!enregistree && !confirmerNavigation(dialogue)) return;
    dialogue.close();
    dialogue.remove();
    if (declencheur.isConnected) declencheur.focus({ preventScroll: true });
  };
  dialogue.addEventListener("cancel", (ev) => {
    ev.preventDefault();
    fermer();
  });
  declencheur.closest("main").append(dialogue);
  dialogue.showModal();
  remplir(corps, fermer).catch((erreur) => {
    if (dialogue.open && erreur.code !== "obsolete" && erreur.code !== "expire") corps.replaceChildren(h("p", { class: "erreur", role: "alert" }, texteErreur(erreur)));
  });
}

/** Avancement d'une commande en ligne, à partir de son détail et de son étape. */
function progressionCommandeWeb(d, etape) {
  const retrait = d.mode_livraison === "retrait_magasin";
  const livraison = d.moyen_paiement === "a_la_livraison";
  const payee = ["payee", "facturee", "expediee", "livree"].includes(d.statut);
  const preparee = Boolean(d.colis || d.facture);
  const pas = [
    ["Reçue", true],
    livraison ? ["Confirmée", Boolean(d.colis) || d.statut === "livree"] : ["Payée", payee],
    ...(retrait ? [] : [["Colis prêt", preparee], ["En route", ["en_route", "livree"].includes(etape) || d.statut === "livree"]]),
    [retrait ? "Remise au client" : "Livrée", d.statut === "livree"],
    ...(livraison && !retrait ? [["Facturée", Boolean(d.facture)]] : []),
  ];
  return progressionSuivi(pas, etape === "close");
}

/** Avancement d'une précommande, à partir de son statut et des étapes écrites par les achats et la vente. */
function progressionPrecommande(s) {
  const titres = s.etapes.map((e) => e.titre);
  const a = (debut) => titres.some((t) => t.startsWith(debut));
  const soldee = ["soldee"].includes(s.statut);
  return progressionSuivi([
    ["Inscrit", true],
    ["Acompte payé", a("Acompte reçu")],
    ["Commandé", a("Bon de commande")],
    ["Arrivé", a("Article mis de côté")],
    ["Soldé", soldee],
    ["Livré", a("Colis livré") || a("Commande remise")],
  ], ["expiree", "acompte_conserve", "a_rembourser", "remboursee", "annulee"].includes(s.statut));
}
