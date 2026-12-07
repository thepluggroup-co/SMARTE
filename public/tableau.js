"use strict";
/* Tableau de bord de GLOMARI et de GTA, logo sur l'en-tête et les documents, photo de profil. */

const PERIODES_TDB = [["mois", "Ce mois"], ["semaine", "Cette semaine"], ["trimestre", "Ce trimestre"], ["jour", "Aujourd'hui"], ["annee", "Cette année"], ["perso", "Période personnalisée"]];
const MOYENS_TDB = { especes: "Espèces", orange_money: "Orange Money", mtn_momo: "MTN Mobile Money", banque: "Banque", autre: "Autre" };
const SOURCES_TDB = { facture: "Facture", avoir: "Avoir", caisse: "Caisse", retour: "Retour de caisse", formation: "Formation" };

/** Dates de début et de fin d'une période, au jour de Douala. */
function bornesPeriode(code) {
  const au = aujourdhui();
  const d = new Date(`${au}T00:00:00Z`);
  if (code === "semaine") d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  if (code === "mois") d.setUTCDate(1);
  if (code === "trimestre") d.setUTCMonth(Math.floor(d.getUTCMonth() / 3) * 3, 1);
  if (code === "annee") { d.setUTCMonth(0); d.setUTCDate(1); }
  return { du: d.toISOString().slice(0, 10), au };
}

/** Montant court pour les axes : 45 k, 1,2 M. */
const montantCourt = (n) => {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Md`;
  if (a >= 1e6) return `${(n / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} M`;
  if (a >= 1e3) return `${(n / 1e3).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} k`;
  return n.toLocaleString("fr-FR");
};
const dateCourte = (d, gran) => gran === "mois"
  ? new Date(`${d}T00:00:00Z`).toLocaleDateString("fr-FR", { month: "short", year: "2-digit", timeZone: "UTC" })
  : `${d.slice(8, 10)}/${d.slice(5, 7)}`;

function svg(tag, attrs = {}, ...enfants) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, v);
  for (const e of enfants.flat()) if (e != null) el.append(e);
  return el;
}

/** Variation par rapport à la période précédente, avec flèche et mot : jamais la couleur seule. */
function variationTdb(actuel, precedent) {
  if (!Number(precedent)) return h("small", {}, "Pas de comparaison possible");
  const pct = Math.round(((actuel - precedent) * 100) / Math.abs(precedent));
  const texte = pct ? `${pct > 0 ? "↗" : "↘"} ${Math.abs(pct)} %` : "= stable";
  return h("span", {}, h("span", { class: "v5-up" }, texte), h("small", {}, " / période précédente"));
}

/**
 * Courbe de plusieurs séries sur un même axe, en FCFA.
 * Survol ou flèches du clavier : une ligne verticale suit la date et l'info-bulle donne toutes les valeurs.
 */
function courbeTdb(points, series, gran) {
  if (!points.length) return h("p", {}, "Aucune donnée sur cette période.");
  const L = 600, H = 220, g = 46, d = 12, hh = 15, b = 30;
  const valeurs = points.flatMap((p) => series.map((s) => Number(p[s.cle])));
  const max = Math.max(1, ...valeurs), min = Math.min(0, ...valeurs);
  const pas = 10 ** Math.floor(Math.log10(max - min));
  const plafond = Math.ceil(max / pas) * pas, plancher = Math.floor(min / pas) * pas;
  const x = (i) => g + (points.length > 1 ? (i * (L - g - d)) / (points.length - 1) : (L - g - d) / 2);
  const y = (v) => hh + (H - hh - b) * (plafond - v) / (plafond - plancher);
  const grille = [0, 0.25, 0.5, 0.75, 1].map((f) => svg("g", {},
    svg("line", { x1: g, x2: L - d, y1: y(plancher + (plafond - plancher) * f), y2: y(plancher + (plafond - plancher) * f), stroke: "#9b8cb844" }),
    svg("text", { x: g - 6, y: y(plancher + (plafond - plancher) * f) + 4, "text-anchor": "end", class: "axe-tdb" }, montantCourt(plancher + (plafond - plancher) * f))));
  const pasEtiquette = Math.max(1, Math.ceil(points.length / 4));
  // Une date sur quelques-unes, et la dernière, sans chevauchement avec sa voisine.
  const montree = (i) => i === points.length - 1 || (i % pasEtiquette === 0 && points.length - 1 - i >= pasEtiquette / 2);
  const etiquettes = points.map((p, i) => (montree(i)
    ? svg("text", { x: x(i), y: H - 8, "text-anchor": "middle", class: "axe-tdb" }, dateCourte(p.date, gran)) : null));
  const chemins = series.map((s) => points.map((p, i) => {
    const hauteur = y(Number(p[s.cle]));
    if (!i) return `M${x(i)} ${hauteur}`;
    const milieu = (x(i - 1) + x(i)) / 2;
    return `C${milieu} ${y(Number(points[i - 1][s.cle]))} ${milieu} ${hauteur} ${x(i)} ${hauteur}`;
  }).join(" "));
  const degrade = svg("defs", {}, svg("linearGradient", { id: "v5-fondu-courbe", x2: "0", y2: "1" },
    svg("stop", { "stop-color": `var(${series[0].couleur})`, "stop-opacity": ".4" }),
    svg("stop", { offset: "1", "stop-color": `var(${series[0].couleur})`, "stop-opacity": "0" })));
  const aire = points.length > 1 ? svg("path", { d: `${chemins[0]} V${y(0)} H${x(0)}Z`, fill: "url(#v5-fondu-courbe)" }) : null;
  const traces = series.map((s, i) => points.length === 1
    ? svg("circle", { cx: x(0), cy: y(Number(points[0][s.cle])), r: 4, fill: `var(${s.couleur})` })
    : svg("path", { d: chemins[i], pathLength: 1, class: "v5-curve", fill: "none", stroke: `var(${s.couleur})`,
      "stroke-width": i ? 3 : 4, "stroke-linecap": "round" }));
  const repere = svg("line", { y1: hh, y2: H - b, class: "repere-tdb", visibility: "hidden" });
  const marques = series.map((s) => svg("circle", { r: 4, fill: `var(${s.couleur})`, stroke: "var(--surface-tdb)", "stroke-width": 2, visibility: "hidden" }));
  const bulle = h("div", { class: "bulle-tdb", hidden: true, role: "status" });
  const graphique = svg("svg", { viewBox: `0 0 ${L} ${H}`, class: "v5-chart", tabindex: 0, role: "img",
    "aria-label": `${series.map((s) => s.nom).join(" et ")}, ${points.length} points. Flèches gauche et droite pour parcourir.` },
  degrade, grille, etiquettes, aire, traces, repere, marques);
  let courant = -1;
  const montrer = (i) => {
    courant = Math.max(0, Math.min(points.length - 1, i));
    const p = points[courant];
    repere.setAttribute("x1", x(courant)); repere.setAttribute("x2", x(courant)); repere.setAttribute("visibility", "visible");
    series.forEach((s, k) => { marques[k].setAttribute("cx", x(courant)); marques[k].setAttribute("cy", y(Number(p[s.cle]))); marques[k].setAttribute("visibility", "visible"); });
    bulle.replaceChildren(h("div", { class: "discret-texte" }, gran === "mois" ? dateCourte(p.date, gran) : dateFr(p.date)),
      ...series.map((s) => h("div", { class: "ligne-bulle" }, h("span", { class: "trait", style: `background: var(${s.couleur})` }), h("b", {}, fcfa(Number(p[s.cle]))), ` ${s.nom}`)));
    bulle.hidden = false;
    const r = graphique.getBoundingClientRect();
    const gauche = new DOMPoint(x(courant), 0).matrixTransform(graphique.getScreenCTM()).x - r.left;
    bulle.style.left = `${Math.max(0, Math.min(gauche - 90, r.width - 180))}px`;
  };
  const cacher = () => { bulle.hidden = true; repere.setAttribute("visibility", "hidden"); marques.forEach((m) => m.setAttribute("visibility", "hidden")); };
  graphique.addEventListener("pointermove", (e) => {
    const px = new DOMPoint(e.clientX, e.clientY).matrixTransform(graphique.getScreenCTM().inverse()).x;
    montrer(Math.round(((px - g) / (L - g - d)) * (points.length - 1)));
  });
  graphique.addEventListener("pointerleave", cacher);
  graphique.addEventListener("blur", cacher);
  graphique.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); montrer(courant + (e.key === "ArrowRight" ? 1 : -1)); }
  });
  graphique.addEventListener("focus", () => montrer(points.length - 1));
  const table = h("details", { class: "pas-imprimer" }, h("summary", {}, "Voir les chiffres"), h("div", { class: "defilant" }, h("table", {},
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Date"), series.map((s) => h("th", { scope: "col" }, s.nom)))),
    h("tbody", {}, points.map((p) => h("tr", {}, h("td", {}, gran === "mois" ? dateCourte(p.date, gran) : dateFr(p.date)),
      series.map((s) => h("td", { class: "nombre" }, Number(p[s.cle]).toLocaleString("fr-FR")))))))));
  return h("div", {}, h("div", { class: "zone-courbe" }, graphique, bulle), table);
}

let minuterieTdb;
let requeteTdb = 0;

function tableauHeroV5(marque, logo, rapport) {
  return h("section", { class: "v5-hero v5-enter" },
    h("div", {}, h("h1", {}, rapport ? libelleModuleV5("Rapports") : ["Tableau de bord", ` ${marque.nom}`]), h("p", {}, marque.activite)),
    h("div", { class: "v5-orb" }, h("div", { class: "v5-logo-stage" }, h("img", { src: logo, alt: "Logo " + marque.nom }))));
}

function indicateursV5(t, formation) {
  const { ventes: v, achats: a, depenses: d, finances: f, resume: r } = t;
  return [
    v && ["Ventes", v.total, v.precedent.total, "Ventes et commandes", "Ventes nettes de la période."],
    formation && f && ["Entrées d’argent", f.entrees, f.precedent.entrees, "Finances et comptabilité", "Argent entré dans les portefeuilles."],
    !formation && a && ["Achats", a.total, a.precedent.total, "Stocks et livraisons", `${a.nombre} bon(s) de commande approuvé(s).`],
    formation && f && ["Sorties et charges", f.sorties, f.precedent.sorties, "Finances et comptabilité", "Argent sorti des portefeuilles."],
    !formation && d && ["Dépenses", d.total, d.precedent.total, "Finances et comptabilité", "Sorties des portefeuilles, hors paiements des achats déjà comptés et remboursements de retours."],
    formation && f && ["Bénéfice brut", f.benefice, f.precedent.benefice, "Suivi et rapports", "Entrées moins sorties. Le résultat comptable figure dans Comptabilité et doit être validé par un expert agréé."],
    !formation && r && ["Bénéfice", r.benefice, r.precedent.benefice, "Suivi et rapports", "Ventes moins achats moins dépenses. Le résultat comptable figure dans Comptabilité et doit être validé par un expert agréé."],
  ].filter(Boolean);
}

function tuilesV5(indicateurs, periode) {
  const montant = h("p", { class: "v5-detail-text" });
  const precision = h("small");
  const detail = dialogueV5("v5-indicateur", "Indicateur", montant, precision);
  const titre = detail.querySelector("h2");
  const tuiles = indicateurs.map(([nom, valeur, avant, icone, texte]) =>
    boutonV5(nom, () => {
      titre.textContent = traduire(nom);
      montant.textContent = `${fcfa(valeur)} · ${periode}`;
      precision.textContent = texte;
      detail.showModal();
    }, { class: "v5-button v5-card v5-kpi", "data-relief": "", "aria-haspopup": "dialog" },
    [h("span", { class: "v5-kicon" }, iconeV5(icone)), h("small", {}, nom), h("strong", {}, fcfa(valeur)), variationTdb(valeur, avant)]));
  return [h("div", { class: "v5-grid v5-enter" }, tuiles), detail];
}

function analyseV5(t, formation, appeler, secondaire) {
  const base = formation ? t.finances?.entrees : t.ventes?.total;
  const benefice = formation ? t.finances?.benefice : t.resume?.benefice;
  const marge = benefice !== undefined && Number(base) > 0
    ? `${(100 * benefice / Number(base)).toLocaleString("fr-FR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} %` : "—";
  return h("div", { class: "v5-insights" },
    h("section", { class: "v5-card" }, h("span", { class: "v5-eyebrow" }, "ANALYSE · RÈGLE LOCALE"), h("h3", {}, marge),
      h("p", {}, formation ? "Solde brut / entrées · indicateur de gestion." : "Bénéfice / ventes · indicateur de gestion.")),
    appeler ? h("section", { class: "v5-card" }, h("span", { class: "v5-eyebrow" }, "POINT DE VIGILANCE"),
      h("h3", {}, formation ? "Suivi des présences" : "Suivi des commandes"),
      h("p", {}, formation ? "Vérifier les présences des sessions du jour." : "Vérifier les opérations en attente.")) : null,
    secondaire ? h("section", { class: "v5-card" }, h("span", { class: "v5-eyebrow" }, "ACTION RAPIDE"), h("h3", {}, libelleModuleV5(secondaire)),
      boutonV5("Consulter →", () => ouvrirModuleV5(secondaire))) : null);
}

function periodeV5(reglage, bornes) {
  const periode = h("select", { class: "v5-select", "aria-label": "Période du tableau de bord", onchange: async () => {
    if (periode.value === "perso") {
      personnalisee.hidden = false;
      personnalisee.querySelector("input").focus();
      return;
    }
    try { await ecranTableauDeBord({ code: periode.value }); }
    catch (erreur) {
      periode.value = reglage.code;
      personnalisee.hidden = reglage.code !== "perso";
      throw erreur;
    }
  } }, PERIODES_TDB.map(([code, nom]) => h("option", { value: code, selected: code === reglage.code }, nom)));
  const personnalisee = h("div", { class: "v5-card v5-custom pas-imprimer", hidden: reglage.code !== "perso" },
    formulaire(async (x) => ecranTableauDeBord({ code: "perso", du: x.du, au: x.au }), [h("div", { class: "grille" },
      champ("Du", { name: "du", type: "date", value: bornes.du, required: true }),
      champ("Au", { name: "au", type: "date", value: bornes.au, max: aujourdhui(), required: true }))], "Afficher cette période"));
  return [h("div", { class: "v5-line v5-overview" }, h("h3", {}, "Vue d'ensemble"), periode), personnalisee];
}

function classementV5(lignes, valeur, titre, detail) {
  if (!lignes) return null;
  const poids = lignes.map((l) => Math.max(0, Number(valeur(l))));
  const total = poids.reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...poids);
  return h("section", { class: "v5-card" }, h("h3", {}, titre),
    h("div", { class: "v5-rank" }, lignes.length ? lignes.map((l, i) => h("details", {},
      h("summary", {},
        h("span", { class: "v5-line" }, h("span", {}, l.nom), h("small", {}, total > 0 ? `${Math.round(100 * poids[i] / total)} %` : "0 %")),
        h("span", { class: "v5-bar", "aria-hidden": "true" }, h("span", { style: `width: ${100 * poids[i] / max}%` }))),
      h("div", { class: "v5-rank-detail" }, h("small", {}, `${fcfa(valeur(l))} · ${detail(l)}`))))
      : h("p", {}, "Rien sur cette période.")));
}

function fluxV5(t) {
  const { finances: f, ventes: v, graphique: g, periode } = t;
  if (!f && !v) return null;
  const series = f
    ? [{ cle: "entrees", nom: "Entrées", couleur: "--v5-b" }, { cle: "sorties", nom: "Sorties", couleur: "--v5-a" }]
    : [{ cle: "montant", nom: "Ventes", couleur: "--v5-b" }];
  return h("section", { class: "v5-card" }, h("div", { class: "v5-line" },
    h("h3", {}, f ? "Évolution des flux" : "Évolution des ventes"),
    h("small", { class: "v5-legend" }, series.map((s, i) => h("span", {}, `${i ? "　◇" : "●"} ${s.nom}`)))),
    courbeTdb((f || v).serie, series, g.granularite),
    h("small", {}, g.du !== periode.du ? "Tendance sur les 30 derniers jours · FCFA" : "FCFA"));
}

function operationsV5(v, f) {
  if (!v && !f) return null;
  const operations = [
    ...(v?.dernieres || []).map((x) => ({ ref: x.ref, operation: SOURCES_TDB[x.source], montant: x.montant, date: x.quand,
      detail: [x.client, x.employe].filter(Boolean).join(" · ") })),
    ...(f?.operations || []).map((x) => ({ ref: x.portefeuille, operation: x.libelle, montant: x.montant, date: x.cree_le,
      detail: x.annulation ? "Annulation" : x.sens === "sortie" ? "Sortie" : "Entrée" })),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  return h("section", { class: "v5-card" }, h("h3", {}, "Dernières opérations"),
    operations.length ? h("div", { class: "defilant", tabindex: 0, "aria-label": "Tableau des dernières opérations" }, h("table", {},
      h("thead", {}, h("tr", {}, ["Référence", "Opération", "Montant"].map((n) => h("th", { scope: "col" }, n)))),
      h("tbody", {}, operations.map((x) => h("tr", {}, h("td", {}, x.ref || "—"),
        h("td", {}, x.operation, h("div", {}, h("small", {}, [heure(x.date), x.detail].filter(Boolean).join(" · ")))),
        h("td", {}, fcfa(x.montant))))))) : h("p", {}, "Aucune opération sur cette période."));
}

function activiteV5(t, formation, raccourcis) {
  const { ventes: v, formation: fo, stocks: s } = t;
  if (!raccourcis.length && !v && !fo && !s) return null;
  return h("section", { class: "v5-card" }, h("h3", {}, "Activité opérationnelle"),
    h("div", { class: "v5-activity" },
      formation && fo ? h("p", {}, `${fo.inscriptions} inscriptions`, variationTdb(fo.inscriptions, fo.inscriptions_prec)) : null,
      formation && fo?.remplissage != null ? h("p", {}, `${fo.remplissage} % · remplissage des sessions`) : null,
      formation && fo ? h("p", {}, `${fo.sessions_en_cours} sessions en cours aujourd’hui`) : null,
      !formation && v ? h("p", {}, `${v.nombre} ventes enregistrées`, variationTdb(v.nombre, v.precedent.nombre)) : null,
      !formation && v ? h("p", {}, `${fcfa(v.panier)} · panier moyen`) : null,
      !formation && s ? h("p", {}, `${s.alertes} alertes de stock`) : null),
    raccourcis.length ? h("div", { class: "v5-short pas-imprimer" }, raccourcis.map(([nom, ouvrir]) =>
      boutonV5(libelleModuleV5(nom), ouvrir ? () => ouvrirDestination(nom, ouvrir) : () => ouvrirModuleV5(nom)))) : null);
}

function detailsTableauV5(t, formation) {
  const { ventes: v, finances: f, formation: fo, creances, stocks } = t;
  if (!v && !f && !fo && !creances && !stocks) return null;
  return h("details", { class: "v5-card v5-more" }, h("summary", {}, "Indicateurs complémentaires"),
    h("div", { class: "v5-activity" },
      f ? h("p", {}, `Trésorerie disponible : ${fcfa(f.tresorerie)}`) : null,
      f && !formation ? h("p", {}, `Entrées dans les portefeuilles : ${fcfa(f.entrees)}`) : null,
      creances ? h("p", {}, `${fcfa(creances.montant)} à encaisser sur ${creances.factures} facture(s)`) : null,
      stocks ? h("p", {}, `Valeur du stock au coût : ${fcfa(stocks.valeur)}`) : null),
    h("div", { class: "grille-tdb" },
      v ? classementV5(v.meilleurs_clients, (c) => c.montant, "Meilleurs clients", (c) => `${c.achats} achat(s)`) : null,
      v ? classementV5(v.meilleurs_employes, (e) => e.montant, formation ? "Meilleurs collaborateurs (encaissements)" : "Meilleurs vendeurs", (e) => `${e.ventes} vente(s)`) : null,
      f ? classementV5(f.par_moyen.map((m) => ({ ...m, nom: MOYENS_TDB[m.moyen] || m.moyen })), (m) => m.montant, "Entrées par moyen de paiement", (m) => m.nom) : null,
      fo ? h("section", { class: "v5-card" }, h("h3", {}, "Meilleurs formateurs"), fo.formateurs.length
        ? h("ol", { class: "barres-tdb" }, fo.formateurs.map((x) => h("li", {},
          h("div", { class: "v5-line" }, h("span", {}, x.nom), h("b", {}, x.note === null ? "Pas encore d'avis" : `${String(x.note).replace(".", ",")} / 5`)),
          h("small", {}, `${x.sessions} session(s) · ${x.apprenants} apprenant(s) · ${x.avis} avis`))))
        : h("p", {}, "Aucune session avec formateur sur cette période.")) : null));
}

async function ecranTableauDeBord(choix) {
  const espace = espaceCourant();
  const formation = espace === "formation";
  const marque = MARQUES_V5[espace];
  const clePeriode = `smarte.tdb.${espace}`;
  const preference = lireLocal(localStorage, clePeriode, lireLocal(localStorage, "smarte.tdb", null));
  const memorisee = preference?.code !== "perso" && PERIODES_TDB.some(([code]) => code === preference?.code);
  const reglage = choix || (memorisee ? preference : { code: "mois" });
  const bornes = reglage.code === "perso" ? { du: reglage.du, au: reglage.au } : bornesPeriode(reglage.code);
  const depart = navigation;
  const requete = ++requeteTdb;
  const t = await api("GET", `/tableau-de-bord/branche?${new URLSearchParams({ espace, ...bornes })}`);
  if (requete !== requeteTdb) return;
  const logo = await logoEspace(true);
  if (depart !== navigation || espace !== espaceCourant() || requete !== requeteTdb) return;
  ecrireLocal(localStorage, clePeriode, reglage);
  const periode = reglage.code === "perso" ? `du ${dateFr(bornes.du)} au ${dateFr(bornes.au)}` : PERIODES_TDB.find(([code]) => code === reglage.code)[1].toLowerCase();
  const modules = new Set(groupesVisiblesV5().flatMap(([, entrees]) => entrees.map(([nom]) => nom)));
  const examiner = formation ? "Appel" : "Commandes en ligne";
  const secondaire = formation ? "Inscriptions" : "Stocks";
  const commandes = () => ecranCommandesEnLigne(null, "a_preparer", "");
  const action = formation ? () => ouvrirModuleV5(examiner) : () => ouvrirDestination(examiner, commandes);
  const raccourcis = (formation
    ? [["Sessions du jour"], ["Appel"], ["Inscriptions"], ["Cours en ligne"]]
    : [["Commandes en ligne", commandes], ["Stocks", () => ecranStocks(null, { etat: "alerte" })], ["Caisse"]])
    .filter(([nom]) => modules.has(nom));
  const indicateurs = indicateursV5(t, formation);
  const classement = formation
    ? classementV5(t.formation?.programmes, (p) => p.encaisse, "Programmes les plus performants", (p) => `${p.inscriptions} inscription(s)`)
    : classementV5(t.articles, (a) => a.montant, "Articles les plus performants", (a) => `${quantiteFr(a.quantite)} vendus`);
  const flux = fluxV5(t);
  const operations = operationsV5(t.ventes, t.finances);
  const activite = activiteV5(t, formation, raccourcis);
  const rapport = formation && destinationsParEspace.get(espace) === "Rapports";
  const complement = detailsTableauV5(t, formation);
  if (rapport && complement) complement.open = true;
  const logoAffiche = logosLocauxV5.get(espace) || logo;
  const contenu = h("div", { class: "v5-dashboard-contenu" },
    analyseV5(t, formation, modules.has(examiner), modules.has(secondaire) && secondaire),
    modules.has(examiner) ? h("div", { class: "v5-priority pas-imprimer" }, h("div", {}, h("small", {}, "À TRAITER"),
      h("p", {}, formation ? "Présences à saisir · sessions du jour" : "Commandes à préparer · contrôle du stock")),
    boutonV5("Examiner →", action)) : null,
    periodeV5(reglage, bornes),
    indicateurs.length ? tuilesV5(indicateurs, periode) : null,
    flux || classement ? h("div", { class: "v5-charts v5-enter" }, flux, classement) : null,
    operations || activite ? h("div", { class: "v5-charts v5-enter" }, operations, activite) : null,
    complement);
  const precedent = racine.querySelector(".v5-dashboard-contenu");
  if (precedent && !focusNavigation) {
    const actif = precedent.contains(document.activeElement);
    const image = racine.querySelector(".v5-logo-stage img");
    if (image && image.getAttribute("src") !== logoAffiche) image.src = logoAffiche;
    precedent.replaceWith(contenu);
    if (actif) contenu.querySelector(".v5-select").focus({ preventScroll: true });
  } else vue(h("div", { class: "v5-dashboard" }, tableauHeroV5(marque, logoAffiche, rapport), contenu));

  clearTimeout(minuterieTdb);
  const actualiser = () => {
    if (depart !== navigation || !racine.querySelector(".v5-dashboard")) return;
    minuterieTdb = setTimeout(actualiser, 60000);
    if (document.visibilityState === "visible" && !document.querySelector("dialog[open], .v5-custom form[data-saisie-modifiee]")
      && !document.body.classList.contains("v5-mobile-open") && !racine.querySelector(".v5-dashboard:focus-within")) {
      ecranTableauDeBord(reglage).catch(() => {});
    }
  };
  minuterieTdb = setTimeout(actualiser, 60000);
}

async function ecranRapportsGta() {
  await ecranTableauDeBord();
  const titre = racine.querySelector(".v5-more > summary");
  if (titre) titre.focus();
}


/* Logo : celui de la branche de l'espace, sinon celui du groupe. */
let logosConnus = null;
const imagesLogos = new Map();
async function logoEspace(pourInterface = false) {
  const { nom: code, logo } = MARQUES_V5[espaceCourant()];
  const secours = pourInterface ? logo : null;
  try {
    if (!logosConnus) logosConnus = await api("GET", "/logos");
    const l = logosConnus.find((x) => x.code === code) || (!secours && logosConnus.find((x) => x.type === "groupe"));
    if (!l) return secours;
    if (!imagesLogos.has(l.entite_id)) imagesLogos.set(l.entite_id, (await api("GET", `/logos/${l.entite_id}`)).image);
    return imagesLogos.get(l.entite_id) || secours;
  } catch { return secours; }
}
function oublierLogos() { logosConnus = null; imagesLogos.clear(); }
function oublierSession() { oublierLogos(); photoProfil = undefined; clearTimeout(minuterieTdb); }

let photoProfil;
async function maPhoto() {
  if (photoProfil === undefined) { try { photoProfil = (await api("GET", "/moi/photo")).image; } catch { photoProfil = null; } }
  return photoProfil;
}

/** Logo des documents imprimables et photo du compte dans le cockpit. */
async function poserEntete() {
  const barre = document.querySelector("header.v5-header");
  const documents = document.querySelectorAll(".document");
  const [logoDocument, photo] = await Promise.all([documents.length ? logoEspace() : null, maPhoto()]);
  if (!barre?.isConnected) return;
  if (photo) for (const cible of racine.querySelectorAll(".v5-account-photo")) {
    cible.replaceChildren(h("img", { src: photo, alt: "" }));
  }
  if (logoDocument) for (const d of documents) {
    if (!d.querySelector(":scope > .logo-document")) d.prepend(h("img", { src: logoDocument, alt: "Logo", class: "logo-document" }));
  }
}

/** Réduit une image dans le navigateur avant l'envoi : carrée pour une photo, dans un cadre pour un logo. */
async function imageReduite(fichier, { cote, carre, type }) {
  // Lecture en data: : la politique de sécurité du site refuse les adresses blob: pour les images.
  const url = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(Object.assign(new Error(), { code: "format_image" })); r.readAsDataURL(fichier); });
  {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(Object.assign(new Error(), { code: "format_image" })); i.src = url; });
    const c = document.createElement("canvas");
    if (carre) {
      const s = Math.min(img.width, img.height);
      c.width = c.height = Math.min(cote, s);
      c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, c.width, c.height);
    } else {
      const r = Math.min(1, cote / Math.max(img.width, img.height));
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    }
    return c.toDataURL(type, 0.88);
  }
}

function cartePhotoProfil(relire) {
  const apercu = h("div", { class: "photo-profil" });
  maPhoto().then((p) => apercu.replaceChildren(p ? h("img", { src: p, alt: "Votre photo de profil" }) : h("span", { class: "discret-texte" }, "Pas encore de photo")));
  return h("div", { class: "carte" }, h("h2", {}, "Photo de profil"), apercu,
    formulaire(async (v, f) => {
      const fichier = f.querySelector("input[type=file]").files[0];
      if (!fichier) throw Object.assign(new Error(), { code: "donnees_invalides" });
      await api("PUT", "/moi/photo", { image: await imageReduite(fichier, { cote: 256, carre: true, type: "image/jpeg" }) });
      photoProfil = undefined;
      relire("Photo de profil enregistrée.");
    }, [h("label", {}, "Choisir une photo (JPEG, PNG ou WebP)", h("input", { type: "file", accept: "image/png,image/jpeg,image/webp", required: true }))], "Enregistrer la photo"),
    h("button", { class: "discret", onclick: async () => { await api("DELETE", "/moi/photo"); photoProfil = undefined; relire("Photo retirée."); } }, "Retirer la photo"));
}
