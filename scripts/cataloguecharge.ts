import type { Client } from "../src/base.js";

export const PALIERS_CHARGE = [2700, 10000, 50000, 100000] as const;

export async function ajouterArticlesFictifs(c: Client, branche: string, debut: number, fin: number) {
  await c.query(
    `insert into produits (organisation_id, entite_id, code, nom, prix_vente, suivi_stock)
     select org_courante(), $1, 'CHARGE-' || n::text,
       (array['Ventilateur rechargeable', 'Ordinateur étudiant', 'Bureau télétravail', 'Smartphone Android'])[1 + n % 4] || ' ' || n::text,
       5000 + (n % 1000) * 125, true
     from generate_series($2::integer, $3::integer) n`,
    [branche, debut, fin],
  );
}

export function percentile(valeurs: number[], niveau: number) {
  const ordre = [...valeurs].sort((a, b) => a - b);
  if (!ordre.length) return 0;
  return Math.round(ordre[Math.min(ordre.length - 1, Math.ceil(niveau * ordre.length) - 1)]!);
}
