"use strict";

const CONTENUS_CATALOGUE = "/catalogue-intelligence/contenus";
const LIBELLES_ETAPES = { attention: "Attention", interet: "Intérêt", desir: "Désir", action: "Action", satisfaction: "Satisfaction", fidelisation: "Fidélisation" };
const LIBELLES_SIGNAUX = { arrivee: "Ouvertures de vitrine", recherche: "Recherches", fiche: "Fiches consultées",
  comparaison: "Comparaisons", panier: "Paniers ouverts", suivi: "Suivis ouverts", favori: "Favoris", pack: "Packs consultés" };
const LIBELLES_FAITS = { commandes: "Commandes enregistrées", paiements: "Paiements en ligne confirmés", remises: "Colis remis" };
const MODES_MESURES = [["", "Tous les modes"], ["essential", "Essential"], ["enhanced", "Enhanced"], ["immersive", "Immersive"], ["non_precise", "Mode non précisé"]];

function panneauMesuresCatalogue(initiales) {
  const resultats = h("div", {});
  const erreur = h("p", { role: "status" });
  const mode = h("select", {}, ...MODES_MESURES.map(([id, nom]) => h("option", { value: id }, nom)));
  const afficherEtapes = (mesures) => resultats.replaceChildren(...(mesures.etapes ?? []).map(({ etape, navigation, faits }) => {
    const lignes = [...navigation.map((n) => `${LIBELLES_SIGNAUX[n.action]} · ${n.nombre} · ${MODES_MESURES.find(([id]) => id === n.mode)?.[1] || n.mode}`),
      ...Object.entries(faits).map(([k, v]) => `${LIBELLES_FAITS[k]} · ${v}`)];
    return h("section", { class: "apprenant" }, h("h3", {}, LIBELLES_ETAPES[etape]),
      lignes.length ? h("ul", {}, ...lignes.map((l) => h("li", {}, l))) : h("p", {}, "Aucun signal sur la période."));
  }));
  mode.addEventListener("change", async () => {
    mode.disabled = true;
    erreur.textContent = "";
    try {
      afficherEtapes(await api("GET", `/catalogue-intelligence/mesures${mode.value ? `?mode=${encodeURIComponent(mode.value)}` : ""}`));
    } catch { erreur.textContent = "Les mesures de ce mode sont indisponibles."; }
    finally { mode.disabled = false; }
  });
  afficherEtapes(initiales);
  return h("section", { class: "carte" }, h("h2", {}, "Parcours AIDA-SF · 30 derniers jours"),
    h("p", {}, `Périmètre ${initiales.environnement}. Les faits métier sont comptés pour la boutique entière.`),
    h("label", {}, "Mode des signaux de navigation", mode), erreur, resultats);
}

async function ecranCatalogueExperience(message, edition) {
  const [{ contenus }, mesures] = await Promise.all([
    api("GET", CONTENUS_CATALOGUE), api("GET", "/catalogue-intelligence/mesures"),
  ]);
  const modifier = formulaire(async (v) => {
    let donnees;
    try { donnees = JSON.parse(v.document); }
    catch { throw Object.assign(new Error(), { code: "donnees_invalides" }); }
    await api(edition ? "PATCH" : "POST", edition ? `${CONTENUS_CATALOGUE}/${edition.id}` : CONTENUS_CATALOGUE,
      edition ? { ...donnees, revision: edition.revision } : donnees);
    await ecranCatalogueExperience("Brouillon enregistré.");
  }, [h("label", {}, "Contenu du brouillon (JSON)", h("textarea", { name: "document", rows: 10, required: true },
    JSON.stringify(edition?.donnees ?? { type: "collection", slug: "", titre: "", description: "", composants: [] }, null, 2)))], "Enregistrer le brouillon");
  const carte = (c) => {
    const d = c.donnees;
    const actions = c.etat === "brouillon" ? [["approuver", "Approuver"]] : c.etat === "approuve" ? [["publier", "Publier"]] : [];
    if (c.etat !== "archive") actions.push(["archiver", "Archiver"]);
    return h("div", { class: "apprenant" }, h("h3", {}, d.titre), h("p", {}, `${d.type} · ${c.etat} · Révision ${c.revision}`),
      h("details", {}, h("summary", {}, "Aperçu du brouillon"), h("p", {}, d.description || "Description à renseigner."),
        h("p", {}, `${d.composants?.length ?? 0} référence(s) associée(s)`)),
      c.etat !== "archive" ? h("button", { class: "discret", onclick: () => ecranCatalogueExperience(undefined, c) }, "Modifier") : null,
      actions.length ? formulaire(async (v) => {
        await api("POST", `${CONTENUS_CATALOGUE}/${c.id}/transitions`, { action: v.action, revision: c.revision });
        await ecranCatalogueExperience("État du contenu mis à jour.");
      }, [choix("action", "Transition", actions)], "Confirmer") : null);
  };
  vue(h("h1", {}, "Contenus GLOMARI"), message ? h("p", { role: "status", class: "succes" }, message) : null,
    h("section", { class: "carte" }, h("h2", {}, edition ? "Modifier le brouillon" : "Créer un contenu"),
      h("p", {}, "Le champ type accepte collection, pack, world, explore, passerelle et avantage."),
      h("details", {}, h("summary", {}, "Packs et passerelles GTA"),
        h("p", {}, "Pour un pack, contraintes liste jusqu’à six points à prévoir avant l’achat, par exemple une prise 220 V."),
        h("p", {}, "Pour une passerelle, cours désigne le cours GTA publié, competence la compétence ou l’usage visé, et cible le slug d’un pack GLOMARI déjà publié.")),
      h("details", {}, h("summary", {}, "Programmer Explore et World"),
        h("p", {}, "Indiquez le code univers et, si nécessaire, le code famille. Renseignez debut et fin au format AAAA-MM-JJ."),
        h("p", {}, "Pour une scène World, reliez chaque point à un SKU des composants. Ajoutez un libelle et des coordonnées x et y entre 0 et 100."),
        h("p", {}, "Pour une vidéo Explore, indiquez le fichier local, l’autorisation de publication, le texte alternatif et le chemin d’une piste VTT française.")),
      h("details", {}, h("summary", {}, "Publier un avantage Rewards"),
        h("p", {}, "Décrivez les conditions approuvées. Dans avantage, renseignez nature, seuilPoints et referenceValidation. Les dates debut et fin sont facultatives.")), modifier),
    h("section", { class: "carte" }, h("h2", {}, "Publications"), ...contenus.map(carte)),
    panneauMesuresCatalogue(mesures));
}
