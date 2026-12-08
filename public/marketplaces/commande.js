"use strict";

const modesRemise = {
  retrait_magasin: "Retrait en magasin", domicile: "Livraison à domicile",
  point_relais: "Point relais", agence_voyage: "Agence de voyage",
};
const moyensPaiement = { orange_money: "Orange Money", mtn_momo: "MTN MoMo", a_la_livraison: "Paiement à la remise" };
const statutsCommande = {
  reservee: "Commande réservée", payee: "Paiement reçu", facturee: "Commande facturée", expediee: "Commande expédiée",
  livree: "Commande livrée", expiree: "Réservation expirée", annulee: "Commande annulée", a_rembourser: "Paiement à rembourser",
};
const statutsColis = {
  prepare: "En préparation", expedie: "Expédié", en_transit: "En transit", arrive: "Arrivé au point de remise",
  en_livraison: "En livraison", livre: "Livré", echec: "Remise à reprogrammer", retour: "Retourné",
};
let confirmationEnCours = false;
let tentativeCommande;

function adresseCommerce(chemin) {
  return `/marketplace/${contexte.organisationId}/${chemin}`;
}

function envoyerCommerce(chemin, charge) {
  return requetePublique(adresseCommerce(chemin), {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(charge),
  });
}

function sessionCommerce(cle, valeur) {
  const nom = `glomari-${contexte.organisationId}-${cle}`;
  try {
    if (valeur === undefined) return sessionStorage.getItem(nom);
    if (valeur === null) sessionStorage.removeItem(nom);
    else sessionStorage.setItem(nom, valeur);
  } catch {
    return null;
  }
}

function lireTentative() {
  if (tentativeCommande) return tentativeCommande;
  try { return JSON.parse(sessionCommerce("tentative-v2")); }
  catch { return null; }
}

function memoriserTentative(tentative) {
  tentativeCommande = tentative;
  sessionCommerce("tentative-v2", tentative ? JSON.stringify(tentative) : null);
  sessionCommerce("tentative", null);
}

function validerRecu(resultat, origine) {
  const suivi = adresseSuivi(resultat.reference, resultat.jeton);
  sessionCommerce("derniere-commande", suivi);
  for (const { produit_id, quantite } of resultat.lignes) {
    const reste = (selection.get(produit_id) ?? 0) - quantite;
    if (reste > 0) selection.set(produit_id, reste);
    else selection.delete(produit_id);
  }
  enregistrerSelection();
  memoriserTentative(null);
  if (fenetre.open && origine.isConnected) {
    history.replaceState(null, "", suivi);
    ouvrirSuivi(resultat.reference, resultat.jeton);
  } else annoncer("Commande enregistrée. Retrouvez son lien dans Mon espace.");
}

function aPayer(recu) {
  return element("div", { class: "quote" },
    element("ul", { class: "basket-list" }, ...recu.lignes.map((ligne) =>
      element("li", { class: "basket-row" }, `${ligne.quantite} × ${ligne.nom}`, element("strong", {}, prix(ligne.total_ttc))))),
    element("p", { class: "basket-row" }, "Frais de remise", element("strong", {}, prix(recu.frais_livraison))),
    element("p", { class: "basket-total" }, "Total TTC", element("strong", {}, prix(recu.total_ttc))));
}

function messageCommande(e) {
  if (e.message === "stock_insuffisant" && e.details) {
    const article = catalogue.find(({ id }) => id === e.details.produitId)?.titre;
    return `${article ? `${article} · ` : ""}${e.details.disponible} disponible(s) dans ce magasin. Ajustez le panier ou changez de magasin.`;
  }
  const messages = {
    catalogue_non_publie: "Le produit n’est plus proposé. Retirez-le du panier pour continuer.",
    stock_insuffisant: "Le stock disponible a changé. Mettez à jour les quantités ou choisissez un autre magasin.",
    telephone_invalide: "Vérifiez le numéro de téléphone.",
    lieu_invalide: "Ce magasin est indisponible. Choisissez un autre lieu.",
    zone_invalide: "Choisissez une zone de livraison valide.",
    point_relais_invalide: "Choisissez un point relais valide.",
    donnees_invalides: "Vérifiez les informations saisies.",
    reference_glomari_en_conflit: "Cette tentative correspond déjà à une commande. Vérifiez son suivi avant de passer une nouvelle commande.",
    paiement_indisponible: "Ce moyen de paiement est temporairement indisponible.",
    paiement_impossible: "Vérifiez le statut de la commande avant de relancer le paiement.",
    introuvable: "Ce produit, cette boutique ou ce lien de suivi est indisponible.",
    trop_de_tentatives: "Patientez quelques instants avant de réessayer.",
  };
  return messages[e.message] ?? "SMARTE n’a pas confirmé la demande. Réessayez dans quelques instants.";
}

function selectionner(nom, options) {
  return element("select", { name: nom, required: "" }, ...options.map(([id, texte]) => element("option", { value: id }, texte)));
}

async function ouvrirCommande(repriseSeule = false) {
  const chargement = element("p", { role: "status" }, "Chargement des options de remise…");
  afficher("Commander", chargement);
  if (confirmationEnCours) {
    chargement.textContent = "Une confirmation de commande est en cours. Patientez quelques instants.";
    return;
  }
  const tentative = lireTentative();
  if (tentative) {
    chargement.textContent = "Vérification de votre dernière confirmation…";
    try {
      const resultat = await envoyerCommerce("vitrine/commandes/reprendre", tentative);
      if (confirmationEnCours || lireTentative()?.reference !== tentative.reference) return;
      validerRecu(resultat, chargement);
      return;
    } catch (e) {
      if (!chargement.isConnected || !fenetre.open) return;
      if (e.statut !== 404) {
        chargement.textContent = "La dernière confirmation n’a pas pu être vérifiée.";
        chargement.after(bouton("Réessayer", "button button-secondary", () => ouvrirCommande(repriseSeule === true)));
        return;
      }
    }
  }
  if (repriseSeule === true) {
    chargement.textContent = "Aucune commande confirmée pour cette tentative. Vous pouvez reprendre depuis le panier.";
    chargement.after(bouton("Voir mon panier", "button button-primary", () => ouvrirSelection()));
    return;
  }
  chargement.textContent = "Chargement des options de remise…";
  try {
    const zones = await chargerZonesCommande();
    if (!fenetre.open || !chargement.isConnected) return;
    if (!zones.lieux.length) {
      chargement.textContent = "Aucun magasin ne traite de commande en ligne actuellement.";
      return;
    }
    formulaireCommande(zones);
  } catch (e) {
    chargement.textContent = messageCommande(e);
  }
}

function formulaireCommande(zones) {
  const lignes = Array.from(selection, ([produitId, quantite]) => ({ produitId, quantite }));
  const modes = zones.modes_livraison.filter((mode) => {
    if (mode === "point_relais") return zones.points_relais.length;
    if (mode === "domicile" || mode === "agence_voyage") return zones.zones.length;
    return mode === "retrait_magasin";
  });
  const choix = (nom, ids, textes) => selectionner(nom, ids.map((id) => [id, textes[id]]));
  const champ = (nom, controle) => {
    controle.id = `commande-${controle.name}`;
    return element("div", {}, element("label", { for: controle.id }, nom), controle);
  };
  const magasin = selectionner("lieuId", zones.lieux.map(({ id, nom }) => [id, nom]));
  const remise = choix("modeLivraison", modes, modesRemise);
  if (modes.includes("retrait_magasin")) remise.value = "retrait_magasin";
  const zone = selectionner("zoneId", zones.zones.map(({ id, nom, frais }) => [id, `${nom} · ${prix(frais)}`]));
  const relais = selectionner("pointRelaisId", zones.points_relais.map(({ id, nom, adresse }) => [id, adresse ? `${nom} · ${adresse}` : nom]));
  const adresse = element("input", { name: "adresse", maxlength: 500, autocomplete: "street-address" });
  const moyen = choix("moyenPaiement", zones.moyens_paiement.filter((id) => id === "a_la_livraison" || contexte.paiementsGlomari?.includes(id)), moyensPaiement);
  moyen.value = "a_la_livraison";
  const champZone = champ("Zone de remise", zone);
  const champRelais = champ("Point relais", relais);
  const champAdresse = champ("Adresse ou agence de destination", adresse);
  const parEtapes = catalogueV3();
  const identite = element("div", { class: "checkout-etape" },
    champ("Nom complet", element("input", { name: "nomClient", required: "", minlength: 2, maxlength: 200, autocomplete: "name" })),
    champ("Téléphone", element("input", { name: "telephone", type: "tel", required: "", maxlength: 30, autocomplete: "tel" })));
  const choixRemise = element("div", { class: "checkout-etape" },
    champ("Magasin", magasin), champ("Mode de remise", remise), champZone, champRelais, champAdresse, champ("Moyen de paiement", moyen));
  const champs = element("fieldset", { class: "checkout-fields" },
    element("legend", {}, "Coordonnées et remise"), identite, choixRemise);
  const recap = element("div", { "aria-live": "polite" });
  const erreur = element("p", { role: "alert" });
  const confirmer = element("button", { type: "submit", class: "button button-primary" }, "Vérifier le total");
  const retour = bouton("Retour au panier", "button button-secondary", () => ouvrirSelection());
  let etape = 0;
  const progression = element("ol", { class: "checkout-progression", "aria-label": "Étapes de commande" },
    ...["Coordonnées", "Remise et paiement", "Récapitulatif"].map((t) => element("li", {}, t)));
  const revenir = bouton("Modifier l’étape précédente", "button button-secondary", () => afficherEtape(etape - 1, true));
  const continuer = bouton("Continuer vers la remise", "button button-primary", () => {
    if ([...identite.querySelectorAll("input")].every((c) => c.reportValidity())) afficherEtape(1, true);
  });
  const actions = element("div", { class: "actions" }, retour, confirmer);
  if (parEtapes) actions.prepend(revenir, continuer);
  const formulaire = element("form", { class: "contact-form" }, ...(parEtapes ? [progression] : []), champs, recap, erreur, actions);
  let devis;

  function afficherEtape(index, focus = false) {
    if (!parEtapes) return;
    etape = index;
    identite.hidden = etape !== 0;
    choixRemise.hidden = etape !== 1;
    champs.hidden = etape === 2;
    recap.hidden = etape !== 2;
    continuer.hidden = etape !== 0;
    revenir.hidden = etape === 0;
    confirmer.hidden = etape === 0;
    for (const [i, li] of [...progression.children].entries()) {
      if (i === etape) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    }
    if (focus) (etape === 0 ? identite.querySelector("input") : etape === 1 ? magasin : confirmer).focus();
  }
  function champsRemise() {
    const avecZone = remise.value === "domicile" || remise.value === "agence_voyage";
    champZone.hidden = champAdresse.hidden = zone.disabled = adresse.disabled = !avecZone;
    adresse.required = avecZone;
    champRelais.hidden = relais.disabled = remise.value !== "point_relais";
    moyen.querySelector('[value="a_la_livraison"]').textContent = remise.value === "retrait_magasin" ? "Paiement au retrait" : "Paiement à la livraison";
  }
  function afficherDevis(resultat) {
    devis = resultat;
    recap.replaceChildren(aPayer(resultat));
    confirmer.textContent = "Confirmer la commande";
    afficherEtape(2, true);
  }
  champsRemise();
  afficherEtape(0);
  remise.addEventListener("change", champsRemise);
  formulaire.addEventListener("input", () => {
    devis = undefined;
    recap.replaceChildren();
    confirmer.textContent = "Vérifier le total";
    erreur.textContent = "";
  });
  formulaire.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (confirmer.disabled) return;
    if (confirmationEnCours) {
      erreur.textContent = "Une confirmation de commande est en cours. Patientez quelques instants.";
      return;
    }
    if (parEtapes && etape === 0) { continuer.click(); return; }
    const choix = Object.fromEntries(new FormData(formulaire));
    const charge = { ...choix, lignes, glomari: { version: 1, devise: "XAF", devis: true } };
    const confirme = Boolean(devis);
    if (confirme) {
      const tentative = lireTentative() || {
        reference: sessionCommerce("tentative") || crypto.randomUUID(),
        reprise: btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
          .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""),
      };
      memoriserTentative(tentative);
      charge.glomari = { version: 1, devise: "XAF", ...tentative, totalAttenduTtc: devis.total_ttc };
      const montants = new Map(devis.lignes.map((ligne) => [ligne.produit_id, ligne.total_ttc]));
      charge.lignes = lignes.map((ligne) => ({ ...ligne, totalAttenduTtc: montants.get(ligne.produitId) }));
    }
    confirmer.disabled = retour.disabled = revenir.disabled = champs.disabled = true;
    erreur.textContent = "";
    if (confirme) confirmationEnCours = true;
    try {
      const resultat = await envoyerCommerce("vitrine/commandes", charge);
      if (!confirme) {
        afficherDevis(resultat);
        return;
      }
      validerRecu(resultat, formulaire);
    } catch (e) {
      if (e.message === "prix_modifie" && e.details) {
        memoriserTentative(null);
        afficherDevis(e.details);
        erreur.textContent = "Le total a changé. Vérifiez le nouveau montant avant de confirmer.";
      } else {
        if (e.message === "stock_insuffisant") {
          memoriserTentative(null);
        }
        erreur.textContent = messageCommande(e);
        if (e.message === "reference_glomari_en_conflit") {
          erreur.append(" ", bouton("Commencer une nouvelle commande", "button button-secondary", () => {
            memoriserTentative(null);
            ouvrirCommande();
          }));
        }
      }
    } finally {
      if (confirme) confirmationEnCours = false;
      confirmer.disabled = retour.disabled = revenir.disabled = champs.disabled = false;
      if (parEtapes && etape === 2 && formulaire.isConnected) confirmer.focus();
    }
  });
  afficher("Commander", formulaire);
  const animation = parEtapes ? progression : recap;
  chargerAnimations(animation, (module, signal) => module.CheckoutAnimation(animation, signal));
}

function adresseSuivi(reference, jeton) {
  const url = new URL(location.href);
  const choix = new URLSearchParams(url.search);
  url.search = new URLSearchParams({ o: contexte.organisationId });
  if (choix.get("v3") === "1") url.searchParams.set("v3", "1");
  if (choix.get("catalogue") === "historique") url.searchParams.set("catalogue", "historique");
  url.hash = new URLSearchParams({ suivi: reference, jeton });
  return url.pathname + url.search + url.hash;
}

function ouvrirSuivi(reference, jeton) {
  mesurerCatalogue("suivi");
  const contenu = element("div", { class: "tracking" });
  const scene = element("div", { class: "dispatch-tracking" });
  const statut = element("p", { role: "status" }, "Chargement du suivi…");
  const instruction = element("div", { role: "status" });
  const actualiser = bouton("Actualiser le suivi", "button button-secondary", () => lire());
  const partager = lien("Lien de suivi de cette commande", adresseSuivi(reference, jeton), "tracking-link");
  const chemin = `commandes/${encodeURIComponent(reference)}`;
  const actions = element("div", { class: "actions" }, actualiser);
  let attenteJusque = 0;
  let minuterie;
  let lectureEnCours = false;
  let lancementEnCours = false;
  let signalDialogue;
  let animation;

  function afficherScene(commande) {
    animation?.abort();
    animation = new AbortController();
    if (!commande) {
      scene.replaceChildren();
      scene.removeAttribute("data-dispatch-tracking");
      return;
    }
    chargerAnimations(scene, (module, signal) => module.OrderTrackingAnimation(scene, commande, signal), animation.signal);
  }

  function actif() { return !signalDialogue.aborted && fenetre.open && contenu.isConnected; }

  async function lire() {
    if (lectureEnCours || !actif()) return;
    clearTimeout(minuterie);
    lectureEnCours = true;
    actualiser.disabled = true;
    try {
      const r = await requetePublique(adresseCommerce(`${chemin}?jeton=${encodeURIComponent(jeton)}&journey=1`), {
        signal: signalDialogue,
      });
      if (!actif()) return;
      let etat = r.statut;
      if (etat === "reservee" && !r.colis && Date.parse(r.expire_le) <= Date.now()) etat = "expiree";
      afficherScene({ ...r, statut: etat });
      statut.textContent = statutsCommande[etat] || "Suivi de la commande";
      const lieu = r.zone || r.point_relais || r.lieu;
      const details = [element("p", {}, [modesRemise[r.mode_livraison], lieu].filter(Boolean).join(" · ")), aPayer(r)];
      if (etat === "reservee" && !r.colis) {
        const echeance = new Intl.DateTimeFormat("fr-CM", {
          timeZone: "Africa/Douala", dateStyle: "medium", timeStyle: "short",
        }).format(new Date(r.expire_le));
        details.push(element("p", {}, `Réservation jusqu’au ${echeance} (heure de Douala).`));
      }
      if (r.paiement_en_ligne === "reussi" && etat !== "payee") details.push(element("p", {}, "Paiement confirmé par l’opérateur."));
      if (r.colis) details.push(element("p", {}, `Colis · ${statutsColis[r.colis.statut] ?? r.colis.statut}`));
      if (r.etapes?.length) details.push(chronologieJourney(r.etapes));
      details.push(assistanceJourney(r.articles ?? [], chemin, reference, jeton));
      contenu.replaceChildren(...details);
      actions.replaceChildren(actualiser);
      if (etat === "reservee" && r.moyen_paiement === "a_la_livraison") {
        instruction.textContent = `${prix(r.total_ttc)} à régler ${r.mode_livraison === "retrait_magasin" ? "au retrait" : "à la livraison"}.`;
      } else if (etat === "reservee") {
        if (r.paiement_en_ligne === "echoue") {
          attenteJusque = 0;
          instruction.textContent = "Le dernier paiement a échoué. Vous pouvez réessayer.";
        }
        if (r.paiement_en_ligne === "lance" && !attenteJusque) attenteJusque = Date.now() + 600000;
        if (attenteJusque > Date.now()) {
          if (!instruction.textContent) instruction.textContent = "En attente de la confirmation du paiement.";
          minuterie = setTimeout(lire, 5000);
        } else if (r.paiement_en_ligne === "lance") {
          instruction.textContent = "Confirmation encore en attente. Utilisez ce lien pour suivre votre commande.";
        } else {
          actions.prepend(bouton(`Payer avec ${moyensPaiement[r.moyen_paiement]}`, "button button-primary", payer));
        }
      } else {
        instruction.replaceChildren();
      }
    } catch (e) {
      if (!actif()) return;
      statut.textContent = e.message === "introuvable" ? messageCommande(e) : "Le suivi est temporairement indisponible. Actualisez pour réessayer.";
      afficherScene(null);
      actions.replaceChildren(actualiser);
      instruction.replaceChildren();
      if (e.message === "introuvable") {
        attenteJusque = 0;
        contenu.replaceChildren();
      }
      if (attenteJusque > Date.now()) minuterie = setTimeout(lire, 5000);
    } finally {
      lectureEnCours = false;
      actualiser.disabled = false;
    }
  }

  async function payer() {
    if (lancementEnCours) return;
    lancementEnCours = true;
    actions.querySelector(".button-primary").disabled = true;
    instruction.textContent = "Lancement du paiement…";
    try {
      const r = await envoyerCommerce(`${chemin}/payer`, { jeton });
      if (!actif()) return;
      afficherScene(null);
      attenteJusque = Date.now() + 600000;
      instruction.textContent = r.instruction.texte || "En attente de la confirmation du paiement.";
      if (r.instruction.type === "lien" && /^https:\/\//i.test(r.instruction.url)) {
        const operateur = lien("Ouvrir la page de l’opérateur", r.instruction.url, "button button-secondary");
        operateur.target = "_blank";
        operateur.rel = "noopener noreferrer";
        instruction.append(" ", operateur);
      }
      await lire();
    } catch (e) {
      if (!actif()) return;
      instruction.textContent = messageCommande(e);
      if (!e.statut || e.statut >= 500) await lire();
    } finally {
      lancementEnCours = false;
      const action = actions.querySelector(".button-primary");
      if (action) action.disabled = false;
    }
  }

  afficher(`Commande ${reference}`, statut, contenu, instruction, actions, partager, scene);
  signalDialogue = sceneDialogue.signal;
  signalDialogue.addEventListener("abort", () => {
    clearTimeout(minuterie);
    animation?.abort();
  }, { once: true });
  lire();
}

async function ouvrirLienGlomari() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const reference = fragment.get("suivi");
  const jeton = fragment.get("jeton");
  if (/^WEB-\d{4}-\d{6}$/.test(reference ?? "") && /^[\w-]{43}$/.test(jeton ?? "")) {
    ouvrirSuivi(reference, jeton);
    return;
  }
  if (/^PRE-\d{4}-\d{6}$/.test(reference ?? "") && /^[\w-]{43}$/.test(jeton ?? "")) {
    ouvrirSuiviPrecommande(reference, jeton);
    return;
  }
  const produit = params.get("produit");
  if (produit) {
    let offre = catalogue.find(({ id }) => id === produit);
    if (catalogueV3() && !offre && /^[a-f0-9-]{36}$/i.test(produit)) {
      try { [offre] = await referencesCatalogue([produit]); }
      catch { annoncer("La fiche n’a pas pu être chargée."); }
    }
    if (offre) ouvrirFiche(offre);
  } else if (location.hash === "#panier") ouvrirSelection();
}

function ouvrirEspaceGlomari() {
  const dernier = sessionCommerce("derniere-commande");
  const precommande = sessionCommerce("derniere-precommande");
  const reprise = lireTentative() ? bouton("Reprendre ma commande", "button button-secondary", () => ouvrirCommande(true)) : null;
  const suivre = (texte, adresse) => {
    const ancre = lien(texte, adresse, "button button-secondary");
    ancre.addEventListener("click", (event) => {
      if (ancre.href === location.href) {
        event.preventDefault();
        ouvrirLienGlomari();
      }
    });
    return ancre;
  };
  afficher("Mon espace",
    element("p", {}, dernier || precommande || reprise ? "Retrouvez votre dernière commande sur cet appareil." : "Ouvrez votre panier ou utilisez le lien reçu après votre commande."),
    element("div", { class: "actions" },
      bouton("Voir mon panier", "button button-primary", () => ouvrirSelection()),
      bouton("Voir mes points", "button button-secondary", ouvrirRewards),
      ...(reprise ? [reprise] : []),
      ...(dernier ? [suivre("Suivre ma dernière commande", dernier)] : []),
      ...(precommande ? [suivre("Suivre ma précommande", precommande)] : [])));
}

window.addEventListener("hashchange", () => {
  if (!apercu && contexte) ouvrirLienGlomari();
});
