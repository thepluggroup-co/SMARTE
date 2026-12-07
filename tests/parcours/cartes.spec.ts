import { expect, test, type Locator, type Page } from "@playwright/test";
import { jetonRecette } from "./catalogueoutils.js";

// Cartes vivantes de la vitrine GLOMARI (specs/011-cartes-produits-interactives, quickstart.md C1 à C10), sur l'écran
// d'un téléphone ; l'inclinaison à la souris sur un écran d'ordinateur. Données fictives de la vitrine de démonstration.

test.use({ reducedMotion: "no-preference" });

// Le catalogue public accepte 60 lectures par minute et par adresse (src/cataloguepublic.ts) : ces parcours en font
// beaucoup ; les fichiers suivants repartent d'une fenêtre neuve plutôt que de lire « catalogue indisponible ».
test.afterAll(async () => {
  test.setTimeout(75_000);
  await new Promise((fin) => setTimeout(fin, 61_000));
});

const REPOS = "matrix(1, 0, 0, 1, 0, 0)";

async function ouvrir(page: Page, mode?: "essential" | "enhanced" | "immersive") {
  await page.goto("/marketplaces/glomari.html?v3=1");
  await expect(page.locator("#grille .card-halo").first()).toBeVisible();
  if (mode) await page.getByLabel("Mode d’expérience").selectOption(mode);
}
const carteDe = (page: Page, nom: string) => page.locator("#grille .card-halo", { has: page.getByRole("heading", { name: nom, exact: true }) });
const style = (cible: Locator, propriete: string) => cible.evaluate((e, p) => getComputedStyle(e).getPropertyValue(p).trim(), propriete);
const active = /(^|\s)active(\s|$)/;

test("C1 : un toucher active une seule carte et soulève sa photo, un toucher dans le vide les referme", async ({ page }) => {
  await ouvrir(page);
  const mixeur = carteDe(page, "Mixeur compact");
  const robot = carteDe(page, "Robot pâtissier");
  expect(await style(mixeur.locator(".halo-objet"), "transform")).toBe(REPOS);

  await mixeur.locator(".halo-scene").tap();
  await expect(mixeur).toHaveClass(active);
  await expect.poll(() => style(mixeur.locator(".halo-objet"), "transform")).not.toBe(REPOS);
  // Mode Essential : ni ondes ni indicateur animé.
  expect(await style(mixeur.locator(".halo-ondes span").first(), "animation-name")).toBe("none");

  await robot.locator(".halo-scene").tap();
  await expect(robot).toHaveClass(active);
  await expect(mixeur).not.toHaveClass(active);

  await page.locator("#resultats").tap();
  await expect(page.locator("#grille .card-halo.active")).toHaveCount(0);
});

test("C3 : nom, prix et note des cartes égaux à ceux de SMARTE ; aucune note sans avis publié", async ({ page, request }) => {
  const { organisationId } = await (await request.get("/marketplaces/contexte")).json() as { organisationId: string };
  const { produits } = await (await request.get(`/marketplace/${organisationId}/catalogue/v3/produits`)).json() as {
    produits: { nom: string; prixMinTtc: number; avis: { moyenne: number; nombre: number } | null }[];
  };
  expect(produits.some((p) => p.avis)).toBe(true);
  expect(produits.some((p) => !p.avis)).toBe(true);
  await ouvrir(page);
  for (const p of produits) {
    const carte = carteDe(page, p.nom);
    await expect(carte).toHaveCount(1);
    expect(Number((await carte.locator(".price").innerText()).replace(/\D/g, ""))).toBe(p.prixMinTtc);
    if (p.avis) {
      await expect(carte.locator(".card-note")).toContainText(`${p.avis.moyenne.toLocaleString("fr-FR")} sur 5, ${p.avis.nombre} avis`);
    } else {
      await expect(carte.locator(".card-note")).toHaveCount(0);
    }
  }
});

test("C4 : « Ajouter » met l'article au panier, sans commande et sans changer l'état de la carte", async ({ page, request }) => {
  const jeton = await jetonRecette(request);
  const commandes = async () => (await (await request.get("/commandes-web", { headers: { authorization: `Bearer ${jeton}` } })).json() as unknown[]).length;
  const avant = await commandes();
  await ouvrir(page);
  const robot = carteDe(page, "Robot pâtissier");
  const ajouter = robot.getByRole("button", { name: "Ajouter · Robot pâtissier" });
  const compteur = page.locator(".selection .count");
  const depart = Number(await compteur.textContent());

  await ajouter.tap();
  await expect(page.locator(".toast")).toHaveText("Produit ajouté au panier");
  await expect(compteur).toHaveText(String(depart + 1));
  await expect(robot).not.toHaveClass(active);

  await robot.locator(".halo-scene").tap();
  await expect(robot).toHaveClass(active);
  await ajouter.tap();
  await expect(compteur).toHaveText(String(depart + 2));
  await expect(robot).toHaveClass(active);

  // Un article à plusieurs variantes se choisit dans sa fiche : « Détails » seulement.
  const mixeur = carteDe(page, "Mixeur compact");
  await expect(mixeur.getByRole("button", { name: /^Ajouter/ })).toHaveCount(0);
  await expect(mixeur.getByRole("button", { name: "Détails · Mixeur compact" })).toBeVisible();
  expect(await commandes()).toBe(avant);
});

test("C5 : au clavier, Entrée active la carte, Tab atteint ses boutons, Échap la referme", async ({ page }) => {
  await ouvrir(page);
  const robot = carteDe(page, "Robot pâtissier");
  await robot.focus();
  await expect(robot).not.toHaveClass(active);
  await page.keyboard.press("Enter");
  await expect(robot).toHaveClass(active);
  await page.keyboard.press("Tab");
  await expect(robot.getByRole("button", { name: "Détails · Robot pâtissier" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(robot.getByRole("button", { name: "Ajouter · Robot pâtissier" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(robot).toBeFocused();
  await expect(robot).not.toHaveClass(active);
  expect(await style(robot, "outline-style")).toBe("solid");
  await page.keyboard.press(" ");
  await expect(robot).toHaveClass(active);
});

for (const [titre, preparer] of [
  ["réglage du système", async (page: Page) => page.emulateMedia({ reducedMotion: "reduce" })],
  ["bouton « mouvement » de la vitrine", async (page: Page) => page.getByRole("button", { name: "Réduire les animations" }).click()],
] as const) {
  for (const mode of ["essential", "immersive"] as const) {
    test(`C6 : mouvements réduits (${titre}), mode ${mode} : bordure et lumière, aucun mouvement`, async ({ page }) => {
      await ouvrir(page, mode);
      await preparer(page);
      const robot = carteDe(page, "Robot pâtissier");
      const opaciteRepos = Number(await style(robot.locator(".halo-lumiere"), "opacity"));
      await robot.locator(".halo-scene").tap();
      await expect(robot).toHaveClass(active);
      expect(await style(robot.locator(".halo-objet"), "transform")).toBe(REPOS);
      expect(await style(robot, "transform")).toBe("none");
      expect(await style(robot.locator(".halo-ondes span").first(), "animation-name")).toBe("none");
      expect(await style(robot.locator(".halo-indicateur i").first(), "animation-name")).toBe("none");
      expect(Number(await style(robot.locator(".halo-lumiere"), "opacity"))).toBeGreaterThan(opaciteRepos);
    });
  }
}

test("C7 : une couleur d'accent par univers, orange par défaut, bouton lisible", async ({ page }) => {
  await ouvrir(page);
  const mixeur = carteDe(page, "Mixeur compact");
  const robot = carteDe(page, "Robot pâtissier");
  await expect(mixeur).toHaveAttribute("data-univers", "CUI");
  await expect(robot).toHaveAttribute("data-univers", "ELM");
  expect(await style(mixeur, "--carte-accent")).toBe("#d9831a");
  expect(await style(robot, "--carte-accent")).toBe("#f4a327");
});

test("C9 : deux colonnes sur téléphone, une seule sous 340 pixels", async ({ page }) => {
  await ouvrir(page);
  const colonnes = () => page.locator("#grille").evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(" ").length);
  expect(await colonnes()).toBe(2);
  await page.setViewportSize({ width: 320, height: 720 });
  await expect.poll(colonnes).toBe(1);
});

test("C10 : la vitrine GTA garde ses cartes de cours et ne charge pas cartes.js", async ({ page }) => {
  const adresses: string[] = [];
  page.on("request", (r) => adresses.push(r.url()));
  await page.goto("/marketplaces/gta.html");
  await expect(page.locator("#grille .card").first()).toBeVisible();
  await expect(page.locator(".card-halo")).toHaveCount(0);
  expect(adresses.some((a) => a.endsWith("/cartes.js"))).toBe(false);
});

test("accessibilité : nom de chaque carte, décor muet, bouton d'ajout lisible à 4,5:1 au moins", async ({ page }) => {
  await ouvrir(page);
  for (const carte of await page.locator("#grille .card-halo").all()) {
    const titre = (await carte.locator("h3").innerText()).trim();
    await expect(carte).toHaveAttribute("aria-label", titre);
    for (const decor of [".halo-lumiere", ".halo-indicateur", ".halo-cercle", ".halo-ondes"]) {
      await expect(carte.locator(decor)).toHaveAttribute("aria-hidden", "true");
    }
    const ajouter = carte.locator(".button-primary");
    if (!(await ajouter.count())) continue;
    const rapport = await ajouter.evaluate((e) => {
      const lumiere = (couleur: string) => {
        const [r, g, b] = couleur.match(/\d+(\.\d+)?/g)!.slice(0, 3).map((v) => {
          const c = Number(v) / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
      };
      const s = getComputedStyle(e);
      const [clair, sombre] = [lumiere(s.color), lumiere(s.backgroundColor)].sort((a, b) => b - a);
      return (clair! + 0.05) / (sombre! + 0.05);
    });
    expect(rapport, titre).toBeGreaterThanOrEqual(4.5);
  }
});

test.describe("sur un ordinateur", () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

  test("C2 : en mode Immersive, la carte s'incline vers la souris, la lumière suit, et tout revient à la sortie", async ({ page }) => {
    await ouvrir(page, "immersive");
    const robot = carteDe(page, "Robot pâtissier");
    await robot.scrollIntoViewIfNeeded();
    const zone = (await robot.boundingBox())!;
    await page.mouse.move(zone.x + zone.width * 0.2, zone.y + zone.height * 0.2);
    await page.mouse.move(zone.x + zone.width * 0.25, zone.y + zone.height * 0.25);
    await expect.poll(() => robot.evaluate((e) => e.style.getPropertyValue("--ry"))).toMatch(/^-\d/);
    await expect.poll(() => style(robot.locator(".halo-ondes span").first(), "animation-name")).toBe("halo-onde");
    await page.mouse.move(2, 2);
    await expect.poll(() => robot.evaluate((e) => e.style.getPropertyValue("--ry"))).toBe("");
  });

  test("C2 bis : en mode Essential, la souris n'incline pas la carte", async ({ page }) => {
    await ouvrir(page, "essential");
    const robot = carteDe(page, "Robot pâtissier");
    await robot.scrollIntoViewIfNeeded();
    const zone = (await robot.boundingBox())!;
    await page.mouse.move(zone.x + zone.width * 0.2, zone.y + zone.height * 0.2);
    await page.mouse.move(zone.x + zone.width * 0.25, zone.y + zone.height * 0.25);
    await expect.poll(() => style(robot.locator(".halo-objet"), "transform")).not.toBe(REPOS);
    expect(await robot.evaluate((e) => e.style.getPropertyValue("--ry"))).toBe("");
  });
});
