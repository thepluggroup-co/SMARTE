import { defineConfig, devices } from "@playwright/test";

const port = process.env.SMARTE_RECETTE_PORT ?? "3194";
const relais = process.env.SMARTE_RECETTE_RELAIS_PORT ?? "3193";
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/parcours",
  workers: 1,
  use: { ...devices["Pixel 7"], baseURL, reducedMotion: "reduce", trace: "retain-on-failure",
    channel: process.env.SMARTE_RECETTE_CHROME === "1" ? "chrome" : undefined },
  webServer: {
    command: "npm run apercu:vitrines",
    url: `${baseURL}/marketplaces/glomari.html`,
    timeout: 120_000,
    reuseExistingServer: process.env.SMARTE_RECETTE_SERVEUR_EXISTANT === "1",
    env: {
      SMARTE_APERCU_DOSSIER: process.env.SMARTE_RECETTE_DOSSIER ?? ".apercu/glomari010vitrines",
      SMARTE_APERCU_PORT: port,
      SMARTE_APERCU_RELAIS_PORT: relais,
      SMARTE_APERCU_PG_PORT: process.env.SMARTE_RECETTE_PG_PORT ?? "55470",
    },
  },
});
