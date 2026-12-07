import { afterAll, describe, expect, it } from "vitest";
import { controlerEnvironnement } from "../src/porteessai.js";
import { environnement } from "./outils.js";

const essai = await environnement({ essai: true });
const production = await environnement();
afterAll(async () => { await essai.fermer(); await production.fermer(); });

describe("environnement d'essai", () => {
  it("dit à l'application si le serveur est un serveur d'essai", async () => {
    expect((await essai.api("GET", "/environnement")).corps).toEqual({ essai: true });
    expect((await production.api("GET", "/environnement")).corps).toEqual({ essai: false });
  });

  it("refuse un prestataire factice hors d'un serveur d'essai", () => {
    expect(() => controlerEnvironnement({ ERP_PAIEMENT_FACTICE_SECRET: "secret" })).toThrow(/ERP_PAIEMENT_FACTICE_SECRET/);
    expect(() => controlerEnvironnement({ ERP_MESSAGES_FACTICE: "1", ERP_ENVIRONNEMENT: "production" })).toThrow(/ERP_MESSAGES_FACTICE/);
    expect(() => controlerEnvironnement({ ERP_PAIEMENT_FACTICE_SECRET: "secret", ERP_MESSAGES_FACTICE: "1", ERP_ENVIRONNEMENT: "essai" })).not.toThrow();
  });

  it("refuse un identifiant de porte trop court", () => {
    expect(() => controlerEnvironnement({ ERP_ENVIRONNEMENT: "essai", ERP_ESSAI_PORTE: "court" })).toThrow(/ERP_ESSAI_PORTE/);
    expect(() => controlerEnvironnement({ ERP_ENVIRONNEMENT: "essai", ERP_ESSAI_PORTE: "un-identifiant-assez-long" })).not.toThrow();
  });

  it("accepte une configuration de production sans aucun réglage d'essai", () => {
    expect(() => controlerEnvironnement({ DATABASE_URL: "postgres://…", ERP_MESSAGES_FACTICE: "" })).not.toThrow();
  });
});
