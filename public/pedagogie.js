"use strict";
/* Pédagogie : gestion de session, évaluations, codes promotionnels, formations en entreprise, banque de questions, parcours et boutique. */
async function ecranPedagogie(message) {
  const [themes, parcours, cours, entites, clients] = await Promise.all([api("GET", "/banque-questions"), api("GET", "/parcours-cours"), api("GET", "/cours"), entitesPour("apprentissage"), api("GET", "/tiers")]);
  const gere = droits.includes("apprentissage.gerer");
  const orgId = (jeton || "").split(".")[0];
  vue(h("button", { class: "discret", onclick: () => ecranCours() }, "← Cours"), h("h1", {}, "Pédagogie"), message ? h("div", { class: "succes", role: "status" }, message) : null,
    h("p", {}, h("a", { href: `/marketplaces/gta.html?o=${encodeURIComponent(orgId)}`, target: "_blank", rel: "noopener" }, "Marketplace publique GTA")),
    h("div", { class: "carte" }, h("h2", {}, "Cours en boutique et animation"), cours.map((c) => h("div", { class: "apprenant" }, h("div", { class: "ligne" }, h("span", { class: "nom" }, c.titre), h("button", { class: "discret", onclick: () => ecranAnimation(c) }, "Devoirs et questions")),
      gere ? formulaire(async (v) => { await api("PUT", `/cours/${c.id}/boutique`, { enBoutique: v.b === "oui", prix: Number(v.p || 0) }); ecranPedagogie("Boutique mise à jour."); }, [h("div", { class: "grille" }, choix("b", "En boutique", [[c.en_boutique ? "oui" : "non", c.en_boutique ? "Oui" : "Non"], [c.en_boutique ? "non" : "oui", c.en_boutique ? "Non" : "Oui"]]), champ("Prix (FCFA)", { name: "p", type: "number", min: 0, value: c.prix ?? 0 }))], "Enregistrer") : null))),
    h("div", { class: "carte" }, h("h2", {}, "Banque de questions"), themes.map((t) => h("div", { class: "ligne" }, h("span", {}, t.theme), h("span", {}, `${t.nombre} question(s)`))),
      gere && entites.length ? h("details", {}, h("summary", {}, "Ajouter une question"), formulaire(async (v) => { await api("POST", "/banque-questions", { entiteId: v.e, theme: v.t.trim(), niveau: Number(v.n), enonce: v.q.trim(), choix: v.c.split("\n").map((x) => x.trim()).filter(Boolean), bonne: Number(v.b) - 1, explication: v.x.trim() || undefined }); ecranPedagogie("Question ajoutée."); }, [h("div", { class: "grille" }, choix("e", "Entité", entites), champ("Thème", { name: "t", required: true }), champ("Niveau (1 à 5)", { name: "n", type: "number", min: 1, max: 5, value: 1 }), champ("Numéro de la bonne réponse", { name: "b", type: "number", min: 1, value: 1, required: true })), champ("Question", { name: "q", required: true }), h("label", {}, "Choix, un par ligne", h("textarea", { name: "c", rows: 4, required: true })), champ("Explication", { name: "x" })], "Ajouter")) : null),
    h("div", { class: "carte" }, h("h2", {}, "Parcours"), parcours.map((p) => h("div", { class: "apprenant" }, h("div", { class: "nom" }, `${p.nom} · ${p.membres} membre(s)`), h("div", { class: "discret-texte" }, (p.cours ?? []).join(" → ")), gere ? formulaire(async (v) => { await api("POST", `/parcours-cours/${p.id}/membres`, { tiersId: v.t }); ecranPedagogie("Membre ajouté. Le cours suivant s'ouvre quand le précédent est terminé."); }, [choix("t", "Ajouter", clients.map((c) => [c.id, c.nom]))], "Ajouter") : null)),
      gere && entites.length && cours.length > 1 ? h("details", {}, h("summary", {}, "Nouveau parcours"), h("form", { onsubmit: async (e) => { e.preventDefault(); const f = e.target; await api("POST", "/parcours-cours", { entiteId: f.e.value, nom: f.n.value.trim(), cours: [...f.querySelectorAll("input[type=checkbox]:checked")].map((x) => x.value) }); ecranPedagogie("Parcours créé."); } }, champ("Nom", { name: "n", required: true }), choix("e", "Entité", entites), h("p", { class: "discret-texte" }, "Cochez dans l'ordre d'affichage."), cours.map((c) => h("label", {}, h("input", { type: "checkbox", value: c.id }), ` ${c.titre}`)), h("button", { type: "submit" }, "Créer"))) : null));
}
async function ecranAnimation(c, message) {
  const a = await api("GET", `/cours/${c.id}/animation`);
  const R = (m) => ecranAnimation(c, m);
  vue(h("button", { class: "discret", onclick: () => ecranPedagogie() }, "← Pédagogie"), h("h1", {}, c.titre), message ? h("div", { class: "succes", role: "status" }, message) : null,
    a.a_risque.length ? h("div", { class: "carte" }, h("h2", {}, `Inactifs depuis 14 jours (${a.a_risque.length})`), a.a_risque.map((x) => h("div", { class: "discret-texte" }, `${x.nom} · ${x.telephone ?? ""}`))) : null,
    h("div", { class: "carte" }, h("h2", {}, "Questions des apprenants"), a.questions.length ? a.questions.map((q) => h("div", { class: "apprenant" }, h("p", {}, `${q.auteur} : ${q.question}`), q.reponse ? h("p", { class: "discret-texte" }, q.reponse) : formulaire(async (v) => { await api("POST", `/questions-cours/${q.id}/reponse`, { reponse: v.r.trim() }); R("Réponse publiée."); }, [h("label", {}, "Réponse", h("textarea", { name: "r", rows: 2, required: true }))], "Répondre"))) : h("p", { class: "discret-texte" }, "Aucune question.")),
    h("div", { class: "carte" }, h("h2", {}, "Devoirs"), a.devoirs.map((d) => h("div", { class: "apprenant" }, h("div", { class: "nom" }, d.titre), d.rendus.map((r) => h("div", { class: "apprenant" }, h("p", {}, `${r.nom} : ${r.contenu}`), r.note !== null ? h("span", {}, `Note ${r.note}/20`) : formulaire(async (v) => { await api("POST", `/rendus/${r.id}/correction`, { note: Number(v.n), commentaire: v.c.trim() || undefined }); R("Correction enregistrée."); }, [h("div", { class: "grille" }, champ("Note sur 20", { name: "n", type: "number", min: 0, max: 20, step: "0.5", required: true }), champ("Commentaire", { name: "c" }))], "Corriger"))))),
      formulaire(async (v) => { await api("POST", `/cours/${c.id}/devoirs`, { titre: v.t.trim(), consigne: v.c.trim(), echeance: v.e || undefined }); R("Devoir créé."); }, [h("div", { class: "grille" }, champ("Titre", { name: "t", required: true }), champ("Échéance", { name: "e", type: "date" })), h("label", {}, "Consigne", h("textarea", { name: "c", rows: 3, required: true }))], "Créer un devoir")));
}
async function ecranGestionSession(id, code, message) {
  const [g, suivi, rent, codes] = await Promise.all([api("GET", `/sessions/${id}/gestion`), api("GET", `/sessions/${id}/suivi`), api("GET", "/programmes/rentabilite"), api("GET", "/codes-promo")]);
  // Seules les fiches de la branche de la session peuvent aller en liste d'attente.
  const clients = await api("GET", `/tiers?entiteId=${suivi.session.entite_id}`);
  const R = (m) => ecranGestionSession(id, code, m);
  const r = g.rentabilite;
  const inscrits = suivi.inscrits;
  const imprimer = (titre, lignes) => { const zone = h("div", {}, h("h1", {}, titre), lignes); vue(h("div", { class: "actions pas-imprimer" }, h("button", { onclick: () => print() }, "Imprimer"), h("button", { class: "discret", onclick: () => R() }, "Retour")), zone); };
  vue(h("button", { class: "discret", onclick: () => ecranSession(id) }, "← Session"), h("h1", {}, `Gestion ${code}`), message ? h("div", { class: "succes", role: "status" }, message) : null,
    h("div", { class: "chiffres" }, [["Attendu", r.attendu], ["Encaissé", r.encaisse], ["Coûts", r.cout], ["Marge attendue", r.marge_attendue]].map(([l, v]) => h("div", { class: "chiffre" }, h("b", {}, fcfa(v)), h("span", {}, l)))),
    h("div", { class: "actions" }, h("button", { class: "discret", onclick: () => imprimer(`Feuille d'émargement ${code}`, h("table", {}, h("thead", {}, h("tr", {}, ["Nom", "Signature"].map((t) => h("th", { scope: "col" }, t)))), h("tbody", {}, inscrits.map((i) => h("tr", {}, h("td", {}, i.nom), h("td", { style: "min-width:200px;height:40px" }, "")))))) }, "Feuille d'émargement"), h("button", { class: "discret", onclick: () => imprimer(`Convocations ${code}`, inscrits.map((i) => h("p", { style: "break-after:page" }, `${i.nom} : vous êtes convoqué(e) à la session ${code}.`))) }, "Convocations")),
    h("div", { class: "carte" }, h("h2", {}, "Coûts"), g.couts.map((c) => h("div", { class: "ligne" }, h("span", {}, `${c.nature} · ${c.libelle}`), h("b", {}, fcfa(c.montant)))), formulaire(async (v) => { await api("POST", `/sessions/${id}/couts`, { nature: v.n, libelle: v.l.trim(), montant: Number(v.m) }); R("Coût ajouté."); }, [h("div", { class: "grille" }, choix("n", "Nature", [["salle", "Salle"], ["formateur", "Formateur"], ["supports", "Supports"], ["publicite", "Publicité"], ["autre", "Autre"]]), champ("Libellé", { name: "l", required: true }), champ("Montant", { name: "m", type: "number", min: 1, required: true }))], "Ajouter")),
    h("div", { class: "carte" }, h("h2", {}, `Liste d'attente (${g.attente.length})`), g.attente.map((a) => h("div", { class: "ligne apprenant" }, h("span", {}, `${a.nom} · ${a.telephone ?? ""}`), h("button", { class: "discret", onclick: async () => { await api("POST", `/attente/${a.id}/retrait`); R("Retiré de la liste."); } }, "Retirer"))), formulaire(async (v) => { await api("POST", `/sessions/${id}/attente`, { tiersId: v.t }); R("Ajouté à la liste d'attente."); }, [choix("t", "Ajouter", clients.map((c) => [c.id, c.nom]))], "Ajouter")),
    h("div", { class: "carte" }, h("h2", {}, "Codes promotionnels"), codes.map((c) => h("div", { class: "discret-texte" }, `${c.code} · ${c.type === "pourcentage" ? `${c.valeur} %` : fcfa(c.valeur)} · jusqu'au ${dateFr(c.fin)} · ${c.usages} usage(s)`)),
      h("p", { class: "discret-texte" }, "Pour appliquer un code, ouvrez la session : bouton « Code promotionnel » sur la ligne de l'apprenant."), h("details", {}, h("summary", {}, "Créer un code"), formulaire(async (v) => { await api("POST", "/codes-promo", { entiteId: v.e, code: v.c.trim().toUpperCase(), type: v.t, valeur: Number(v.v), debut: v.d, fin: v.f, maxUsages: v.x ? Number(v.x) : undefined }); R("Code créé."); }, [h("div", { class: "grille" }, champ("Code", { name: "c", required: true, pattern: "[A-Za-z0-9_]{3,30}" }), choix("e", "Entité", await entitesPour("formations")), choix("t", "Type", [["pourcentage", "Pourcentage"], ["montant", "Montant"]]), champ("Valeur", { name: "v", type: "number", min: 1, required: true }), champ("Du", { name: "d", type: "date", value: aujourdhui(), required: true }), champ("Au", { name: "f", type: "date", required: true }), champ("Usages maximum", { name: "x", type: "number", min: 1 }))], "Créer"))),
    h("div", { class: "carte" }, h("h2", {}, "Rentabilité par programme"), rent.map((p) => h("div", { class: "ligne" }, h("span", {}, `${p.nom} · ${p.sessions} session(s) · ${p.inscrits} inscrit(s)`), h("span", {}, `Encaissé ${fcfa(p.encaisse)} · Marge ${fcfa(p.marge)}`)))));
}

const TYPES_EVALUATION = [["test_debut", "Test de début"], ["test_fin", "Test de fin"], ["remarque", "Remarque"]];
const sur20 = (n) => `${Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} / 20`;
/** Tests de début et de fin, remarques : saisis par le formateur ou la gestion, relus avant le certificat. */
async function ecranEvaluations(sessionId, i, message) {
  const liste = await api("GET", `/inscriptions/${i.id}/evaluations`);
  const droitsFormation = droitsDansEspace("formation");
  const peutSaisir = i.statut === "active" && ["presences.saisir", "formations.gerer"].some((d) => droitsFormation.includes(d));
  const libelles = Object.fromEntries(TYPES_EVALUATION);
  const derniere = (type) => liste.filter((e) => e.type === type && e.note !== null).at(-1)?.note;
  const debut = derniere("test_debut"), fin = derniere("test_fin");
  const progression = debut !== undefined && fin !== undefined ? Math.round((fin - debut) * 100) / 100 : null;
  vue(
    h("button", { class: "discret", onclick: () => ecranSession(sessionId) }, "← Retour"),
    h("h1", {}, `Évaluations : ${i.nom}`),
    message ? h("div", { class: "succes", role: "status" }, message) : null,
    h("div", { class: "chiffres" },
      h("div", { class: "chiffre" }, h("b", {}, debut === undefined ? "Non saisi" : sur20(debut)), h("span", {}, "Test de début")),
      h("div", { class: "chiffre" }, h("b", {}, fin === undefined ? "Non saisi" : sur20(fin)), h("span", {}, "Test de fin")),
      progression === null ? null : h("div", { class: "chiffre" }, h("b", {}, `${progression > 0 ? "+" : ""}${progression.toLocaleString("fr-FR")} point(s)`), h("span", {}, "Progression"))),
    h("div", { class: "carte" }, h("h2", {}, "Historique"),
      liste.length ? liste.map((e) => h("div", { class: "apprenant" },
        h("div", { class: "ligne" }, h("span", { class: "nom" }, libelles[e.type]), e.note === null ? null : h("b", {}, sur20(e.note))),
        h("div", { class: "discret-texte" }, [dateFr(e.cree_le), e.auteur].filter(Boolean).join(" · ")),
        e.commentaire ? h("p", {}, e.commentaire) : null))
        : h("p", { class: "discret-texte" }, "Aucune évaluation pour le moment.")),
    peutSaisir ? h("div", { class: "carte pas-imprimer" }, h("h2", {}, "Ajouter une évaluation"), formulaire(async (v) => {
      await api("POST", `/inscriptions/${i.id}/evaluations`, { type: v.type, note: v.note === "" ? undefined : Number(v.note), commentaire: v.commentaire.trim() || undefined });
      ecranEvaluations(sessionId, i, `${libelles[v.type]} ${v.type === "remarque" ? "enregistrée" : "enregistré"}.`);
    }, [h("div", { class: "grille" }, choix("type", "Type", TYPES_EVALUATION), champ("Note sur 20 (obligatoire pour un test)", { name: "note", type: "number", min: 0, max: 20, step: "0.25" })),
      h("label", {}, "Commentaire (obligatoire pour une remarque)", h("textarea", { name: "commentaire", rows: 3, maxlength: 2000 }))], "Enregistrer")) : null);
}

/** Un seul code par inscrit : la remise se retire des dernières tranches, jamais de ce qui est déjà payé. */
async function ecranCodePromo(sessionId, i) {
  const jour = aujourdhui();
  const valables = (await api("GET", "/codes-promo")).filter((c) => c.actif && c.debut <= jour && c.fin >= jour && (c.max_usages === null || c.usages < c.max_usages));
  const remise = (c) => (c.type === "pourcentage" ? `${c.valeur} %` : fcfa(c.valeur));
  vue(
    h("button", { class: "discret", onclick: () => ecranSession(sessionId) }, "← Retour"),
    h("h1", {}, `Code promotionnel : ${i.nom}`),
    h("p", { class: "discret-texte" }, `Reste à payer : ${fcfa(i.reste)}. La remise se retire des dernières tranches.`),
    h("div", { class: "carte" }, formulaire(async (v) => {
      const r = await api("POST", `/inscriptions/${i.id}/code-promo`, { code: v.code.trim().toUpperCase() });
      ecranSession(sessionId, `Remise de ${fcfa(r.remise)} appliquée à ${i.nom}.`);
    }, [champ("Code", { name: "code", required: true, maxlength: 30, list: "codes-valables", autocomplete: "off" }),
      h("datalist", { id: "codes-valables" }, valables.map((c) => h("option", { value: c.code }, remise(c))))], "Appliquer le code")),
    h("p", { class: "discret-texte" }, valables.length
      ? `Codes valables aujourd'hui : ${valables.map((c) => `${c.code} (${remise(c)})`).join(", ")}.`
      : "Aucun code valable aujourd'hui. Les codes se créent dans « Coûts, attente, documents et codes »."));
}

const ETAPES_ENTREPRISE = [["recue", "Reçue"], ["devis", "Devis envoyé"], ["planifiee", "Planifiée"], ["realisee", "Réalisée"], ["abandonnee", "Abandonnée"]];
/** Formations en entreprise : de la demande reçue au rapport, reliée à une session quand elle est planifiée. */
async function ecranDemandesEntreprise(message) {
  const gere = droitsDansEspace("formation").includes("formations.gerer");
  const [demandes, sessions, entites] = await Promise.all([api("GET", "/demandes-b2b"), gere ? api("GET", "/sessions") : [], gere ? entitesPour("formations") : []]);
  const etapes = Object.fromEntries(ETAPES_ENTREPRISE);
  const R = (m) => ecranDemandesEntreprise(m);
  const formDemande = formulaire(async (v, f, zone) => {
    const nom = v.entreprise.trim();
    const enregistrer = async (tiersId) => {
      await api("POST", "/demandes-b2b", { entiteId: v.entiteId, tiersId, besoin: v.besoin.trim(), effectif: v.effectif ? Number(v.effectif) : undefined });
      R(`Demande de ${nom} enregistrée.`);
    };
    const connue = (await api("GET", `/tiers?entiteId=${v.entiteId}&q=${encodeURIComponent(nom)}`)).find((t) => t.type === "entreprise" && t.nom.toLowerCase() === nom.toLowerCase());
    if (connue) return enregistrer(connue.id);
    const corps = { type: "entreprise", nom, entiteId: v.entiteId, telephone: v.telephone.trim() || undefined };
    const essayer = (fn) => fn().catch((x) => zone.replaceChildren(h("div", { class: "erreur", role: "alert" }, texteErreur(x))));
    try {
      await enregistrer((await api("POST", "/tiers", corps)).id);
    } catch (e) {
      if (e.code !== "doublon_probable") throw e;
      zone.replaceChildren(h("div", { class: "erreur" },
        h("p", {}, "Cette entreprise semble déjà exister. Que voulez-vous faire ?"),
        e.details.map((t) => h("button", { type: "button", class: "discret", onclick: () => essayer(() => enregistrer(t.id)) }, `Choisir ${t.nom}${t.telephone ? ` (${t.telephone})` : ""}`)),
        " ",
        h("button", { type: "button", class: "discret", onclick: () => essayer(async () => enregistrer((await api("POST", "/tiers", { ...corps, ignorerDoublons: true })).id)) }, "Créer une nouvelle fiche")));
    }
  }, [h("div", { class: "grille" },
    entites.length > 1 ? choix("entiteId", "Entité", entites) : h("input", { type: "hidden", name: "entiteId", value: entites[0]?.[0] ?? "" }),
    champ("Entreprise", { name: "entreprise", required: true, maxlength: 200 }),
    champ("Téléphone de l'entreprise", { name: "telephone", type: "tel" }),
    champ("Nombre de personnes à former", { name: "effectif", type: "number", min: 1 })),
  h("label", {}, "Besoin exprimé", h("textarea", { name: "besoin", rows: 3, required: true, maxlength: 3000 }))], "Enregistrer la demande");
  vue(
    h("button", { class: "discret", onclick: () => ecranSessions() }, "← Sessions"),
    h("h1", {}, "Formations en entreprise"),
    message ? h("div", { class: "succes", role: "status" }, message) : null,
    gere && entites.length ? h("details", { class: "carte pas-imprimer" }, h("summary", {}, "Nouvelle demande"), formDemande) : null,
    h("div", { class: "carte" }, h("h2", {}, `Demandes (${demandes.length})`),
      demandes.length ? demandes.map((d) => h("div", { class: "apprenant" },
        h("div", { class: "ligne" }, h("span", { class: "nom" }, d.entreprise),
          h("span", { class: `pastille ${d.statut === "realisee" ? "ok" : d.statut === "abandonnee" ? "retard" : "attente"}` }, etapes[d.statut])),
        h("div", { class: "discret-texte" }, [`Reçue le ${dateFr(d.cree_le)}`, d.effectif ? `${d.effectif} personne(s)` : null, d.telephone, d.session_code ? `Session ${d.session_code}` : null].filter(Boolean).join(" · ")),
        h("p", {}, d.besoin),
        d.rapport ? h("p", { class: "discret-texte" }, `Rapport : ${d.rapport}`) : null,
        gere ? h("details", { class: "pas-imprimer" }, h("summary", {}, "Mettre à jour"), formulaire(async (v) => {
          await api("PATCH", `/demandes-b2b/${d.id}`, { statut: v.statut, rapport: v.rapport.trim() || undefined, sessionId: v.sessionId || undefined });
          R(`Demande de ${d.entreprise} mise à jour.`);
        }, [h("div", { class: "grille" },
          choix("statut", "Étape", ETAPES_ENTREPRISE, d.statut),
          choix("sessionId", "Session liée", [["", d.session_code ? `Garder ${d.session_code}` : "Aucune"], ...sessions.filter((s) => s.id !== d.session_id).map((s) => [s.id, `${s.code} · ${s.programme}`])])),
        h("label", {}, "Rapport", h("textarea", { name: "rapport", rows: 3, maxlength: 5000 }, d.rapport || ""))], "Enregistrer")) : null))
        : h("p", { class: "discret-texte" }, "Aucune demande pour le moment.")));
}
