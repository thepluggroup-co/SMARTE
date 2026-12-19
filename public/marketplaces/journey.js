"use strict";

const titresJourney = {
  commande_creee: "Commande enregistrée", paiement_confirme: "Paiement confirmé", paiement_echoue: "Paiement échoué",
  prepare: "Colis en préparation",
  expedie: "Colis expédié", en_transit: "Colis en transit", arrive: "Colis arrivé au lieu de remise",
  en_livraison: "Colis en cours de livraison", livre: "Remise effectuée", echec: "Remise reportée",
  retour: "Retour du colis", annulee: "Commande annulée", expiree: "Réservation expirée", a_rembourser: "Remboursement à traiter",
  rembourse: "Remboursement effectué",
};

function chronologieJourney(etapes) {
  const date = new Intl.DateTimeFormat("fr-CM", { timeZone: "Africa/Douala", dateStyle: "medium", timeStyle: "short" });
  const lignes = etapes.filter((e) => Object.hasOwn(titresJourney, e.statut)).map((e) => {
    const heure = element("time", { datetime: e.date }, date.format(new Date(e.date)));
    return element("li", {}, element("strong", {}, titresJourney[e.statut]), " ", heure);
  });
  return element("section", { "aria-label": "Chronologie de la commande" },
    element("h3", {}, "Chronologie"),
    element("ol", { class: "journey-list" }, ...lignes));
}

function assistanceJourney(articles, chemin, reference, jeton) {
  const statut = element("p", { role: "status" });
  const lignes = articles.filter((a) => a.garantieMois !== null || a.notice).map((article) => {
    const garantie = article.garantieMois === null ? null : element("p", {},
      article.garantieMois === 0 ? "Aucune garantie commerciale enregistrée" : `Garantie commerciale enregistrée · ${article.garantieMois} mois`);
    const notice = article.notice ? bouton("Préparer la notice PDF", "button button-secondary", async () => {
      const signal = sceneDialogue.signal;
      notice.disabled = true;
      statut.textContent = "Chargement de la notice…";
      try {
        const url = adresseCommerce(`${chemin}/notices/${encodeURIComponent(article.produitId)}`);
        const reponse = await fetch(url, { cache: "no-store", headers: { Authorization: `Suivi ${jeton}` }, signal });
        if (!reponse.ok || reponse.headers.get("Content-Type")?.split(";")[0] !== "application/pdf") throw new Error();
        const pdf = await reponse.blob();
        if (!notice.isConnected) return;
        const objet = URL.createObjectURL(pdf);
        const fichier = lien("Télécharger la notice PDF", objet, "button button-secondary");
        fichier.download = "notice.pdf";
        fichier.setAttribute("aria-label", `Télécharger la notice PDF · ${article.nom}`);
        notice.replaceWith(fichier);
        fichier.focus();
        signal.addEventListener("abort", () => URL.revokeObjectURL(objet), { once: true });
        statut.textContent = "Notice prête à télécharger.";
      } catch {
        if (notice.isConnected) statut.textContent = "La notice est indisponible. Vous pouvez demander de l’aide à GLOMARI Care.";
      } finally {
        notice.disabled = false;
      }
    }, `Préparer la notice PDF · ${article.nom}`) : null;
    return element("li", {}, element("strong", {}, article.nom), ...(garantie ? [garantie] : []), ...(notice ? [notice] : []));
  });
  return element("section", { class: "journey-assistance", "aria-label": "Notices, garanties et assistance" },
    element("h3", {}, "Notices, garanties et assistance"),
    ...(lignes.length ? [element("ul", { class: "journey-list" }, ...lignes), statut] : []),
    bouton("Contacter GLOMARI Care", "button button-secondary", () => ouvrirCareJourney(reference, jeton)));
}

function ouvrirCareJourney(reference, jeton) {
  const reponses = element("div", { role: "log", "aria-label": "Conversation Care" });
  const statut = element("p", { role: "status" });
  const texte = element("textarea", { id: "care-message", rows: 3, maxlength: 1000, required: "" });
  const envoyer = element("button", { type: "submit", class: "button button-primary" }, "Envoyer le message");
  const conseiller = bouton("Demander un conseiller", "button button-secondary", () => transmettreCareJourney(conversation, statut, conseiller));
  conseiller.hidden = true;
  const formulaire = element("form", { class: "contact-form" },
    element("label", { for: texte.id }, "Votre message"), texte, statut, envoyer);
  let conversation;
  formulaire.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (envoyer.disabled || !texte.value.trim()) return;
    const message = texte.value.trim();
    envoyer.disabled = texte.disabled = true;
    statut.textContent = "Envoi du message…";
    let limiteAtteinte = false;
    try {
      const r = await envoyerCommerce("care/messages", { texte: message, ...conversation, commande: { reference, jeton } });
      if (!formulaire.isConnected) return;
      conversation = { conversation: r.conversation, jeton: r.jeton || conversation?.jeton };
      reponses.append(element("p", {}, element("strong", {}, "Vous"), " · ", message),
        element("p", {}, element("strong", {}, "GLOMARI Care"), " · ", r.message.reponse));
      texte.value = "";
      limiteAtteinte = r.messages_restants === 0;
      statut.textContent = r.ticket ? `Demande transmise · ${r.ticket}`
        : limiteAtteinte ? "Vous pouvez poursuivre avec un conseiller." : "";
      conseiller.hidden = Boolean(r.ticket);
    } catch (e) {
      if (formulaire.isConnected) statut.textContent = messageCommande(e);
    } finally {
      envoyer.disabled = texte.disabled = limiteAtteinte;
    }
  });
  afficher("GLOMARI Care", reponses, formulaire, element("div", { class: "actions" }, conseiller,
    bouton("Retour au suivi", "button button-secondary", () => ouvrirSuivi(reference, jeton))));
}

function transmettreCareJourney(conversation, statut, conseiller) {
  conseiller.hidden = conseiller.disabled = true;
  const nom = element("input", { id: "care-nom", minlength: 2, maxlength: 200, autocomplete: "name", required: "" });
  const telephone = element("input", { id: "care-telephone", type: "tel", maxlength: 30, autocomplete: "tel", required: "" });
  const transmettre = element("button", { type: "submit", class: "button button-primary" }, "Transmettre ma demande");
  const message = element("p", { role: "status" });
  const formulaire = element("form", { class: "contact-form" },
    element("label", { for: nom.id }, "Nom pour le rappel"), nom,
    element("label", { for: telephone.id }, "Téléphone pour le rappel"), telephone, message,
    element("div", { class: "actions" }, transmettre, bouton("Annuler la demande", "button button-secondary", () => {
      formulaire.remove();
      conseiller.hidden = conseiller.disabled = false;
      conseiller.focus();
    })));
  conseiller.parentElement.before(formulaire);
  nom.focus();
  formulaire.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (transmettre.disabled) return;
    transmettre.disabled = true;
    message.textContent = "Transmission en cours…";
    try {
      const r = await envoyerCommerce("care/conseiller", { ...conversation, nom: nom.value, telephone: telephone.value });
      if (!statut.isConnected) return;
      statut.textContent = `Demande transmise · ${r.ticket}`;
      conseiller.hidden = true;
      formulaire.remove();
    } catch (e) {
      if (formulaire.isConnected) message.textContent = messageCommande(e);
    } finally {
      transmettre.disabled = false;
    }
  });
}

function demonstrateurJourney() {
  const etapes = ["Commande enregistrée", "Paiement confirmé", "Préparation", "Prêt à expédier", "En cours de livraison", "Livraison effectuée"];
  const progression = element("input", { type: "range", min: "0", max: "5", value: "0", "aria-label": "Étape de démonstration" });
  const liste = element("ol", { class: "journey-list" }, ...etapes.map((t) => element("li", {}, t)));
  const statut = element("output", { role: "status" });
  const precedent = bouton("Étape précédente", "button button-secondary", () => changer(-1));
  const suivant = bouton("Étape suivante", "button button-primary", () => changer(1));
  function changer(delta) {
    progression.value = String(Math.max(0, Math.min(5, Number(progression.value) + delta)));
    const index = Number(progression.value);
    statut.textContent = etapes[index];
    for (const [i, ligne] of [...liste.children].entries()) {
      if (i === index) ligne.setAttribute("aria-current", "step");
      else ligne.removeAttribute("aria-current");
    }
    precedent.disabled = index === 0;
    suivant.disabled = index === 5;
  }
  progression.addEventListener("input", () => changer(0));
  changer(0);
  afficher("Démonstration du suivi", element("p", {}, "Commande fictive GLM-2026-00842"), statut, progression, liste,
    element("div", { class: "actions" }, precedent, suivant));
}
