"use strict";
/* Commandes en ligne de la Marketplace GLOMARI. Le serveur calcule et contrôle tout : l'écran affiche et transmet. */

const STATUTS_WEB = { reservee: "Réservée", payee: "Payée, vente à terminer", facturee: "Facturée", expediee: "Expédiée", livree: "Livrée", annulee: "Annulée", expiree: "Expirée", a_rembourser: "À rembourser" };
const PAIEMENTS_WEB = { lance: "Lancé", reussi: "Réussi", echoue: "Échoué", a_rembourser: "À rembourser", rembourse: "Remboursé" };
const MOYENS_WEB = { orange_money: "Orange Money", mtn_momo: "MTN MoMo", a_la_livraison: "À la livraison" };
const MODES_WEB = { domicile: "Domicile", agence_voyage: "Agence de voyage", point_relais: "Point relais", retrait_magasin: "Retrait au magasin" };
const enAttenteWeb = (c) => c.statut === "reservee" && !c.colis_id;
const pastilleWeb = (c) => ["annulee", "expiree", "a_rembourser"].includes(c.statut) ? "pastille retard" : enAttenteWeb(c) || c.statut === "payee" ? "pastille attente" : "pastille ok";
const dateHeureFr = (d) => new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

let filtresCommandesWeb = { statut: "", lieu: "" };

async function ecranCommandesEnLigne(message, filtre = filtresCommandesWeb.statut, lieu = filtresCommandesWeb.lieu, retour) {
  const q = new URLSearchParams();
  if (filtre === "a_preparer") q.set("aPreparer", "true");
  else if (filtre) q.set("statut", filtre);
  if (lieu) q.set("lieu", lieu);
  const [commandes, lieux] = await Promise.all([
    api("GET", `/commandes-web${q.size ? `?${q}` : ""}`),
    api("GET", "/commandes-web/lieux"),
  ]);
  filtresCommandesWeb = { statut: filtre, lieu };
  garderContexteNavigation();
  const gere = droits.includes("facturation.gerer");
  const filtrer = (statut, magasin) => {
    navigation += 1;
    return ecranCommandesEnLigne(null, statut, magasin);
  };
  const titre = h("h1", { tabindex: "-1" }, "Commandes en ligne");
  vue(titre, message ? h("div", { class: "succes", role: "status" }, message) : null,
    h("div", { class: "actions" },
      h("label", {}, "Statut ", h("select", { onchange: (e) => filtrer(e.target.value, lieu) }, h("option", { value: "" }, "Tous"),
        h("option", { value: "a_preparer", selected: filtre === "a_preparer" }, "À préparer"),
        Object.entries(STATUTS_WEB).map(([code, libelle]) => h("option", { value: code, selected: code === filtre }, libelle)))),
      h("label", {}, "Magasin ", h("select", { onchange: (e) => filtrer(filtre, e.target.value) },
        h("option", { value: "" }, "Tous les magasins"),
        lieux.map((x) => h("option", { value: x.id, selected: x.id === lieu }, x.nom)))),
      droits.includes("tresorerie.voir") || droits.includes("facturation.voir") ? h("button", { class: "discret", onclick: () => ecranPaiementsEnLigne() }, "Paiements en ligne") : null,
      h("button", { class: "discret", onclick: () => ecranPrecommandes() }, "Précommandes"),
      droits.includes("facturation.administrer") ? h("button", { class: "discret", onclick: () => ecranBoutiqueEnLigne() }, "Réglages de la boutique") : null),
    h("div", { class: "carte" }, commandes.length ? commandes.map((c) => carteCommandeWeb(c, gere, async (avis) => {
      await ecranCommandesEnLigne(avis, filtre, lieu, { id: c.id, scroll: window.scrollY });
    })) : h("p", { class: "discret-texte" }, "Aucune commande.")));
  if (retour) {
    window.scrollTo(0, retour.scroll);
    (document.getElementById(`commande-web-${retour.id}`) || titre).focus({ preventScroll: true });
  }
}

function carteCommandeWeb(c, gere, actualiser) {
  const ouvrir = async (e) => {
    const declencheur = e.currentTarget;
    const detail = h("div", {}, h("p", { role: "status" }, "Chargement de la commande…"));
    const dialogue = h("dialog", { class: "fiche-laterale", "aria-label": `Commande ${c.reference}` },
      h("div", { class: "ligne" }, h("h2", {}, `Commande ${c.reference}`),
        h("button", { type: "button", class: "discret", autofocus: true, onclick: () => fermer() }, "Fermer")), detail);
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
    try {
      const d = await api("GET", `/commandes-web/${c.id}`);
      if (!dialogue.open) return;
      const relire = async (avis) => {
        fermer(true);
        await actualiser(avis);
      };
      const livraison = [MODES_WEB[d.mode_livraison], d.zone, d.point_relais, d.adresse].filter(Boolean).join(" · ");
      detail.replaceChildren(...[
        h("p", {}, `${d.client} · ${d.telephone}`),
        h("p", { class: "discret-texte" }, [d.lieu, livraison, MOYENS_WEB[d.moyen_paiement]].filter(Boolean).join(" · ")),
        h("ul", {}, d.lignes.map((l) => h("li", {}, `${l.nom} × ${quantiteFr(l.quantite)} : ${fcfa(l.total_ttc)}`))),
        d.frais_livraison ? h("p", {}, `Livraison : ${fcfa(d.frais_livraison)}`) : null,
        d.note ? h("p", {}, d.note) : null,
        d.motif ? h("p", { class: "discret-texte" }, `Motif : ${d.motif}`) : null,
        d.colis ? h("p", {}, `Colis ${d.colis.numero} (${d.colis.statut}), à encaisser : ${fcfa(d.colis.a_encaisser)}`) : null,
        d.reference_glomari ? h("p", { class: "discret-texte" }, "Référence GLOMARI " + d.reference_glomari) : null,
        d.facture ? h("p", {}, `Facture ${d.facture}`) : null,
        (d.paiements || []).length ? h("ul", { class: "discret-texte" }, d.paiements.map((x) => h("li", {},
          `${MOYENS_WEB[x.moyen]} ${x.reference_prestataire} : ${fcfa(x.montant)}, ${PAIEMENTS_WEB[x.statut]}${x.traite_le ? ` le ${dateHeureFr(x.traite_le)}` : ""}`))) : null,
        gere && d.statut === "payee" ? h("div", { class: "actions" }, h("button", {
          onclick: async () => {
            const r = await api("POST", `/commandes-web/${c.id}/terminer`);
            await relire(`Vente terminée : facture ${r.facture}.`);
          },
        }, "Terminer la vente")) : null,
        gere && d.statut === "reservee" ? h("div", { class: "actions" },
          (d.reference_glomari || d.depuis_vitrine) && d.mode_livraison === "retrait_magasin" && d.moyen_paiement === "a_la_livraison"
            ? (droits.includes("facturation.encaisser") ? h("details", {}, h("summary", {}, "Encaisser et remettre"),
              formulaire(async (v) => {
                const r = await api("POST", "/commandes-web/" + c.id + "/remettre", { montant: Number(v.montant) });
                await relire("Commande remise. Facture " + r.facture + ".");
              }, [champ("Montant encaissé en FCFA", { name: "montant", type: "number", min: 1, step: 1, required: true, value: d.total_ttc })],
              "Confirmer le retrait")) : null)
            : d.moyen_paiement === "a_la_livraison" && !d.colis ? h("button", {
            onclick: async () => {
              const r = await api("POST", `/commandes-web/${c.id}/confirmer`);
              await relire(`Commande confirmée : colis ${r.colis.numero} créé, à encaisser à la livraison.`);
            },
          }, "Confirmer") : null,
          h("details", {}, h("summary", {}, "Annuler"), formulaire(async (v) => {
            await api("POST", `/commandes-web/${c.id}/annuler`, { motif: v.m.trim() });
            await relire("Commande annulée : le stock est remis en vente.");
          }, [champ("Motif", { name: "m", required: true, minlength: 3, maxlength: 500 })], "Confirmer l'annulation"))) : null].filter(Boolean));
    } catch (erreur) {
      if (dialogue.open && erreur.code !== "obsolete" && erreur.code !== "expire") {
        detail.replaceChildren(h("p", { class: "erreur", role: "alert" }, texteErreur(erreur)));
      }
    }
  };
  return h("div", { class: "apprenant ligne commande-web" },
    h("div", {}, h("span", { class: "nom" }, `${c.reference} : ${c.nom_client} · ${fcfa(c.total_ttc)}`), " ",
      h("span", { class: pastilleWeb(c) }, c.colis_id && c.statut === "reservee" ? "Confirmée" : STATUTS_WEB[c.statut]),
      c.lieu ? h("div", { class: "discret-texte" }, c.lieu) : null,
      enAttenteWeb(c) ? h("span", { class: "discret-texte" }, ` jusqu'au ${dateHeureFr(c.expire_le)}`) : null),
    h("button", { id: `commande-web-${c.id}`, class: "discret", "aria-label": `Ouvrir la commande ${c.reference}`, onclick: ouvrir }, "Ouvrir"));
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
