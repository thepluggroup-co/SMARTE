"use strict";

const branche = document.body.dataset.marketplace;
const formation = branche === "gta";
const params = new URLSearchParams(location.search);
const apercu = params.get("apercu") === "1" || location.protocol === "file:";
let catalogue = [];
let stockage = `sgc-marketplace-${branche}`;
let contexte;
let zonesCommande;
const demandes = new Map();
const formatPrix = new Intl.NumberFormat("fr-CM", { style: "currency", currency: "XAF", currencyDisplay: "code" });
const prix = (montant, devise = "XAF") => devise === "XAF"
  ? formatPrix.format(montant).replace("XAF", "FCFA")
  : new Intl.NumberFormat("fr-CM", { style: "currency", currency: devise }).format(montant);
const trouver = (selecteur) => document.querySelector(selecteur);
const grille = trouver("#grille");
const filtres = trouver("#filtres");
const recherche = trouver("#recherche");
const tri = trouver("#tri");
const dialogue = trouver("#dialogue");
const fenetre = trouver("#fenetre");
const boutonSelection = trouver(".selection");
const toast = trouver(".toast");
let domaine = "";
let minuterie;
let sceneDialogue;

function lire(cle, defaut) {
  try {
    return JSON.parse(localStorage.getItem(cle)) ?? defaut;
  } catch {
    return defaut;
  }
}

function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // La navigation reste utilisable si le navigateur bloque le stockage local.
  }
}

const selection = new Map();

function chargerSelection() {
  const conserve = lire(stockage, {});
  if (!formation && typeof catalogueV3 === "function" && catalogueV3()) {
    const idValide = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
    for (const [id, quantite] of Object.entries(conserve).slice(0, 50)) {
      if (idValide.test(id) && Number.isSafeInteger(quantite) && quantite > 0 && quantite <= 10000) selection.set(id, quantite);
    }
    return;
  }
  for (const { id } of catalogue) {
    if (Number.isSafeInteger(conserve[id]) && conserve[id] > 0) {
      selection.set(id, formation ? 1 : conserve[id]);
    }
  }
}

function element(tag, attributs = {}, ...enfants) {
  const noeud = document.createElement(tag);
  for (const [nom, valeur] of Object.entries(attributs)) noeud.setAttribute(nom, valeur);
  noeud.append(...enfants);
  return noeud;
}

function bouton(texte, classe, action, nom = texte) {
  const controle = element("button", { type: "button", class: classe, "aria-label": nom }, texte);
  controle.addEventListener("click", action);
  return controle;
}

function lien(texte, adresse, classe) {
  return element("a", { href: adresse, class: classe }, texte);
}

async function requetePublique(url, options = {}) {
  const delai = AbortSignal.timeout(12000);
  const signal = options.signal ? AbortSignal.any?.([options.signal, delai]) ?? options.signal : delai;
  const reponse = await fetch(url, { cache: "no-store", ...options, signal });
  const contenu = await reponse.json().catch(() => null);
  if (!reponse.ok || !contenu) {
    throw Object.assign(new Error(contenu?.erreur ?? "indisponible"), { statut: reponse.status, details: contenu?.details });
  }
  return contenu;
}

function annoncer(message) {
  clearTimeout(minuterie);
  toast.textContent = message;
  minuterie = setTimeout(() => { toast.textContent = ""; }, 3200);
}

function afficher(titre, ...contenu) {
  sceneDialogue?.abort();
  sceneDialogue = new AbortController();
  const entete = element("h2", { id: "titre-fenetre", tabindex: "-1" }, titre);
  dialogue.replaceChildren(entete, ...contenu);
  if (!fenetre.open) fenetre.showModal();
  entete.focus({ preventScroll: true });
  fenetre.scrollTop = 0;
}

fenetre.addEventListener("close", () => {
  if (!fenetre.open) {
    sceneDialogue?.abort();
    fenetre.removeAttribute("data-dispatch-skip");
  }
});

function chargerAnimations(cible, montage, signal = sceneDialogue.signal) {
  if (formation || apercu) return;
  import("/marketplaces/dispatch/experience.js").then((module) => {
    if (!signal.aborted && fenetre.open && cible.isConnected) montage(module, signal);
  }).catch(() => {
    // Les médias et contrôles standards restent utilisables en cas de téléchargement interrompu.
  });
}

function enregistrerSelection() {
  ecrire(stockage, Object.fromEntries(selection));
  const nombre = [...selection.values()].reduce((total, quantite) => total + quantite, 0);
  trouver(".count").textContent = nombre;
  for (const boutonCatalogue of grille.querySelectorAll("[data-formation]")) {
    const choisi = selection.has(boutonCatalogue.dataset.formation);
    boutonCatalogue.setAttribute("aria-pressed", String(choisi));
    boutonCatalogue.textContent = choisi ? "Sélectionnée" : "Sélectionner";
  }
}

function modifierSelection(offre, variation) {
  const quantite = (selection.get(offre.id) ?? 0) + variation;
  if (!formation && !apercu && (quantite > 10000 || (variation > 0 && !selection.has(offre.id) && selection.size >= 50))) {
    annoncer("Ce panier peut contenir 50 articles différents, jusqu’à 10 000 unités par article.");
    return false;
  }
  if (quantite <= 0) selection.delete(offre.id);
  else selection.set(offre.id, formation ? 1 : quantite);
  enregistrerSelection();
  return true;
}

function choisir(offre) {
  const retire = formation && selection.has(offre.id);
  if (!modifierSelection(offre, retire ? -1 : 1)) return;
  annoncer(retire ? "Formation retirée de la sélection" : formation ? "Formation sélectionnée" : "Produit ajouté au panier");
}

function imageOffre(offre, classe, chargement) {
  const source = apercu ? `images/${offre.id}.jpg` : offre.photo;
  if (!source) return element("div", { class: `${classe} no-photo` }, "Photo à venir");
  const image = element("img", { src: source, alt: "", class: classe, width: 500, height: 320, loading: chargement });
  image.addEventListener("error", () => image.replaceWith(element("div", { class: `${classe} no-photo` }, "Photo à venir")), { once: true });
  return image;
}

function chargerZonesCommande() {
  zonesCommande ??= requetePublique(`/marketplace/${contexte.organisationId}/zones?branche=GLOMARI`).catch((erreur) => {
    zonesCommande = undefined;
    throw erreur;
  });
  return zonesCommande;
}

async function afficherDisponibilite(offre, statut, signal) {
  try {
    const base = `/marketplace/${contexte.organisationId}`;
    const [zones, lignes] = await Promise.all([chargerZonesCommande(), requetePublique(
      `${base}/disponibilite?branche=GLOMARI&produits=${offre.id}`, { signal },
    )]);
    if (signal?.aborted) return;
    const quantites = lignes.find((ligne) => ligne.produit_id === offre.id)?.lieux ?? {};
    const lieux = zones.lieux.filter(({ id }) => quantites[id] > 0).map(({ nom }) => nom);
    statut.textContent = lieux.length ? `En stock · ${lieux.join(" · ")}` : "Actuellement indisponible dans les points de vente en ligne.";
  } catch {
    if (!signal?.aborted) statut.textContent = "La disponibilité n’a pas pu être vérifiée.";
  }
}

function presenterProduit(offre, entete = offre.titre, description = offre.accroche) {
  const image = imageOffre(offre, "detail-image", "eager");
  if (image instanceof HTMLImageElement) image.alt = offre.titre || entete;
  const media = element("div", { class: "dispatch-showcase" },
    element("div", { class: "dispatch-product-stage" }, image));
  const statut = element("p", { class: "availability", role: "status" }, "Vérification de la disponibilité…");
  const texte = element("div", { class: "detail-copy" },
    element("p", { class: "category" }, offre.categorie), element("p", {}, description),
    element("p", { class: "price" }, prix(offre.prix, offre.devise)));
  if (offre.points.length) texte.append(element("ul", {}, ...offre.points.map((point) => element("li", {}, point))));
  if (offre.dimensions) {
    const { largeurMm, profondeurMm, hauteurMm } = offre.dimensions;
    texte.append(element("p", {}, `L × P × H · ${largeurMm} × ${profondeurMm} × ${hauteurMm} mm`));
  }
  if (offre.emballage) texte.append(element("p", {}, `Type de colis prévu · ${offre.emballage}`));
  texte.append(statut);
  const actions = element("div", { class: "actions" },
    bouton("Ajouter au panier", "button button-primary", () => { choisir(offre); fenetre.close(); }));
  return {
    media, texte, actions,
    activer: (transition = false, signal = sceneDialogue.signal) => {
      afficherDisponibilite(offre, statut, signal);
      chargerAnimations(media, (module) => module.ProductShowcase(media, offre, signal, transition), signal);
    },
  };
}

function ouvrirFichePubliee(offre) {
  if (!formation) {
    const fiche = presenterProduit(offre);
    afficher(offre.titre, fiche.media, fiche.texte, fiche.actions);
    fiche.activer();
    return;
  }
  const texte = element("div", { class: "detail-copy" },
    element("p", { class: "category" }, offre.categorie), element("p", {}, offre.accroche),
    element("p", { class: "price" }, prixOffre(offre)));
  const actions = element("div", { class: "actions" });
  texte.append(element("p", {}, offre.lecons === 1 ? "1 leçon" : `${offre.lecons} leçons`));
  actions.append(bouton("Demander une inscription", "button button-primary", () => demanderInscription(offre)));
  if (contexte.canalGlomari) actions.append(bouton("Voir les équipements associés", "button button-secondary", () => equipementsFormation(offre)));
  afficher(offre.titre, imageOffre(offre, "detail-image", "eager"), texte, actions);
}

function ouvrirFiche(offre) {
  if (!apercu) return !formation && offre.slug ? ouvrirFicheCatalogueV3(offre) : ouvrirFichePubliee(offre);
  const texte = element("div", { class: "detail-copy" },
    element("p", { class: "category" }, offre.categorie),
    element("p", {}, offre.accroche),
    element("p", { class: "price" }, prix(offre.prix)));
  if (formation) {
    texte.append(element("h3", {}, "À qui s’adresse ce parcours ?"), element("p", {}, offre.public));
  }
  texte.append(
    element("h3", {}, formation ? "Programme indicatif" : "Points à comparer"),
    element("ul", {}, ...offre.points.map((point) => element("li", {}, point))),
  );
  if (formation) {
    texte.append(element("h3", {}, "Mise en pratique"), element("p", {}, offre.pratique));
  }
  const ajouter = bouton(
    formation ? selection.has(offre.id) ? "Retirer de ma sélection" : "Sélectionner cette formation" : "Ajouter au panier",
    "button button-primary",
    () => { choisir(offre); fenetre.close(); },
  );
  afficher(offre.titre, imageOffre(offre, "detail-image", "eager"), texte, ajouter);
}

// Univers de la taxonomie GLOMARI qui ont leur couleur d'accent (specs/011, research.md R6) ; les autres prennent l'orange.
const UNIVERS_ACCENT = new Set(["ELM", "CUI", "TEL", "INF", "AMB", "DEC", "HAB", "ALI"]);

/** Note des avis publiés lue dans SMARTE ; les étoiles restent visuelles, la phrase est lue aux lecteurs d'écran. */
function noteOffre(avis) {
  const moyenne = avis.moyenne.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  const nombre = `${avis.nombre} avis`;
  return element("p", { class: "card-note" },
    element("span", { class: "lecteur" }, `Note des clients : ${moyenne} sur 5, ${nombre}`),
    element("span", { "aria-hidden": "true" }, `${moyenne} ★ (${nombre})`));
}

function carte(offre) {
  const details = bouton("Détails", "button button-secondary", () => ouvrirFiche(offre), `Détails · ${offre.titre}`);
  const actions = element("div", { class: "actions" }, details);
  if (!offre.multiple) actions.append(boutonSelectionOffre(offre));
  if (formation || apercu) {
    return element("article", { class: "card" }, imageOffre(offre, "card-image", "lazy"),
      element("div", { class: "card-content" },
        element("p", { class: "category" }, offre.categorie),
        element("h3", {}, offre.titre),
        element("p", { class: "description" }, offre.accroche),
        element("p", { class: "price" }, prixOffre(offre)),
        actions));
  }
  // Carte vivante de la vitrine GLOMARI (specs/011, contracts/carte.md) : le décor est muet pour les lecteurs d'écran.
  return element("article", {
    class: "card card-halo", tabindex: "0", "aria-label": offre.titre,
    "data-univers": UNIVERS_ACCENT.has(offre.univers) ? offre.univers : "AUT",
  },
    element("div", { class: "halo-lumiere", "aria-hidden": "true" }),
    element("div", { class: "halo-haut" },
      element("p", { class: "category" }, offre.categorie),
      element("span", { class: "halo-indicateur", "aria-hidden": "true" }, element("i"), element("i"), element("i"), element("i"))),
    element("div", { class: "halo-scene" },
      element("div", { class: "halo-cercle", "aria-hidden": "true" }),
      element("div", { class: "halo-ondes", "aria-hidden": "true" }, element("span"), element("span")),
      element("div", { class: "halo-objet" }, imageOffre(offre, "card-image", "lazy"))),
    element("div", { class: "card-content" },
      element("h3", {}, offre.titre),
      element("p", { class: "price" }, prixOffre(offre)),
      ...(offre.accroche ? [element("p", { class: "description" }, offre.accroche)] : []),
      element("div", { class: "card-bas" }, ...(offre.avis?.nombre ? [noteOffre(offre.avis)] : []), actions)));
}

function prixOffre(offre) {
  return formation && offre.prix === 0 ? "Gratuit" : prix(offre.prix);
}

function boutonSelectionOffre(offre) {
  const choisi = selection.has(offre.id);
  const ajouter = bouton(
    formation ? choisi ? "Sélectionnée" : "Sélectionner" : "Ajouter",
    "button button-primary",
    () => choisir(offre),
    `${formation ? "Sélectionner" : "Ajouter"} · ${offre.titre}`,
  );
  if (formation) {
    ajouter.dataset.formation = offre.id;
    ajouter.setAttribute("aria-pressed", String(choisi));
  }
  return ajouter;
}

function normaliser(texte) {
  return texte.toLocaleLowerCase("fr").normalize("NFD").replace(/\p{M}/gu, "").replace(/œ/g, "oe");
}

function renderCatalogue() {
  if (!formation && typeof catalogueV3 === "function" && catalogueV3()) return rendrePageCatalogueV3();
  const mots = normaliser(recherche.value).trim().split(/\s+/);
  const offres = catalogue.filter((offre) => {
    if (domaine && offre.categorie !== domaine) return false;
    const texte = normaliser(`${offre.titre} ${offre.categorie} ${offre.accroche}`);
    return mots.every((mot) => texte.includes(mot));
  });
  if (tri.value === "asc") offres.sort((a, b) => a.prix - b.prix);
  if (tri.value === "desc") offres.sort((a, b) => b.prix - a.prix);
  const compte = offres.length;
  const nom = formation ? "formation" : "produit";
  trouver("#resultats").textContent = `${compte} ${nom}${compte > 1 ? "s" : ""}`;
  grille.replaceChildren(...offres.map(carte));
  if (!compte) {
    if (!catalogue.length) {
      grille.append(element("p", { class: "empty" }, formation ? "GTA n’a pas encore publié de cours dans cette boutique." : "Aucun produit n’est publié dans cette boutique."));
      return;
    }
    const reinitialiser = bouton("Réinitialiser les filtres", "button button-secondary", () => {
      recherche.value = "";
      filtres.querySelector("button").click();
      recherche.focus({ preventScroll: true });
    });
    grille.append(element("div", { class: "empty" },
      element("p", {}, "Aucun résultat pour cette recherche."), reinitialiser));
  }
}

function rendreFiltres() {
  for (const categorie of ["", ...new Set(catalogue.map((offre) => offre.categorie))]) {
    const filtre = bouton(categorie || "Tout", "filter", () => {
      domaine = categorie;
      for (const autre of filtres.children) autre.setAttribute("aria-pressed", String(autre === filtre));
      renderCatalogue();
    });
    filtre.setAttribute("aria-pressed", String(!categorie));
    filtres.append(filtre);
  }
}

async function ouvrirSelection(garderFocus) {
  let lignes = catalogue.filter(({ id }) => selection.has(id));
  if (!formation && typeof catalogueV3 === "function" && catalogueV3()) {
    try { lignes = await chargerPanierCatalogue(); }
    catch { afficher("Mon panier", element("p", { role: "alert" }, "Le panier n’a pas pu être actualisé.")); return; }
    const manquantes = [...selection.keys()].filter((id) => !panierCatalogue.has(id));
    if (manquantes.length) {
      afficher("Mon panier", element("p", { role: "status" }, `${manquantes.length} référence(s) ne sont plus disponibles.`),
        bouton("Retirer les références indisponibles", "button button-primary", () => {
          manquantes.forEach((id) => selection.delete(id)); enregistrerSelection(); ouvrirSelection();
        }));
      return;
    }
    mesurerCatalogue("panier");
  }
  const focus = new Map();
  const contenu = lignes.map((offre) => {
    const quantite = selection.get(offre.id);
    const controles = element("div", { class: "quantities" });
    const retrait = `${offre.id}-retrait`;
    const ajout = `${offre.id}-ajout`;
    const moins = bouton(formation ? "Retirer" : "−", "icon", () => {
      modifierSelection(offre, -1);
      ouvrirSelection(retrait);
    }, `${formation || quantite === 1 ? "Retirer" : "Diminuer la quantité"} · ${offre.titre}`);
    focus.set(retrait, moins);
    controles.append(moins);
    if (!formation) {
      const plus = bouton("+", "icon", () => {
        modifierSelection(offre, 1);
        ouvrirSelection(ajout);
      }, `Augmenter la quantité · ${offre.titre}`);
      focus.set(ajout, plus);
      controles.append(element("span", { class: "quantity" }, String(quantite)), plus);
    }
    const description = element("div", {}, element("strong", {}, offre.titre), element("p", {}, prixOffre({ ...offre, prix: quantite * offre.prix })));
    if (!apercu && formation) {
      description.append(bouton("Demander une inscription", "button button-secondary course-request",
        () => demanderInscription(offre), `Demander une inscription · ${offre.titre}`));
    }
    return element("li", { class: "basket-row" }, description, controles);
  });
  const titre = formation ? "Mes formations" : "Mon panier";
  if (!lignes.length) {
    afficher(titre, element("p", {}, formation ? "Votre sélection est vide." : "Votre panier est vide."),
      bouton("Parcourir le catalogue", "button button-primary", () => {
        fenetre.close();
        location.hash = "catalogue";
        trouver("#titre-catalogue").focus({ preventScroll: true });
      }));
    return;
  }
  const total = lignes.reduce((somme, offre) => somme + offre.prix * selection.get(offre.id), 0);
  if (!apercu && formation) {
    afficher(titre, element("ul", { class: "basket-list" }, ...contenu));
    if (garderFocus) focus.get(garderFocus)?.focus({ preventScroll: true });
    return;
  }
  const continuer = bouton(formation ? "Simuler une préinscription" : apercu ? "Simuler une commande" : "Commander",
    "button button-primary", apercu ? simuler : () => ouvrirCommande());
  afficher(titre, element("ul", { class: "basket-list" }, ...contenu),
    element("p", { class: "basket-total" }, apercu ? "Total indicatif" : "Sous-total estimé", element("strong", {}, prix(total))),
    ...(!apercu ? [element("p", {}, "Le total définitif et les frais de remise sont calculés par SMARTE.")] : []), continuer);
  if (garderFocus) (focus.get(garderFocus) ?? continuer).focus({ preventScroll: true });
}

function demanderInscription(offre) {
  const erreur = element("p", { role: "alert" });
  const succes = () => afficher("Demande reçue par GTA",
    element("p", {}, `Votre demande pour « ${offre.titre} » est enregistrée. L’équipe GTA vous contactera pour les modalités d’inscription et d’accès.`));
  const champ = (texte, attributs) => element("label", {}, texte, element("input", attributs));
  const envoyer = element("button", { type: "submit", class: "button button-primary" }, "Envoyer ma demande");
  const formulaire = element("form", { class: "contact-form" },
    champ("Nom complet", { name: "nom", required: "", maxlength: 200, autocomplete: "name" }),
    champ("Téléphone", { name: "telephone", type: "tel", maxlength: 30, autocomplete: "tel" }),
    champ("Adresse e-mail", { name: "email", type: "email", maxlength: 320, autocomplete: "email" }),
    element("label", { class: "contact-trap", "aria-hidden": "true" }, "Site web", element("input", { name: "site", tabindex: -1, autocomplete: "off", maxlength: 200 })),
    element("label", { class: "checkbox" }, element("input", { type: "checkbox", name: "consentement", required: "" }),
      "J’accepte que GTA me contacte au sujet de ce cours."),
    erreur, element("div", { class: "actions" }, envoyer));
  formulaire.addEventListener("submit", async (evenement) => {
    evenement.preventDefault();
    if (envoyer.disabled) return;
    const valeurs = new FormData(formulaire);
    const nom = valeurs.get("nom").trim();
    const telephone = valeurs.get("telephone").trim();
    const email = valeurs.get("email").trim();
    if (!nom || (!telephone && !email)) {
      erreur.textContent = "Indiquez votre nom et au moins un téléphone ou une adresse e-mail.";
      return;
    }
    erreur.textContent = "";
    envoyer.disabled = true;
    try {
      const charge = { nom, telephone: telephone || undefined, email: email || undefined, site: valeurs.get("site") || undefined, consentement: true };
      const cle = JSON.stringify(charge);
      const precedente = demandes.get(offre.id);
      const reference = precedente?.cle === cle ? precedente.reference : crypto.randomUUID();
      demandes.set(offre.id, { cle, reference });
      await requetePublique(`/boutique/${contexte.organisationId}/cours/${offre.id}/demande?branche=GTA`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...charge, reference }),
      });
      demandes.delete(offre.id);
      if (fenetre.open && formulaire.isConnected) succes();
    } catch (e) {
      if (e.statut === 404) erreur.textContent = "Ce cours n’est plus ouvert aux demandes.";
      else if (e.statut === 429) erreur.textContent = "Patientez quelques instants avant de réessayer.";
      else if (e.statut === 400) erreur.textContent = "Vérifiez votre nom, votre numéro de téléphone ou votre adresse e-mail.";
      else if (e.statut === 409) erreur.textContent = "GTA ne peut pas recevoir cette demande pour le moment.";
      else erreur.textContent = "La réception n’a pas pu être confirmée. Vous pouvez réessayer avec les mêmes coordonnées.";
    } finally {
      envoyer.disabled = false;
    }
  });
  afficher("Demander une inscription", element("p", {}, offre.titre),
    element("p", {}, "Indiquez au moins un téléphone ou une adresse e-mail."), formulaire);
}

function simuler() {
  const options = formation ? ["En présentiel", "À distance", "À déterminer"] : ["Retrait au Mall", "Livraison à domicile", "Point relais", "Agence de voyage"];
  const champ = element("select", { id: "mode-demo" }, ...options.map((option) => element("option", {}, option)));
  const formulaire = element("form", { class: "demo-form" },
    element("label", { for: "mode-demo" }, formation ? "Format souhaité" : "Mode de remise souhaité"),
    champ,
    element("div", { class: "actions" },
      bouton("Revenir à la sélection", "button button-secondary", () => ouvrirSelection()),
      element("button", { type: "submit", class: "button button-primary" }, "Valider la simulation")));
  formulaire.addEventListener("submit", (evenement) => {
    evenement.preventDefault();
    afficher("Simulation terminée",
      element("p", {}, `${formation ? "Format" : "Mode de remise"} choisi · ${champ.value}`),
      element("p", {}, "Votre sélection reste disponible sur cet appareil."),
      bouton("Fermer", "button button-primary", () => fenetre.close()));
  });
  afficher(formation ? "Préinscription de démonstration" : "Commande de démonstration",
    element("p", {}, "Cette simulation se déroule sur cet appareil, sans envoi ni paiement."), formulaire);
}

const menu = trouver(".menu");
const navigation = trouver(".navigation");
function etatMenu(ouvert) {
  navigation.classList.toggle("open", ouvert);
  menu.setAttribute("aria-expanded", String(ouvert));
  menu.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
}
menu.addEventListener("click", () => etatMenu(menu.getAttribute("aria-expanded") === "false"));
navigation.addEventListener("click", (evenement) => {
  if (evenement.target.closest("a")) etatMenu(false);
});
trouver(".site-header").addEventListener("keydown", (evenement) => {
  if (evenement.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    etatMenu(false);
    menu.focus();
  }
});

function preference(selecteur, cle, classe, appliquer = () => {}) {
  const controle = trouver(selecteur);
  function afficherPreference(active) {
    document.documentElement.classList.toggle(classe, active);
    controle.setAttribute("aria-pressed", String(active));
    appliquer(controle, active);
  }
  afficherPreference(lire(cle, false) === true);
  controle.addEventListener("click", () => {
    const active = controle.getAttribute("aria-pressed") === "false";
    afficherPreference(active);
    ecrire(cle, active);
  });
}

preference(".theme", "sgc-marketplace-dark", "dark", (controle, active) => {
  document.documentElement.dataset.theme = active ? "dark" : "light";
  controle.firstElementChild.textContent = active ? "☀" : "☾";
});
preference(".motion", "sgc-marketplace-still", "still");
preference(".density", "sgc-marketplace-compact", "compact");

trouver(".search").addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  trouver("#catalogue").scrollIntoView();
  trouver("#titre-catalogue").focus({ preventScroll: true });
});
const changerRecherche = () => !formation && typeof relancerRechercheCatalogue === "function" ? relancerRechercheCatalogue() : renderCatalogue();
recherche.addEventListener("input", changerRecherche);
tri.addEventListener("change", changerRecherche);
boutonSelection.addEventListener("click", () => ouvrirSelection());
trouver(".account").addEventListener("click", () => !formation && !apercu ? ouvrirEspaceGlomari() : afficher("Mon espace",
  element("p", {}, formation
    ? "Retrouvez vos formations sélectionnées sur cet appareil. GTA vous remet un lien d’accès individuel lorsque votre inscription est confirmée."
    : "Retrouvez les articles ajoutés à votre panier de démonstration sur cet appareil."),
  bouton(formation ? "Voir mes formations" : "Voir mon panier", "button button-primary", () => ouvrirSelection())));

function configurerLiens() {
  const query = new URLSearchParams();
  if (apercu) query.set("apercu", "1");
  for (const cle of ["o", "organisation"]) if (params.has(cle)) query.set(cle, params.get(cle));
  if (!query.size) return;
  const autre = formation ? "glomari.html" : "gta.html";
  for (const ancre of document.querySelectorAll(`a[href="${autre}"]`)) ancre.href = `${autre}?${query}`;
}

async function chargerOffresPubliees() {
  const identite = new URLSearchParams();
  for (const cle of ["o", "organisation"]) if (params.has(cle)) identite.set(cle, params.get(cle));
  contexte = await requetePublique(`/marketplaces/contexte?${identite}`);
  const organisation = contexte.organisationId;
  stockage = `${stockage}-${organisation}`;
  if (formation) {
    const cours = await requetePublique(`/boutique/${organisation}?branche=GTA`);
    return cours.map((c) => ({
      id: c.id, titre: c.titre, categorie: "Cours en ligne", prix: Number(c.prix),
      accroche: c.description?.trim() || "", lecons: c.lecons,
      photo: "images/accueilgta.jpg",
    }));
  }
  if (!contexte.canalGlomari) throw Object.assign(new Error("boutique_fermee"), { statut: 404 });
  if (catalogueV3()) return [];
  const base = `/marketplace/${organisation}`;
  const reponse = await requetePublique(`${base}/catalogue?branche=GLOMARI`);
  const tableau = reponse.catalogue.map((article) => {
    const position = article.photos?.[0];
    const version = article.photos_versions?.find((photo) => photo.position === position)?.version;
    return {
      id: article.id, titre: article.vente?.titre?.trim() || article.nom, prix: article.prix_ttc,
      categorie: article.categorie?.nom || "Autres produits",
      accroche: article.vente?.description?.trim() || article.marque || "",
      avis: article.avis?.nombre ? article.avis : null,
      points: article.vente?.points_cles ?? [],
      emballage: article.type_colis,
      photos: (article.photos_versions ?? []).map(({ position, version }) =>
        `${base}/produits/${article.id}/photos/${position}?branche=GLOMARI&v=${encodeURIComponent(version)}`),
      photo: position && `${base}/produits/${article.id}/photos/${position}?branche=GLOMARI${version ? `&v=${encodeURIComponent(version)}` : ""}`,
    };
  });
  return tableau;
}

/** Sur le serveur d'essai, la vitrine rappelle que les offres et commandes sont fictives, comme l'ERP. */
function signalerEssai() {
  if (location.protocol === "file:") return;
  fetch("/environnement").then((r) => (r.ok ? r.json() : null)).then((e) => {
    if (e?.essai) trouver(".groupbar")?.before(element("div", { class: "bandeau-essai", role: "note" }, "Essai, données fictives"));
  }).catch(() => {});
}

async function demarrer() {
  signalerEssai();
  configurerLiens();
  if (apercu) {
    for (const texte of document.querySelectorAll("[data-mode-texte]")) texte.textContent = texte.dataset.apercu;
    catalogue = CATALOGUES[branche];
    if (!formation) trouver("#page-catalogue").append(bouton("Essayer le suivi d’une commande", "button button-secondary", demonstrateurJourney),
      bouton("Essayer le budget d’équipement", "button button-secondary", demonstrateurPack));
  } else {
    recherche.disabled = true;
    tri.disabled = true;
    trouver(".search-submit").disabled = true;
    trouver("#resultats").textContent = "Chargement du catalogue SMARTE…";
    try {
      catalogue = await chargerOffresPubliees();
      if (!formation && catalogueV3()) await demarrerRechercheCatalogue();
    } catch (e) {
      trouver("#resultats").textContent = "";
      const message = e.message === "boutique_fermee" ? "La boutique GLOMARI est fermée pour cette organisation."
        : e.statut === 404 && !contexte ? "Cette vitrine n’est pas encore configurée pour une organisation SMARTE."
        : "Le catalogue SMARTE est temporairement indisponible.";
      grille.replaceChildren(element("div", { class: "empty", role: "status" },
        element("p", {}, message),
        lien("Voir le catalogue de démonstration", `?apercu=1#catalogue`, "button button-secondary")));
      return;
    }
    recherche.disabled = false;
    tri.disabled = false;
    trouver(".search-submit").disabled = false;
  }
  chargerSelection();
  if (formation || !catalogueV3()) rendreFiltres();
  await renderCatalogue();
  enregistrerSelection();
  if (!formation) {
    boutonSelection.hidden = false;
    trouver(".account").hidden = false;
    if (!apercu) chargerCampagnes();
    if (!apercu && catalogueV3() && params.get("pack")) ouvrirPack(params.get("pack"));
    else if (!apercu && catalogueV3() && params.has("studio")) {
      ouvrirStudio(compositionPartageeStudio(params));
    }
    else if (!apercu) ouvrirLienGlomari();
  } else if (!apercu && params.get("produit")) {
    const cours = catalogue.find((x) => x.id === params.get("produit"));
    if (cours) ouvrirFichePubliee(cours);
  }
}

demarrer();
