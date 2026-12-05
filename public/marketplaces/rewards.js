"use strict";

const compteRewards = (chemin = "") => `/marketplace/${contexte.organisationId}/compte${chemin}`;
const envoyerRewards = (chemin, corps, jeton) => requetePublique(compteRewards(chemin), {
  method: "POST", headers: { "Content-Type": "application/json", ...(jeton && { authorization: `Client ${jeton}` }) },
  body: JSON.stringify(corps),
});
const nombrePoints = new Intl.NumberFormat("fr-FR");

function pointsRewards(points) {
  return `${points < 0 ? "−" : ""}${nombrePoints.format(Math.abs(points))} ${Math.abs(points) === 1 ? "point" : "points"}`;
}

function offresRewards(avantages = []) {
  const groupes = [["avantage", "Avantages"], ["parrainage", "Parrainage"], ["rappel", "Rappels"]];
  const niveau = avantages.find((a) => a.nature === "niveau");
  const description = (a) => element("p", {}, a.description, ...(a.fin ? [" · Jusqu’au ", element("time", { datetime: a.fin }, a.fin)] : []));
  return [
    ...(niveau ? [element("section", {}, element("h3", {}, "Niveau"), element("p", {}, niveau.titre), description(niveau))] : []),
    ...groupes.flatMap(([nature, titre]) => {
      const offres = avantages.filter((a) => a.nature === nature);
      return offres.length ? [element("section", {}, element("h3", {}, titre), element("ul", { class: "experiences" },
        ...offres.map((a) => element("li", {}, element("strong", {}, a.titre), description(a)))))] : [];
    }),
  ];
}

async function ouvrirRewards() {
  const jeton = sessionCommerce("compte-client");
  if (!jeton) return connexionRewards();
  const chargement = element("p", { role: "status" }, "Chargement de vos points…");
  afficher("Mes points GLOMARI", chargement);
  try {
    const entetes = { authorization: `Client ${jeton}` };
    const r = await requetePublique(compteRewards("/fidelite"), { headers: entetes });
    if (!chargement.isConnected || !fenetre.open) return;
    const solde = element("p", {}, `${pointsRewards(r.solde)}${r.actif ? ` · Valeur ${prix(r.valeur_fcfa)}` : " conservés"}`);
    const regle = r.actif && r.regle ? element("p", {}, `1 point par tranche de ${prix(r.regle.fcfa_par_point)} réglée en caisse hors points. Valeur d’un point ${prix(r.regle.valeur_point)}.`) : null;
    const mouvements = r.mouvements.length ? element("ul", { class: "experiences" }, ...r.mouvements.map((m) =>
      element("li", {}, element("time", { datetime: m.date }, m.date), ` · ${pointsRewards(m.points)} · ${m.motif}`,
        ...(m.vente ? [` · Vente ${m.vente}`] : [])))) : element("p", {}, "Aucun mouvement de points.");
    afficher("Mes points GLOMARI",
      solde, ...(r.actif ? (regle ? [regle] : []) : [element("p", {}, "La fidélité est désactivée pour cette boutique.")]),
      ...offresRewards(r.avantages), element("section", {}, element("h3", {}, "Historique des points"), mouvements),
      bouton("Se déconnecter", "button button-secondary", async () => {
        let erreur;
        try { await envoyerRewards("/deconnexion", {}, jeton); }
        catch (e) { if (e.statut !== 401) erreur = "La session a été fermée sur cet appareil. La déconnexion auprès du serveur n’a pas été confirmée."; }
        finally {
          if (sessionCommerce("compte-client") === jeton) sessionCommerce("compte-client", null);
          if (solde.isConnected && fenetre.open) connexionRewards(undefined, erreur);
        }
      }));
  } catch (e) {
    if (e.statut === 401 && sessionCommerce("compte-client") === jeton) sessionCommerce("compte-client", null);
    if (!chargement.isConnected || !fenetre.open) return;
    if (e.statut === 401) connexionRewards(undefined, "Votre session a expiré. Demandez un nouveau code.");
    else afficher("Mes points GLOMARI", element("p", { role: "alert" }, "Les points sont temporairement indisponibles."),
      bouton("Réessayer", "button button-secondary", ouvrirRewards));
  }
}

function connexionRewards(telephone, message = "") {
  const numero = element("input", { name: "telephone", type: "tel", required: "", maxlength: "30", autocomplete: "tel" });
  const code = element("input", { name: "code", inputmode: "numeric", pattern: "[0-9]{6}", required: "", autocomplete: "one-time-code" });
  const nom = element("input", { name: "nom", maxlength: "200", autocomplete: "name" });
  const erreur = element("p", { role: "alert" }, message);
  const envoyer = element("button", { type: "submit", class: "button button-primary" }, telephone ? "Se connecter" : "Recevoir un code");
  const formulaire = element("form", { class: "contact-form" },
    ...(telephone ? [element("label", {}, "Code à six chiffres", code), element("label", {}, "Nom si nouveau compte", nom)]
      : [element("label", {}, "Téléphone", numero)]), erreur, envoyer);
  formulaire.addEventListener("submit", async (e) => {
    e.preventDefault();
    envoyer.disabled = true;
    erreur.textContent = "";
    try {
      if (!telephone) {
        await envoyerRewards("/code", { telephone: numero.value.trim() });
        if (formulaire.isConnected && fenetre.open) connexionRewards(numero.value.trim());
        return;
      }
      const r = await envoyerRewards("/connexion", { telephone, code: code.value, nom: nom.value.trim() || undefined });
      sessionCommerce("compte-client", r.jeton);
      if (formulaire.isConnected && fenetre.open) await ouvrirRewards();
    } catch (e) {
      erreur.textContent = ({
        code_incorrect: "Vérifiez le code reçu.", code_expire: "Ce code a expiré. Demandez un nouveau code.",
        nom_requis: "Indiquez le nom du nouveau compte.", sms_indisponible: "La connexion par SMS est indisponible.",
        numero_invalide: "Vérifiez le numéro de téléphone.", code_trop_tot: "Patientez avant de demander un nouveau code.",
      })[e.message] ?? "La demande n’a pas abouti. Vérifiez les informations ou patientez avant de réessayer.";
    } finally { envoyer.disabled = false; }
  });
  afficher("Mes points GLOMARI", formulaire, ...(telephone ? [bouton("Demander un nouveau code", "button button-secondary", () => connexionRewards())] : []));
}
