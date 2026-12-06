import { afterAll, describe, expect, it } from "vitest";
import { dansOrganisation } from "../src/base.js";
import { expirerCommandesWeb } from "../src/canalenligne.js";
import { prestataireFactice } from "../src/paiementenligne.js";
import { utilisateur } from "./canaloutils.js";
import { environnement } from "./outils.js";
import { boutiquePayante, commandeMobile, environnementPaiement, payer, SECRET } from "./paiementoutils.js";
import { campagneEssai, inscrire, inscriptionEnBase, lancerAcompte } from "./precommandesoutils.js";

const env = await environnementPaiement();
const sansFactice = await environnement();
afterAll(async () => { await env.fermer(); await sansFactice.fermer(); });

type Sql = (texte: string, valeurs?: unknown[]) => Promise<{ rows: Record<string, any>[] }>;
const idPaiement = async (b: { sql: Sql }, reference: string) =>
  (await b.sql(
    `select p.id from paiements_en_ligne p left join commandes_web w on w.id = p.commande_id
     left join inscriptions_precommande i on i.id = p.inscription_id
     where coalesce(w.reference, i.reference) = $1 order by p.lance_le desc limit 1`, [reference],
  )).rows[0]!.id as string;
const essai = (jeton: string, id: string, verdict: string) => env.api("POST", `/paiements-en-ligne/${id}/essai`, jeton, { verdict });

/** Boutique payante, commande Mobile Money lancée : le paiement attend l'avis de l'opérateur. */
async function paiementLance() {
  const b = await boutiquePayante(env);
  const p = await b.article("TEL", 50000, 0, 2);
  const c = await commandeMobile(env, b, p);
  expect((await payer(env, b.org, c)).statut).toBe(201);
  return { ...b, c, id: await idPaiement(b, c.reference) };
}

describe("paiement factice simulé sur le serveur d'essai", () => {
  it("n'existe pas sans prestataire factice", async () => {
    const o = await sansFactice.nouvelleOrganisation();
    const r = await sansFactice.api("POST", "/paiements-en-ligne/00000000-0000-4000-8000-000000000001/essai", o.jeton, { verdict: "reussi" });
    expect(r).toEqual({ statut: 404, corps: { erreur: "introuvable" } });
  });

  it("confirmé, la vente se termine par le circuit de l'avis signé : facture, colis, trace et journal", async () => {
    const b = await paiementLance();
    const r = await essai(b.o.jeton, b.id, "reussi");
    expect(r.statut).toBe(200);
    expect(r.corps).toMatchObject({ paiement: { id: b.id, statut: "reussi" }, issue: "traite" });
    const { rows: [w] } = await b.sql(
      "select statut, facture_id is not null as facture, colis_id is not null as colis from commandes_web where reference = $1", [b.c.reference],
    );
    expect(w).toEqual({ statut: "facturee", facture: true, colis: true });
    const admin = (texte: string) => dansOrganisation(env.poolAdmin, b.org, (c) => c.query(texte));
    expect((await admin("select issue, signature_valide from avis_paiement")).rows).toEqual([{ issue: "traite", signature_valide: true }]);
    const { rows: [j] } = await admin("select acteur_id is not null as auteur, apres->>'verdict' as verdict from journal_audit where action = 'paiement.essai'");
    expect(j).toEqual({ auteur: true, verdict: "reussi" });
  });

  it("refusé, le paiement échoue sans facture ; un paiement déjà traité ne se rejoue pas", async () => {
    const b = await paiementLance();
    expect((await essai(b.o.jeton, b.id, "echoue")).corps.paiement.statut).toBe("echoue");
    expect((await b.sql("select facture_id from commandes_web where reference = $1", [b.c.reference])).rows[0]!.facture_id).toBeNull();
    expect(await essai(b.o.jeton, b.id, "reussi")).toEqual({ statut: 409, corps: { erreur: "paiement_deja_traite" } });
    expect((await essai(b.o.jeton, b.id, "peut-etre")).statut).toBe(400);
  });

  it("exige le droit de gérer les entités sur la branche, et reste cloisonné", async () => {
    const b = await paiementLance();
    const caissier = await utilisateur(env, b.o, "caissier", b.G);
    expect(await essai(caissier, b.id, "reussi")).toEqual({ statut: 403, corps: { erreur: "permission_refusee" } });
    const autre = await env.nouvelleOrganisation();
    expect((await essai(autre.jeton, b.id, "reussi")).statut).toBe(404);
    expect((await b.sql("select statut from paiements_en_ligne where id = $1", [b.id])).rows[0]!.statut).toBe("lance");
  });

  it("refuse un paiement d'un autre prestataire", async () => {
    const b = await paiementLance();
    await dansOrganisation(env.poolAdmin, b.org, (c) => c.query("update paiements_en_ligne set prestataire = 'orange' where id = $1", [b.id]));
    expect(await essai(b.o.jeton, b.id, "reussi")).toEqual({ statut: 409, corps: { erreur: "paiement_deja_traite" } });
  });

  it("payé après l'expiration de la commande, l'argent est à rembourser, comme avec un vrai opérateur", async () => {
    const b = await paiementLance();
    await b.sql("update commandes_web set expire_le = now() - interval '1 minute' where reference = $1", [b.c.reference]);
    await dansOrganisation(env.poolApp, b.org, expirerCommandesWeb);
    expect((await essai(b.o.jeton, b.id, "reussi")).corps.paiement.statut).toBe("a_rembourser");
  });

  it("un avis refusé par la route d'avis ne déconnecte pas et ne va pas au journal", async () => {
    const mauvais = await environnement({
      prestatairesPaiement: [{ ...prestataireFactice(SECRET), signerAvisEssai: () => ({ corpsBrut: "{}", entetes: { "x-signature": "0".repeat(64) } }) }],
      debitCanal: { commandes: 1000, paiements: 1000 },
    });
    try {
      const b = await boutiquePayante(mauvais);
      const p = await b.article("TEL", 50000, 0, 2);
      const c = await commandeMobile(mauvais, b, p);
      expect((await payer(mauvais, b.org, c)).statut).toBe(201);
      const id = await idPaiement(b, c.reference);
      expect(await mauvais.api("POST", `/paiements-en-ligne/${id}/essai`, b.o.jeton, { verdict: "reussi" })).toEqual({ statut: 502, corps: { erreur: "avis_refuse" } });
      const journal = await dansOrganisation(mauvais.poolAdmin, b.org, (x) => x.query("select count(*)::int as n from journal_audit where action = 'paiement.essai'"));
      expect(journal.rows[0]!.n).toBe(0);
    } finally {
      await mauvais.fermer();
    }
  });

  it("confirme aussi l'acompte d'une précommande", async () => {
    const b = await campagneEssai(env);
    const i = (await inscrire(env, b.org, b.campagne.id)).corps;
    expect((await lancerAcompte(env, b.org, i)).statut).toBe(201);
    expect((await essai(b.o.jeton, await idPaiement(b, i.reference), "reussi")).corps.paiement.statut).toBe("reussi");
    expect((await inscriptionEnBase(b, i.reference)).statut).toBe("validee");
  });
});
