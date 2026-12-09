"use strict";
/* Commandes en ligne de la Marketplace GLOMARI. Le serveur calcule et contrôle tout : l'écran affiche et transmet. */

const STATUTS_WEB = { reservee: "Réservée", payee: "Payée, vente à terminer", facturee: "Facturée", expediee: "Expédiée", livree: "Livrée", annulee: "Annulée", expiree: "Expirée", a_rembourser: "À rembourser" };
const PAIEMENTS_WEB = { lance: "Lancé", reussi: "Réussi", echoue: "Échoué", a_rembourser: "À rembourser", rembourse: "Remboursé" };
const MOYENS_WEB = { orange_money: "Orange Money", mtn_momo: "MTN MoMo", a_la_livraison: "À la livraison" };
const MODES_WEB = { domicile: "Domicile", agence_voyage: "Agence de voyage", point_relais: "Point relais", retrait_magasin: "Retrait au magasin" };
const dateHeureFr = (d) => new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

let filtresCommandesWeb = { etape: "", lieu: "" };

/** Ce qui distingue la commande dans son étape, en deux ou trois mots. */
function precisionCommandeWeb(c) {
  if (c.statut === "payee") return "Vente à terminer";
  if (c.statut === "a_rembourser") return "À rembourser";
  if (c.etape === "a_traiter" && !c.colis_id) return c.mode_livraison === "retrait_magasin" ? "À remettre au magasin" : "À confirmer";
  if (c.etape === "a_traiter") return c.colis_statut === "retour" ? "Colis revenu" : "Livrée, à facturer";
  if (c.etape === "attente_client") return `Paiement attendu jusqu'au ${dateHeureFr(c.expire_le)}`;
  if (c.etape === "close") return STATUTS_WEB[c.statut];
  return LIBELLES_ETAPE_WEB[c.etape];
}

/**
 * Commandes en ligne, lues de gauche à droite : le titre et les écrans voisins en haut, les étapes du circuit
 * (cliquables, avec leur nombre) au milieu, la liste en dessous. Chaque commande s'ouvre sur son suivi.
 */
async function ecranCommandesEnLigne(message, filtre = filtresCommandesWeb.etape, lieu = filtresCommandesWeb.lieu, retour) {
  if (filtre === "a_preparer") filtre = "a_traiter";
  // Un filtre gardé d'une ancienne version (par statut) ne correspond plus à une étape : toutes les commandes.
  if (!ETAPES_WEB.some(([code]) => code === filtre)) filtre = "";
  const q = new URLSearchParams();
  if (filtre) q.set("etape", filtre);
  if (lieu) q.set("lieu", lieu);
  const [commandes, lieux, compteurs] = await Promise.all([
    api("GET", `/commandes-web${q.size ? `?${q}` : ""}`),
    api("GET", "/commandes-web/lieux"),
    api("GET", `/commandes-web/etapes${lieu ? `?lieu=${lieu}` : ""}`),
  ]);
  filtresCommandesWeb = { etape: filtre, lieu };
  garderContexteNavigation();
  const gere = droits.includes("facturation.gerer");
  const filtrer = (etape, magasin) => {
    navigation += 1;
    return ecranCommandesEnLigne(null, etape, magasin);
  };
  const total = Object.values(compteurs).reduce((a, b) => a + b, 0);
  const titre = h("h1", { tabindex: "-1" }, "Commandes en ligne");
  vue(titre, message ? h("div", { class: "succes", role: "status" }, message) : null,
    h("div", { class: "actions" },
      droits.includes("tresorerie.voir") || droits.includes("facturation.voir") ? h("button", { class: "discret", onclick: () => ecranPaiementsEnLigne() }, "Paiements en ligne") : null,
      h("button", { class: "discret", onclick: () => ecranPrecommandes() }, "Précommandes"),
      droits.includes("facturation.administrer") ? h("button", { class: "discret", onclick: () => ecranBoutiqueEnLigne() }, "Réglages de la boutique") : null),
    h("div", { class: "v5-etapes pas-imprimer" },
      h("div", { class: "v5-etapes-liste", role: "group", "aria-label": "Étapes du circuit" },
        [["", "Toutes", total], ...ETAPES_WEB.map(([code, nom]) => [code, nom, compteurs[code] ?? 0])].map(([code, nom, n]) =>
          h("button", { type: "button", class: `v5-etape${code === "a_traiter" && n ? " urgente" : ""}`, "aria-pressed": String(code === filtre), onclick: () => filtrer(code, lieu) },
            h("b", {}, String(n)), h("span", {}, nom)))),
      lieux.length > 1 ? h("label", {}, "Magasin ", h("select", { onchange: (e) => filtrer(filtre, e.target.value) },
        h("option", { value: "" }, "Tous les magasins"),
        lieux.map((x) => h("option", { value: x.id, selected: x.id === lieu }, x.nom)))) : null),
    h("div", { class: "carte liste-commandes-web" }, commandes.length ? commandes.map((c) => carteCommandeWeb(c, gere, async (avis) => {
      await ecranCommandesEnLigne(avis, filtre, lieu, { id: c.id, scroll: window.scrollY });
    })) : h("p", { class: "discret-texte" }, filtre ? "Aucune commande à cette étape." : "Aucune commande.")));
  if (retour) {
    window.scrollTo(0, retour.scroll);
    (document.getElementById(`commande-web-${retour.id}`) || titre).focus({ preventScroll: true });
  }
}

/** Le bouton qui fait la prochaine étape, d'après le suivi calculé par le serveur. Le serveur revérifie chaque droit. */
function actionCommandeWeb(action, d, c, relire) {
  const gere = droits.includes("facturation.gerer");
  const bouton = (libelle, faire) => h("button", { type: "button", onclick: faire }, libelle);
  if (action === "confirmer" && gere) {
    return bouton("Confirmer la commande", async () => {
      const r = await api("POST", `/commandes-web/${c.id}/confirmer`);
      await relire(`Commande confirmée : colis ${r.colis.numero} créé, à encaisser à la livraison.`);
    });
  }
  if (action === "terminer" && gere) {
    return bouton("Terminer la vente", async () => {
      const r = await api("POST", `/commandes-web/${c.id}/terminer`);
      await relire(`Vente terminée : facture ${r.facture}.`);
    });
  }
  if (action === "retrait" && gere) {
    return bouton("Remise au client", async () => {
      await api("POST", `/commandes-web/${c.id}/retrait`);
      await relire("Commande remise au client : elle est livrée.");
    });
  }
  if (action === "remettre" && gere && droits.includes("facturation.encaisser")) {
    return h("details", {}, h("summary", {}, "Encaisser et remettre"), formulaire(async (v) => {
      const r = await api("POST", `/commandes-web/${c.id}/remettre`, { montant: Number(v.montant) });
      await relire(`Commande remise au client. Facture ${r.facture}.`);
    }, [champ("Montant encaissé en FCFA", { name: "montant", type: "number", min: 1, step: 1, required: true, value: d.total_ttc })], "Confirmer le retrait"));
  }
  if (action === "livraisons" && droits.includes("transport.voir")) return bouton("Ouvrir les livraisons", () => ouvrirModuleV5("Livraisons"));
  if (action === "paiements" && (droits.includes("tresorerie.voir") || droits.includes("facturation.voir"))) return bouton("Paiements en ligne", () => ecranPaiementsEnLigne());
  return null;
}

function carteCommandeWeb(c, gere, actualiser) {
  const ouvrir = (e) => ouvrirFicheSuivi(e.currentTarget, `Commande ${c.reference}`, async (corps, fermer) => {
    const [d, s] = await Promise.all([api("GET", `/commandes-web/${c.id}`), api("GET", `/commandes-web/${c.id}/suivi`)]);
    if (!corps.isConnected) return;
    const relire = async (avis) => {
      fermer(true);
      await actualiser(avis);
    };
    const livraison = [MODES_WEB[d.mode_livraison], d.zone, d.point_relais, d.adresse].filter(Boolean).join(" · ");
    const annulable = gere && (d.statut === "reservee" || (d.statut === "expediee" && !d.facture)) && (!d.colis || ["prepare", "echec", "retour"].includes(d.colis.statut));
    corps.replaceChildren(...[
      h("div", { class: "suivi-tete" },
        h("div", {}, h("b", {}, d.client), h("div", { class: "discret-texte" }, [d.telephone, d.lieu].filter(Boolean).join(" · "))),
        h("div", { class: "suivi-montant" }, h("span", { class: pastilleEtapeWeb(s.etape) }, precisionCommandeWeb({ ...c, ...d, etape: s.etape, colis_statut: d.colis?.statut })),
          h("b", {}, fcfa(d.total_ttc)))),
      progressionCommandeWeb(d, s.etape),
      prochaineSuivi(s.prochaine.texte, actionCommandeWeb(s.prochaine.action, d, c, relire)),
      h("details", { class: "suivi-detail" }, h("summary", {}, `Articles et livraison · ${d.lignes.length} article(s) · paiement ${d.moyen_paiement === "a_la_livraison" ? "à la livraison" : MOYENS_WEB[d.moyen_paiement]}`),
        h("ul", {}, d.lignes.map((l) => h("li", {}, `${l.nom} × ${quantiteFr(l.quantite)} : ${fcfa(l.total_ttc)}`))),
        d.frais_livraison ? h("p", {}, `Livraison : ${fcfa(d.frais_livraison)}`) : null,
        h("p", { class: "discret-texte" }, livraison),
        d.note ? h("p", {}, d.note) : null,
        d.reference_glomari ? h("p", { class: "discret-texte" }, `Référence GLOMARI ${d.reference_glomari}`) : null),
      h("h3", {}, "Suivi"),
      friseSuivi(s.etapes),
      annulable ? h("details", { class: "suivi-annuler" }, h("summary", {}, "Annuler la commande"), formulaire(async (v) => {
        await api("POST", `/commandes-web/${c.id}/annuler`, { motif: v.m.trim() });
        await relire("Commande annulée : le stock est remis en vente.");
      }, [champ("Motif", { name: "m", required: true, minlength: 3, maxlength: 500 })], "Confirmer l'annulation")) : null].filter(Boolean));
  });
  return h("div", { class: "apprenant ligne commande-web" },
    h("div", { class: "commande-web-qui" }, h("span", { class: "nom" }, c.reference),
      h("div", { class: "discret-texte" }, [c.nom_client, c.lieu].filter(Boolean).join(" · "))),
    h("span", { class: pastilleEtapeWeb(c.etape) }, precisionCommandeWeb(c)),
    h("b", { class: "commande-web-montant" }, fcfa(c.total_ttc)),
    h("button", { id: `commande-web-${c.id}`, class: "discret", "aria-label": `Suivre la commande ${c.reference}`, onclick: ouvrir }, "Suivre"));
}

/** Rapprochement : ce que l'opérateur a versé ce jour-là, par moyen, avec facture et portefeuille. */
async function ecranPaiementsEnLigne(message, jour = aujourdhui(), moyen = "") {
  const r = await api("GET", `/paiements-en-ligne?jour=${jour}${moyen ? `&moyen=${moyen}` : ""}`);
  const rembourser = r.paiements.filter((x) => x.statut === "a_rembourser");
  // Serveur d'essai : un paiement factice se confirme ou se refuse ici, à la place de l'opérateur. Le serveur vérifie le droit.
  const essai = serveurEssai && droits.includes("entites.gerer");
  const simuler = async (x, verdict) => {
    const s = await api("POST", `/paiements-en-ligne/${x.id}/essai`, { verdict });
    ecranPaiementsEnLigne(`Paiement d'essai ${x.reference_prestataire} : ${PAIEMENTS_WEB[s.paiement.statut] ?? s.paiement.statut}.`, jour, moyen);
  };
  vue(h("h1", {}, "Paiements en ligne"), message ? h("div", { class: "succes", role: "status" }, message) : null,
    h("div", { class: "actions" },
      h("label", {}, "Jour ", h("input", { type: "date", value: jour, onchange: (e) => ecranPaiementsEnLigne(null, e.target.value, moyen) })),
      h("label", {}, "Moyen ", h("select", { onchange: (e) => ecranPaiementsEnLigne(null, jour, e.target.value) }, h("option", { value: "" }, "Tous"),
        Object.entries(MOYENS_WEB).filter(([code]) => code !== "a_la_livraison").map(([code, libelle]) => h("option", { value: code, selected: code === moyen }, libelle)))),
      h("button", { class: "discret", onclick: () => ecranCommandesEnLigne() }, "Retour aux commandes")),
    h("div", { class: "chiffres" }, h("div", { class: "chiffre" }, h("b", {}, String(r.nombre)), h("span", {}, "paiements versés")), h("div", { class: "chiffre" }, h("b", {}, fcfa(r.total)), h("span", {}, "total"))),
    h("div", { class: "carte" }, r.paiements.length ? r.paiements.map((x) => h("div", { class: "apprenant" },
      h("div", { class: "ligne" }, h("span", { class: "nom" }, `${x.commande || `Acompte ${x.inscription} (${x.campagne})`} : ${fcfa(x.montant)}`), h("span", { class: x.statut === "reussi" || x.statut === "rembourse" ? "pastille ok" : x.statut === "a_rembourser" ? "pastille retard" : "pastille attente" }, PAIEMENTS_WEB[x.statut])),
      h("div", { class: "discret-texte" }, [MOYENS_WEB[x.moyen], x.reference_prestataire, x.facture && `facture ${x.facture}`, x.en_attente ? "en attente d'affectation en trésorerie" : x.portefeuille,
        x.rembourse_le && `remboursé le ${dateHeureFr(x.rembourse_le)}${x.reference_remboursement ? ` (${x.reference_remboursement})` : ""}`].filter(Boolean).join(" · ")),
      essai && x.statut === "lance" && x.prestataire === "factice" ? h("div", { class: "actions" },
        h("button", { onclick: () => simuler(x, "reussi") }, "Confirmer (essai)"),
        h("button", { class: "discret", onclick: () => simuler(x, "echoue") }, "Refuser (essai)")) : null,
      // Le trésorier rend l'argent par l'opérateur, puis l'enregistre ici : la sortie part du bon portefeuille, une seule fois.
      x.statut === "a_rembourser" && droits.includes("tresorerie.gerer") ? h("details", {}, h("summary", {}, "Enregistrer le remboursement"), formulaire(async (v) => {
        await api("POST", `/paiements-en-ligne/${x.id}/remboursement`, { referenceOperateur: v.r.trim() || undefined });
        ecranPaiementsEnLigne(`Remboursement de ${fcfa(x.montant)} enregistré.`, jour, moyen);
      }, [champ("Référence du remboursement chez l'opérateur", { name: "r", maxlength: 100 })], "Enregistrer")) : null))
      : h("p", { class: "discret-texte" }, "Aucun paiement ce jour-là.")),
    rembourser.length ? h("p", { class: "discret-texte" }, `${rembourser.length} paiement(s) à rembourser : le trésorier a reçu une tâche ; il rembourse par l'opérateur puis enregistre le remboursement ici.`) : null);
}

async function ecranBoutiqueEnLigne(message) {
  const entites = await api("GET", "/entites");
  const branches = entites.filter((e) => e.type === "branche" && e.domaine === "commerce");
  const reglages = await Promise.all(branches.map((b) => api("GET", `/canal-config?entiteId=${b.id}`)));
  const organisation = (jeton || "").split(".")[0];
  vue(h("h1", {}, "Boutique en ligne"), message ? h("div", { class: "succes", role: "status" }, message) : null,
    h("p", { class: "discret-texte" }, `Identifiant de l'organisation à donner à la Marketplace : ${organisation}`),
    h("p", {}, h("a", { href: `/marketplaces/glomari.html?o=${encodeURIComponent(organisation)}`, target: "_blank", rel: "noopener" }, "Vitrine publique GLOMARI")),
    branches.map((b, i) => {
      const k = reglages[i];
      const possibles = entites.filter((e) => e.parent_id === b.id && ["point_de_vente", "entrepot"].includes(e.type) && e.actif && !k.lieux.some((l) => l.entite_id === e.id));
      return h("div", { class: "carte" }, h("h2", {}, b.nom),
        h("div", { class: "ligne" }, h("span", { class: k.actif ? "pastille ok" : "pastille attente" }, k.actif ? "Boutique ouverte" : "Boutique fermée"),
          h("button", {
            class: k.actif ? "danger" : "",
            onclick: async () => { await api("POST", "/canal-config", { entiteId: b.id, actif: !k.actif }); ecranBoutiqueEnLigne(k.actif ? "Boutique fermée." : "Boutique ouverte."); },
          }, k.actif ? "Fermer la boutique" : "Ouvrir la boutique")),
        h("h3", {}, "Lieux qui servent les commandes"),
        k.lieux.length ? k.lieux.map((l) => h("div", { class: "ligne" }, h("span", { class: "nom" }, l.nom_public),
          h("button", {
            class: "discret",
            onclick: async () => { await api("POST", "/canal-config/lieux", { entiteId: b.id, lieuEntiteId: l.entite_id, nomPublic: l.nom_public, actif: !l.actif }); ecranBoutiqueEnLigne(); },
          }, l.actif ? "Retirer de la boutique" : "Remettre en ligne"))) : h("p", { class: "discret-texte" }, "Aucun lieu en ligne."),
        possibles.length ? h("details", {}, h("summary", {}, "Ajouter un lieu"), formulaire(async (v) => {
          await api("POST", "/canal-config/lieux", { entiteId: b.id, lieuEntiteId: v.l, nomPublic: v.n.trim() });
          ecranBoutiqueEnLigne("Lieu ajouté.");
        }, [choix("l", "Lieu", possibles.map((e) => [e.id, e.nom])), champ("Nom affiché en ligne", { name: "n", required: true, maxlength: 100 })], "Ajouter")) : null,
        h("p", { class: "discret-texte" }, "Un entrepôt dont le stock rejoint le rayon par transfert n'a pas besoin d'être en ligne. Les zones de livraison se règlent dans les transports, au nom de la branche ; les points relais dans leur écran."));
    }),
    h("button", { class: "discret", onclick: () => ecranCommandesEnLigne() }, "Retour aux commandes"));
}
