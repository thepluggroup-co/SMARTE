"use strict";
/* Précommandes d'arrivage de GLOMARI (lot 3A) dans la vitrine : campagnes ouvertes mises en avant, inscription, acompte et suivi.
   Le serveur calcule tout (prix, acompte, places restantes) : la vitrine affiche et transmet. */

const statutsPrecommande = {
  en_attente: "En attente de l’acompte", expiree: "Délai de paiement dépassé", validee: "Acompte payé : votre place est réservée",
  servie: "Article arrivé : solde à payer", soldee: "Précommande soldée", acompte_conserve: "Acompte conservé",
  a_rembourser: "Acompte à rembourser", remboursee: "Acompte remboursé", annulee: "Précommande annulée",
};
const etapesArrivage = {
  commandee: "Commandée au fabricant", achetee: "Achetée", en_production: "En production", expediee: "Expédiée", en_transport: "En transport",
  arrivee_port: "Arrivée au port", dedouanee: "Dédouanée", enlevee: "Enlevée", livree: "Livrée", en_stock: "En stock",
};
const moyensAcompte = (moyens) => moyens.filter((id) => contexte.paiementsGlomari?.includes(id));
const dateCampagne = (jour) => new Date(`${String(jour).slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
const heureCampagne = (instant) => new Date(instant).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

function photoCampagne(k) {
  const position = k.produit.photos[0];
  if (!position) return element("div", { class: "campagne-photo campagne-sans-photo", "aria-hidden": "true" }, "Précommande");
  const image = element("img", { class: "campagne-photo", alt: "", loading: "lazy", width: "560", height: "360" });
  image.src = adresseCommerce(`produits/${k.produit.id}/photos/${position}?branche=GLOMARI`);
  return image;
}

function jaugeCampagne(k) {
  const remplissage = element("span");
  remplissage.style.width = `${k.progression}%`;
  return element("div", {
    class: "campagne-jauge", role: "progressbar", "aria-label": "Avancement vers l’objectif de la campagne",
    "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(k.progression),
  }, remplissage);
}

const etatCampagne = (k) => k.complet ? "Complet : plus de place disponible"
  : k.seuil_atteint ? "Objectif atteint : l’arrivage est commandé" : `${k.progression} % de l’objectif atteint`;

function carteCampagnePublique(k) {
  const ouvrir = bouton(k.complet ? "Complet" : "Précommander", "button button-primary", () => ouvrirCampagne(k.id), `Précommander · ${k.titre}`);
  ouvrir.disabled = k.complet;
  return element("article", { class: "campagne" }, photoCampagne(k),
    element("div", { class: "campagne-corps" },
      element("span", { class: "campagne-badge" }, `Jusqu’au ${dateCampagne(k.date_limite)}`),
      element("h3", {}, k.titre),
      ...(k.titre !== k.produit.nom ? [element("p", { class: "campagne-etat" }, k.produit.nom)] : []),
      element("p", { class: "campagne-prix" }, prix(k.prix_ttc)),
      element("p", { class: "campagne-etat" }, `Acompte : ${prix(k.acompte_unitaire)} par pièce`),
      jaugeCampagne(k),
      element("p", { class: "campagne-etat" }, etatCampagne(k)),
      element("div", { class: "actions" }, ouvrir)));
}

/** Appelée au démarrage de la vitrine GLOMARI : la section reste cachée sans campagne ouverte. */
async function chargerCampagnes() {
  let reponse;
  try { reponse = await requetePublique(adresseCommerce("campagnes")); }
  catch { return; }
  if (!reponse.campagnes.length) return;
  trouver("#campagnes").replaceChildren(...reponse.campagnes.map(carteCampagnePublique));
  trouver("#precommandes").hidden = false;
  trouver("#lien-precommandes").hidden = false;
  const nombre = reponse.campagnes.length;
  trouver(".hero .actions").append(lien(nombre > 1 ? `Voir les ${nombre} précommandes` : "Voir la précommande en cours", "#precommandes", "button button-campagne"));
}

function messagePrecommande(e) {
  const messages = {
    campagne_close: "Cette campagne n’accepte plus d’inscription.",
    campagne_complete: e.details ? `Il reste ${e.details.disponible} pièce(s) disponible(s). Réduisez la quantité.` : "La campagne est complète.",
    conditions_non_acceptees: "Acceptez les conditions de la précommande pour continuer.",
    paiement_impossible: "Le délai de paiement de l’acompte est dépassé ou la campagne est close. Actualisez le suivi.",
  };
  return messages[e.message] ?? messageCommande(e);
}

async function ouvrirCampagne(id) {
  afficher("Précommande", element("p", { role: "status" }, "Chargement de la campagne…"));
  const signal = sceneDialogue.signal;
  let k;
  try { k = await requetePublique(adresseCommerce(`campagnes/${id}`), { signal }); }
  catch (e) {
    if (!signal.aborted) afficher("Précommande", element("p", { role: "alert" }, e.message === "introuvable" ? "Cette campagne est close ou n’existe plus." : messagePrecommande(e)));
    return;
  }
  if (signal.aborted) return;
  const resume = [
    ...(k.produit.photos.length ? [photoCampagne(k)] : []),
    ...(k.texte ? [element("p", {}, k.texte)] : []),
    element("p", { class: "campagne-prix" }, `${prix(k.prix_ttc)} par pièce`),
    element("p", {}, `Acompte : ${prix(k.acompte_unitaire)} par pièce, à payer maintenant par Mobile Money. Solde à payer dans les ${k.delai_solde_jours} jours après l’arrivée.`),
    jaugeCampagne(k), element("p", { class: "campagne-etat" }, `${etatCampagne(k)} · inscriptions jusqu’au ${dateCampagne(k.date_limite)}`),
  ];
  const moyens = moyensAcompte(k.moyens_paiement);
  if (k.complet || !moyens.length) {
    afficher(k.titre, ...resume, element("p", { role: "status" }, k.complet ? "La campagne est complète." : "Le paiement en ligne de l’acompte est indisponible pour le moment. Réessayez plus tard."));
    return;
  }
  const champ = (texte, controle) => {
    controle.id = `precommande-${controle.name}`;
    return element("div", {}, element("label", { for: controle.id }, texte), controle);
  };
  const quantite = element("input", { name: "quantite", type: "number", min: "1", max: "10000", value: "1", required: "" });
  const total = element("p", { class: "basket-total", "aria-live": "polite" });
  const calculer = () => {
    const q = Number.isSafeInteger(Number(quantite.value)) && Number(quantite.value) > 0 ? Number(quantite.value) : 0;
    total.replaceChildren("Acompte à payer", element("strong", {}, prix(q * k.acompte_unitaire)));
  };
  quantite.addEventListener("input", calculer);
  calculer();
  const accepte = element("input", { type: "checkbox", name: "conditions", required: "" });
  const erreur = element("p", { role: "alert" });
  const envoyer = element("button", { type: "submit", class: "button button-primary" }, "Réserver ma place");
  const formulaire = element("form", { class: "checkout-fields precommande" },
    champ("Nom complet", element("input", { name: "nomClient", required: "", minlength: "2", maxlength: "200", autocomplete: "name" })),
    champ("Téléphone Mobile Money", element("input", { name: "telephone", type: "tel", required: "", maxlength: "30", autocomplete: "tel" })),
    champ("Quantité", quantite),
    champ("Moyen de paiement de l’acompte", selectionner("moyenPaiement", moyens.map((m) => [m, moyensPaiement[m]]))),
    element("details", {}, element("summary", {}, "Conditions de la précommande"), element("p", {}, k.conditions)),
    element("label", {}, accepte, " J’ai lu et j’accepte les conditions de la précommande"),
    total, erreur, element("div", { class: "actions" }, envoyer));
  formulaire.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (envoyer.disabled) return;
    const v = Object.fromEntries(new FormData(formulaire));
    envoyer.disabled = true;
    erreur.textContent = "";
    try {
      const r = await envoyerCommerce(`campagnes/${k.id}/inscriptions`, {
        nomClient: v.nomClient.trim(), telephone: v.telephone.trim(), quantite: Number(v.quantite), moyenPaiement: v.moyenPaiement, conditionsAcceptees: accepte.checked,
      });
      const suivi = adresseSuivi(r.reference, r.jeton);
      sessionCommerce("derniere-precommande", suivi);
      if (fenetre.open && formulaire.isConnected) {
        history.replaceState(null, "", suivi);
        ouvrirSuiviPrecommande(r.reference, r.jeton);
      } else annoncer(`Précommande ${r.reference} enregistrée. Retrouvez son lien dans Mon espace.`);
    } catch (e) {
      erreur.textContent = messagePrecommande(e);
      envoyer.disabled = false;
    }
  });
  afficher(k.titre, ...resume, formulaire);
}

/** Par le lien de suivi (#suivi=PRE-…&jeton=…) : état, paiement de l'acompte et étapes de l'arrivage. */
function ouvrirSuiviPrecommande(reference, jeton) {
  const chemin = `precommandes/${reference}`;
  const contenu = element("div", { "aria-live": "polite" }, element("p", { role: "status" }, "Chargement de la précommande…"));
  const instruction = element("p", { role: "status" });
  const actualiser = bouton("Actualiser", "button button-secondary", () => lire());
  const actions = element("div", { class: "actions precommande" }, actualiser);
  afficher(`Précommande ${reference}`, contenu, instruction, actions);
  const signal = sceneDialogue.signal;
  let paiementJusque = 0;
  let relance;
  signal.addEventListener("abort", () => clearTimeout(relance));

  async function lire() {
    clearTimeout(relance);
    actualiser.disabled = true;
    try {
      const r = await requetePublique(adresseCommerce(`${chemin}?jeton=${encodeURIComponent(jeton)}`), { signal });
      if (signal.aborted) return;
      const lignes = [
        element("p", { class: "campagne-badge" }, `${statutsPrecommande[r.statut] ?? r.statut}${r.motif ? ` (${r.motif})` : ""}`),
        element("p", {}, `${r.quantite} × ${r.produit} · ${r.campagne.titre}`),
        element("p", { class: "basket-row" }, "Acompte", element("strong", {}, prix(r.acompte))),
        element("p", { class: "basket-row" }, "Total de la précommande", element("strong", {}, prix(r.total_ttc))),
        jaugeCampagne(r.campagne),
        element("p", { class: "campagne-etat" }, `${r.campagne.progression} % de l’objectif · inscriptions jusqu’au ${dateCampagne(r.campagne.date_limite)}`),
      ];
      if (r.solde) {
        const avant = new Date(r.solde.avant).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
        lignes.push(element("p", {}, `Solde à payer : ${prix(r.solde.montant)}, avant le ${avant}. GLOMARI vous envoie le lien de paiement du solde.`));
      }
      if (r.etapes.length) lignes.push(element("h3", {}, "Arrivage"), element("ul", {}, ...r.etapes.map((x) => element("li", {}, `${etapesArrivage[x.etape] ?? x.etape} · ${dateCampagne(x.date)}`))));
      lignes.push(element("details", {}, element("summary", {}, "Conditions acceptées"), element("p", {}, r.conditions)));
      contenu.replaceChildren(...lignes);
      actions.querySelector(".payer")?.remove();
      if (r.statut === "en_attente") {
        if (!paiementJusque) instruction.textContent = `Payez l’acompte avant ${heureCampagne(r.expire_le)} pour garder votre place.`;
        actions.prepend(bouton(`Payer l’acompte avec ${moyensPaiement[r.moyen_paiement]}`, "button button-primary payer", payer));
      } else if (paiementJusque) {
        paiementJusque = 0;
        instruction.textContent = r.statut === "validee" ? "Paiement reçu : votre place est réservée." : "";
      }
      if (paiementJusque > Date.now()) relance = setTimeout(lire, 6000);
    } catch (e) {
      if (!signal.aborted) instruction.textContent = messagePrecommande(e);
    } finally {
      actualiser.disabled = false;
    }
  }

  async function payer(event) {
    event.currentTarget.disabled = true;
    instruction.textContent = "Lancement du paiement…";
    try {
      const r = await envoyerCommerce(`${chemin}/payer`, { jeton });
      if (signal.aborted) return;
      paiementJusque = Date.now() + 600000;
      instruction.textContent = r.instruction.texte || "Confirmez le paiement sur votre téléphone.";
      if (r.instruction.type === "lien" && /^https:\/\//i.test(r.instruction.url)) {
        const operateur = lien("Ouvrir la page de l’opérateur", r.instruction.url, "button button-secondary");
        operateur.target = "_blank";
        operateur.rel = "noopener noreferrer";
        instruction.append(" ", operateur);
      }
    } catch (e) {
      if (!signal.aborted) instruction.textContent = messagePrecommande(e);
    }
    await lire();
  }

  lire();
}
