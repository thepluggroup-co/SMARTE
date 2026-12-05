import { animerAuPremierAffichage, noeud, PasserAnimations } from "./motion.js";

const colisEnRoute = new Set(["expedie", "en_transit", "arrive", "en_livraison"]);
const commandesInterrompues = new Set(["annulee", "expiree", "a_rembourser", "remboursee"]);
const colisInterrompus = new Set(["echec", "retour"]);

export function etatVisuelCommande(commande) {
  const { statut, colis, mode_livraison: mode, paiement_en_ligne: paiement } = commande;
  if (commandesInterrompues.has(statut) || colisInterrompus.has(colis?.statut)) return null;
  if (colis ? colis.statut === "livre" : statut === "livree") return "livre";
  if (mode && mode !== "retrait_magasin" && (colis ? colisEnRoute.has(colis.statut) : statut === "expediee")) return "transport";
  if (colis?.statut === "prepare") return "preparation";
  if (paiement === "lance" || paiement === "echoue" || paiement === "a_rembourser" || paiement === "rembourse") return null;
  if (statut === "reservee" || statut === "payee" || statut === "facturee") return "recu";
  return null;
}

export function CheckoutAnimation(progression, signal) {
  progression.classList.add("dispatch-checkout");
  animerAuPremierAffichage(progression, signal);
  const conteneur = noeud("div", "dispatch-checkout-controls");
  PasserAnimations(conteneur);
  if (conteneur.firstChild) progression.after(conteneur);
}

function illustration(classe, contenu) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", classe);
  svg.setAttribute("viewBox", "0 0 360 150");
  // Seuls les tracés locaux des illustrations sont insérés ici.
  svg.innerHTML = contenu;
  return svg;
}

export function PackagingAnimation() {
  return illustration("dispatch-package", `
    <ellipse class="dispatch-shadow" cx="180" cy="124" rx="72" ry="9"/>
    <path fill="#8c5937" d="m115 65 65-25 65 25-65 28z"/>
    <path fill="#ba8151" d="m115 65 65 28v40l-65-26z"/>
    <path fill="#e6b778" d="m180 93 65-28v42l-65 26z"/>
    <g class="dispatch-flaps" stroke="#855631" stroke-width="1.5" stroke-linejoin="round">
      <path fill="#f6d69c" d="m115 65-24-15 64-25 25 15zm65-25 24-15 65 25-24 15z"/>
      <path fill="#e5ae70" d="m115 65 65 28-24 15-65-27zm65 28 65-28 24 16-65 27z"/>
    </g>
    <path fill="var(--hero, #351165)" d="m202 99 24-10v10l-24 10z"/>`);
}

export function DeliveryVehicleAnimation(enMouvement) {
  return illustration(`dispatch-vehicle${enMouvement ? " dispatch-vehicle-moving" : ""}`, `
    <ellipse class="dispatch-shadow" cx="180" cy="128" rx="126" ry="10"/>
    <path fill="var(--hero, #351165)" d="M64 23h162a8 8 0 0 1 8 8v84H56V31a8 8 0 0 1 8-8z"/>
    <path fill="var(--deep, #23094d)" d="M234 57h40l32 31v27h-72z"/>
    <path fill="#c8dbeb" d="M245 64h25l22 23h-47z"/>
    <path fill="var(--highlight, #ffcb80)" d="M292 96h14v9h-14z"/>
    <path fill="#f09578" d="M56 96h7v10h-7z"/>
    <path fill="#252838" d="M50 110h262v9H50z"/>
    <text x="145" y="76" fill="#fff" font-size="19" font-weight="700" text-anchor="middle">GLOMARI</text>
    <circle cx="96" cy="118" r="17" fill="#252838"/><circle cx="96" cy="118" r="7" fill="#8791a0"/>
    <circle cx="266" cy="118" r="17" fill="#252838"/><circle cx="266" cy="118" r="7" fill="#8791a0"/>`);
}

export function OrderConfirmation(livre = false) {
  return illustration("dispatch-receipt", `
    <ellipse class="dispatch-shadow" cx="180" cy="128" rx="51" ry="10"/>
    <path fill="var(--surface, white)" stroke="var(--accent, #5b23a7)" stroke-width="3"
      d="M143 24h74a6 6 0 0 1 6 6v93l-14-8-15 8-14-8-14 8-15-8-14 8V30a6 6 0 0 1 6-6z"/>
    <path stroke="var(--accent, #5b23a7)" stroke-width="4" stroke-linecap="round" d="M154 49h40m-40 13h32m-32 13h22"/>
    ${livre ? '<circle fill="var(--hero, #351165)" cx="209" cy="91" r="17"/><path fill="none" stroke="white" stroke-width="3" d="m201 91 5 5 10-11"/>' : ""}`);
}

export function OrderTrackingAnimation(cible, commande, signal) {
  const etat = etatVisuelCommande(commande);
  const enMouvement = etat === "transport" && commande.colis?.statut !== "arrive";
  const cle = etat ? `${etat}:${enMouvement}` : "";
  if (cle === (cible.dataset.dispatchTracking ?? "")) {
    const scene = cible.firstElementChild;
    if (scene && !scene.hasAttribute("data-dispatch-visible")) animerAuPremierAffichage(scene, signal);
    return;
  }
  cible.dataset.dispatchTracking = cle;
  cible.replaceChildren();
  if (!etat) return;
  const scene = noeud("div", `dispatch-order-stage dispatch-${etat}`,
    etat === "preparation" ? PackagingAnimation()
      : etat === "transport" ? DeliveryVehicleAnimation(enMouvement) : OrderConfirmation(etat === "livre"));
  scene.setAttribute("aria-hidden", "true");
  cible.append(scene);
  PasserAnimations(cible);
  animerAuPremierAffichage(scene, signal);
}
