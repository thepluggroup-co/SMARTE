"use strict";

const MARQUES_V5 = {
  commerce: { nom: "GLOMARI", activite: "Commerce • Stocks • Finance", logo: "/glomariv5.jpg" },
  formation: { nom: "GTA", activite: "Formation • Scolarité • Finance", logo: "/gtav5.png" },
};
const ICONES_V5 = {
  Accueil: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "Ventes et commandes": "M3 4h2l3 12h11l2-9H6 M9 21h.01 M18 21h.01",
  "Stocks et livraisons": "M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 5 9-5 M12 12v9",
  "Clients et assistance": "M20 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 14-4z",
  "Marketing et prospection": "M3 9v6h4l9 4V5L7 9H3z M7 15l2 5 M20 9a4 4 0 0 1 0 6",
  "Finances et comptabilité": "M3 6h18v14H3z M3 10h18 M15 15h3",
  "Équipe et administration": "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-4",
  "Suivi et rapports": "M3 19h18 M5 15l5-5 4 3 6-8 M15 5h5v5",
  "Formations et inscriptions": "M2 9l10-5 10 5-10 5z M6 11v6l6 3 6-3v-6",
  "Cours et accompagnement": "M12 6a7 7 0 0 0-9-1v13a8 8 0 0 1 9 1 8 8 0 0 1 9-1V5a7 7 0 0 0-9 1v13",
  recherche: "M16 10a6 6 0 1 0-12 0 6 6 0 0 0 12 0Zm-1 5 6 6",
  compte: "M15.5 8a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0ZM4 21v-2a8 8 0 0 1 16 0v2",
  soleil: "M16 12a4 4 0 1 0-8 0 4 4 0 0 0 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
  lune: "M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z",
};
const LIBELLES_V5 = {
  Formations: "Sessions de formation",
  Appel: "Présences à saisir",
  Inscriptions: "Sessions avec inscrits",
  Messages: "Mes messages",
  "Tour de contrôle": TITRE_SUIVI_V5,
  Pilotage: TITRE_PROJETS_V5,
  Rapports: "Rapports de formation",
};
const ALIAS_V5 = {
  "Tableau de bord": "accueil cockpit",
  "Entrepôt et importation": "entrepôts import",
  "Service client": "SAV service après-vente tickets",
  "Commandes en ligne": "boutique web marketplace",
  "Tour de contrôle": "anomalies annonces contrôle",
  Appel: "feuille de présence faire l’appel",
};
const mediaMenuV5 = matchMedia("(max-width: 900px)");
const groupesOuvertsV5 = new Map();
const logosLocauxV5 = new Map();
let nomCompteV5;
let menuReduitV5;

function iconeV5(nom) {
  return svg("svg", { viewBox: "0 0 24 24", class: "v5-icon", "aria-hidden": "true" },
    svg("path", { d: ICONES_V5[nom === "Clients et marketing" ? "Clients et assistance" : nom] }));
}

const libelleModuleV5 = (nom) => LIBELLES_V5[nom] || nom;

function boutonV5(libelle, action, props = {}, contenu = libelle) {
  return h("button", { type: "button", class: "v5-button", onclick: action, ...props }, contenu);
}

function groupesVisiblesV5() {
  return groupesNavigation().map(([nom, entrees]) => [nom, entrees.filter(([, , permis = true]) => permis)])
    .filter(([, entrees]) => entrees.length);
}

function ouvrirModuleV5(nom) {
  const entree = groupesVisiblesV5().flatMap(([, visibles]) => visibles).find(([libelle]) => libelle === nom);
  if (entree) return ouvrirDestination(...entree.slice(0, 2));
}

function afficherRailV5(reduit) {
  menuReduitV5 = reduit;
  document.body.classList.toggle("v5-rail", reduit);
  ecrireLocal(localStorage, "smarte.rail", reduit);
  const bouton = racine.querySelector(".v5-rail-toggle");
  bouton?.setAttribute("aria-expanded", String(!reduit));
  bouton?.setAttribute("aria-label", reduit ? "Déployer le menu" : "Rétracter le menu");
}

function afficherMenuMobileV5(ouvert, rendreFocus = true) {
  const bouton = racine.querySelector(".v5-mobile-menu");
  const panneau = racine.querySelector(".v5-sidebar");
  if (!bouton || !panneau) return;
  const etaitOuvert = document.body.classList.contains("v5-mobile-open");
  document.body.classList.toggle("v5-mobile-open", ouvert);
  bouton.setAttribute("aria-expanded", String(ouvert));
  bouton.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
  panneau.inert = mediaMenuV5.matches && !ouvert;
  racine.querySelector(".v5-workspace").inert = ouvert;
  if (ouvert) (panneau.querySelector('[aria-current="page"]:not(.v5-subnav[hidden] *)') || panneau.querySelector(".v5-rail-toggle"))?.focus();
  if (!ouvert && etaitOuvert && rendreFocus && mediaMenuV5.matches) bouton.focus();
}

function menuV5(espace, groupes) {
  const actif = destinationsParEspace.get(espace) ?? "Tableau de bord";
  const groupeActif = groupes.find(([, entrees]) => entrees.some(([nom]) => nom === actif));
  const parent = groupeActif?.[1].find(([nom]) => nom === actif)?.[3] ?? actif;
  if (focusNavigation || !groupesOuvertsV5.has(espace)) groupesOuvertsV5.set(espace, groupeActif?.[0]);
  const entreeMenu = ([nom, ouvrir], icone) => {
    const libelle = libelleModuleV5(nom);
    return boutonV5(libelle, () => {
      if (!confirmerNavigation()) return;
      afficherMenuMobileV5(false);
      return ouvrirDestination(nom, ouvrir, true);
    }, { "aria-current": nom === parent ? "page" : null, "aria-label": libelle, title: traduire(libelle) },
    icone ? [iconeV5(icone), h("span", { class: "v5-navlabel" }, libelle)] : libelle);
  };
  const nav = h("nav", { id: "menu-modules", class: "v5-nav", "aria-label": "Modules" },
    h("div", { class: "v5-navcaption" }, "ESPACE MÉTIER"));
  nav.append(...groupes.flatMap(([groupe, entrees], i) => {
    const rubriques = entrees.filter(([, , , filtre]) => !filtre);
    if (rubriques.length === 1) return [entreeMenu(rubriques[0], groupe)];
    const id = `v5-groupe-${i}`;
    const sousMenu = h("div", { id, class: "v5-subnav", hidden: groupesOuvertsV5.get(espace) !== groupe }, rubriques.map((entree) => entreeMenu(entree)));
    const bouton = boutonV5(groupe, () => {
      const deplier = menuReduitV5 && !mediaMenuV5.matches;
      if (deplier) afficherRailV5(false);
      const ouvrir = deplier || sousMenu.hidden;
      for (const autre of nav.querySelectorAll("button[aria-controls]")) {
        const ouvert = autre === bouton && ouvrir;
        autre.setAttribute("aria-expanded", String(ouvert));
        nav.querySelector(`#${autre.getAttribute("aria-controls")}`).hidden = !ouvert;
      }
      groupesOuvertsV5.set(espace, ouvrir ? groupe : null);
    }, { "aria-controls": id, "aria-expanded": String(!sousMenu.hidden), "aria-label": groupe, title: traduire(groupe),
      "data-actif": groupe === groupeActif?.[0] ? "" : null },
    [iconeV5(groupe), h("span", { class: "v5-navlabel" }, groupe), h("span", { class: "v5-chevron", "aria-hidden": "true" }, "⌄")]);
    return [bouton, sousMenu];
  }));
  return nav;
}

function synchroniserThemeV5() {
  const clair = document.documentElement.dataset.theme === "light";
  const bouton = racine.querySelector(".v5-theme");
  const libelle = clair ? "Activer le mode sombre" : "Activer le mode clair";
  bouton?.replaceChildren(iconeV5(clair ? "lune" : "soleil"));
  bouton?.setAttribute("aria-label", libelle);
  bouton?.setAttribute("title", libelle);
  bouton?.setAttribute("aria-pressed", String(clair));
}

function changerThemeV5() {
  basculerThemeInterfaceV5();
  synchroniserThemeV5();
}

function dialogueV5(id, titre, ...contenu) {
  const titreDialogue = h("h2", { id: `${id}-titre` }, titre);
  const fermer = boutonV5("Fermer", () => dialogue.close(), { "aria-label": "Fermer" }, id === "v5-recherche" ? "Fermer" : "✕");
  const dialogue = h("dialog", { id, class: "v5-dialog pas-imprimer", "aria-labelledby": titreDialogue.id },
    h("div", { class: "v5-line" }, titreDialogue, fermer), contenu);
  return dialogue;
}

function chargerLogoV5(fichier, espace, statut) {
  if (!fichier) return;
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(fichier.type)) {
    statut.textContent = "Choisissez une image PNG, JPEG, WebP ou SVG.";
    return;
  }
  const lecteur = new FileReader();
  const echec = () => { statut.textContent = "Impossible de lire cette image."; };
  lecteur.onerror = echec;
  lecteur.onload = () => {
    const apercu = new Image();
    apercu.onerror = echec;
    apercu.onload = () => {
      if (!statut.isConnected || espaceCourant() !== espace) return;
      logosLocauxV5.set(espace, lecteur.result);
      const image = racine.querySelector(".v5-logo-stage img");
      if (image) image.src = lecteur.result;
      statut.textContent = `Logo ${MARQUES_V5[espace].nom} chargé pour cette session.`;
    };
    apercu.src = lecteur.result;
  };
  lecteur.readAsDataURL(fichier);
}

function dialogueRechercheV5(espace, groupes) {
  const normaliser = (texte) => texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const favoris = new Set(espace === "formation"
    ? ["Tableau de bord", "Formations", "Appel", "Cours en ligne", "Mon espace"]
    : ["Tableau de bord", "Commandes en ligne", "Caisse", "Stocks", "Clients", "Mon espace"]);
  const modules = groupes.flatMap(([groupe, entrees]) => entrees.map(([nom, ouvrir]) => {
    const libelle = libelleModuleV5(nom);
    const noms = normaliser(`${nom} ${libelle} ${traduire(libelle)} ${ALIAS_V5[nom] || ""}`);
    return { nom, ouvrir, libelle, groupe, noms, categorie: normaliser(`${groupe} ${traduire(groupe)}`) };
  }));
  const resultats = h("div", { class: "v5-results" });
  const champModule = h("input", { class: "v5-quicksearch", type: "search", maxlength: 100, autofocus: true,
    placeholder: "Rechercher un module…", "aria-label": "Rechercher un module", oninput: filtrer });
  const formulaireRecherche = h("form", { onsubmit: (e) => {
    e.preventDefault();
    const premier = resultats.querySelector("button");
    if (premier) premier.click();
  } }, champModule, resultats);
  const dialogue = dialogueV5("v5-recherche", "Accès rapide", formulaireRecherche);

  function filtrer() {
    const terme = champModule.value.trim();
    const recherche = normaliser(terme);
    const mots = recherche.split(/\s+/);
    const correspond = (texte) => mots.every((mot) => texte.includes(mot));
    const priorite = ({ nom, libelle, noms }) => {
      if ([nom, libelle, traduire(libelle)].some((nom) => normaliser(nom) === recherche)) return 0;
      return correspond(noms) ? 1 : 2;
    };
    const matches = terme ? modules.filter(({ noms, categorie }) => correspond(`${noms} ${categorie}`))
      .sort((a, b) => priorite(a) - priorite(b)) : modules.filter(({ nom }) => favoris.has(nom));
    resultats.replaceChildren(...matches.map(({ nom, ouvrir, libelle, groupe }) =>
      boutonV5(libelle, () => { dialogue.close(); return ouvrirDestination(nom, ouvrir); }, {},
        [h("span", {}, libelle), h("small", {}, groupe)])));
    if (!matches.length) resultats.append(h("p", { role: "status" }, "Aucun module trouvé."));
    if (terme.length >= 2) resultats.append(boutonV5(`Rechercher « ${terme} » dans ${MARQUES_V5[espace].nom}`, () => {
      dialogue.close();
      return ecranRecherche(terme);
    }));
  }
  dialogue.addEventListener("close", () => { champModule.value = ""; filtrer(); });
  filtrer();
  return dialogue;
}

function ouvrirRechercheV5() {
  const dialogue = racine.querySelector("#v5-recherche");
  if (!dialogue || dialogue.open || document.body.classList.contains("v5-mobile-open") || document.querySelector("dialog[open]")) return;
  dialogue.showModal();
}

function dialogueCompteV5(espace) {
  const naviguer = (nom, ouvrir) => { dialogue.close(); return ouvrirDestination(nom, ouvrir); };
  const statutLogo = h("small", { role: "status" });
  const dialogue = dialogueV5("v5-compte", "Mon compte",
    h("div", { class: "v5-account-identity" }, h("span", { class: "v5-top-icon v5-avatar v5-account-photo" }, iconeV5("compte")),
      h("div", {}, h("strong", {}, nomCompteV5 || "Mon compte"), h("p", {}, `Espace ${MARQUES_V5[espace].nom}`))),
    h("div", { class: "v5-account-actions" },
      boutonV5("Mon espace personnel →", () => naviguer("Mon espace", ecranMonEspace)),
      boutonV5("Profil et préférences →", () => naviguer("Mon compte", ecranCompte)),
      boutonV5("Basculer le thème", changerThemeV5),
      boutonV5("Notifications", () => naviguer("Notifications", ecranNotifications)),
      boutonV5("Se déconnecter", () => { if (confirmerNavigation()) sortir(); })),
    h("details", { class: "v5-account-logo" }, h("summary", {}, "Logo de cet espace"),
      h("label", {}, "Importer une image pour cette session", h("input", { type: "file",
        accept: "image/png,image/jpeg,image/webp,image/svg+xml", "aria-label": "Importer le logo officiel",
        onchange: (e) => chargerLogoV5(e.target.files[0], espace, statutLogo) })), statutLogo));
  return dialogue;
}

/**
 * Lecture en Z : le titre de l'écran à gauche et ses boutons d'accès (écrans voisins, réglages) à droite, sur une seule ligne.
 * Seuls les boutons simples montent ; les filtres et les onglets restent à leur place.
 */
function enteteEcranV5(main) {
  const titre = main.querySelector(":scope > h1");
  if (!titre) return;
  let suivant = titre.nextElementSibling;
  for (let i = 0; suivant && i < 3 && !suivant.matches(".actions"); i += 1) {
    if (!suivant.matches(".succes, .erreur, p.discret-texte")) return;
    suivant = suivant.nextElementSibling;
  }
  if (!suivant?.matches(".actions") || suivant.querySelector("[aria-current], [aria-pressed], [role='tab']")) return;
  const boutons = [...suivant.children].filter((x) => x.matches("button, a.lien-bouton, a.bouton-lien"));
  if (!boutons.length) return;
  const ligne = h("div", { class: "v5-entete-ecran" });
  titre.before(ligne);
  ligne.append(titre, h("div", { class: "actions v5-actions-ecran" }, boutons));
  if (!suivant.children.length) suivant.remove();
}

function cadreV5(espace, contenu, defilement) {
  menuReduitV5 ??= lireLocal(localStorage, "smarte.rail", false);
  document.body.classList.toggle("v5-rail", menuReduitV5);
  document.body.classList.remove("v5-mobile-open");

  const groupes = groupesVisiblesV5();
  const nav = menuV5(espace, groupes);
  const panneau = h("aside", { class: "v5-sidebar pas-imprimer", id: "v5-sidebar", inert: mediaMenuV5.matches },
    h("div", { class: "v5-brandline" }, marqueSmart(),
      boutonV5("☰", () => mediaMenuV5.matches ? afficherMenuMobileV5(false) : afficherRailV5(!menuReduitV5), {
        class: "v5-button v5-rail-toggle", "aria-controls": "menu-modules", "aria-expanded": String(!menuReduitV5),
        "aria-label": mediaMenuV5.matches ? "Fermer le menu" : menuReduitV5 ? "Déployer le menu" : "Rétracter le menu",
      })), h("small", {}, "SMART GLOBAL CONCEPTS"), nav);

  const compte = dialogueCompteV5(espace);
  const main = h("main", { id: "contenu-smarte", tabindex: "-1",
    oninput: signalerSaisie, onchange: signalerSaisie }, contenu);
  const tableau = main.querySelector(".v5-dashboard");
  const page = destinationsParEspace.get(espace);
  const titre = tableau ? libelleModuleV5(page === "Rapports" ? page : "Tableau de bord")
    : main.querySelector("h1")?.textContent || libelleModuleV5(page) || MARQUES_V5[espace].nom;
  const groupe = groupes.find(([, entrees]) => entrees.some(([nom]) => nom === page))?.[0];
  const contexte = groupe ? `${MARQUES_V5[espace].nom} / ${traduire(groupe)}` : MARQUES_V5[espace].nom;
  if (!tableau) {
    main.classList.add("v5-module");
    main.querySelector(":scope > h1, :scope > .ligne > h1")?.classList.add("v5-module-titre");
    enteteEcranV5(main);
    if (focusNavigation || racine.querySelector(".v5-top-title h3")?.textContent !== titre) main.classList.add("v5-screen-enter");
  }
  const entete = h("header", { class: "v5-header pas-imprimer" },
    h("div", { class: "v5-top-title" }, boutonV5("☰", () => afficherMenuMobileV5(true), {
      class: "v5-button v5-top-icon v5-mobile-menu", "aria-label": "Ouvrir le menu", "aria-expanded": "false", "aria-controls": "v5-sidebar",
    }), h("div", {}, h("small", {}, contexte.toLocaleUpperCase("fr")), h("h3", {}, titre))),
    h("div", { class: "v5-top-tools" }, boutonV5("Rechercher un module", ouvrirRechercheV5, {
      class: "v5-button v5-search-button", "aria-label": "Rechercher un module", "aria-haspopup": "dialog", "aria-keyshortcuts": "Control+k Meta+k",
    }, [iconeV5("recherche"), h("span", {}, "Rechercher…"), h("kbd", {}, "Ctrl K")]),
    boutonV5("Changer le thème", changerThemeV5, { class: "v5-button v5-top-icon v5-theme" }),
    boutonV5("Mon compte", () => compte.showModal(), { class: "v5-button v5-top-icon v5-avatar v5-account-photo",
      "aria-label": "Mon compte", title: "Mon compte", "aria-haspopup": "dialog" }, iconeV5("compte"))),
    h("div", { class: "v5-workspace-tools", "aria-label": "Espace de travail" },
      [...espacesDisponibles()].reverse().map(([code, nom]) => boutonV5(nom, () => choisirEspace(code), {
        class: "v5-button v5-space", "aria-pressed": String(code === espace),
      })),
      boutonConfortV5("smarte.3d", "3D"), boutonConfortV5("smarte.densite", "Densité")));
  racine.replaceChildren(
    h("a", { class: "lien-evitement pas-imprimer", href: "#contenu-smarte" }, "Aller au contenu"),
    h("p", { class: "statut-navigation pas-imprimer", role: "status" }),
    boutonV5("Fermer le menu", () => afficherMenuMobileV5(false), { class: "v5-mobile-shade pas-imprimer", "aria-label": "Fermer le menu", tabindex: "-1" }, ""),
    h("div", { class: "cadre v5-shell" }, panneau, h("div", { class: "v5-workspace" }, entete, main)),
    dialogueRechercheV5(espace, groupes), compte);
  panneau.scrollTop = defilement;
  synchroniserThemeV5();
}

mediaMenuV5.addEventListener("change", () => {
  afficherMenuMobileV5(false);
  const bouton = racine.querySelector(".v5-rail-toggle");
  bouton?.setAttribute("aria-label", mediaMenuV5.matches ? "Fermer le menu" : menuReduitV5 ? "Déployer le menu" : "Rétracter le menu");
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.body.classList.contains("v5-mobile-open")) afficherMenuMobileV5(false);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && racine.querySelector("#v5-recherche")) {
    e.preventDefault();
    ouvrirRechercheV5();
  }
});
