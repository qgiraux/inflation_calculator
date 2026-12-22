import { ENSEMBLE, parent, type DonneesIPC } from '../donnees/types.ts';
import type { Panier } from './indice.ts';

const estDans = (code: string, ancetre: string) =>
  ancetre === ENSEMBLE ? code !== ENSEMBLE : code.startsWith(`${ancetre}.`);

/**
 * Transforme des dépenses saisies en panier sans double compte.
 *
 * On peut saisir un poste entier (« alimentation : 500 € ») et en détailler une
 * partie (« dont viande : 150 € »). Le reste, ici 350 €, est réparti entre les
 * autres postes de l'alimentation selon les poids de l'Insee.
 */
export function panierDepuisBudget(d: DonneesIPC, depenses: Panier): Panier {
  for (const [code, montant] of depenses) {
    if (!d.postes[code]) throw new Error(`Poste inconnu : ${code}`);
    if (!Number.isFinite(montant) || montant < 0) throw new Error(`Montant invalide pour ${code}`);
  }
  const saisis = [...depenses.keys()];
  const panier: Panier = new Map();

  const repartir = (code: string, montant: number): void => {
    const details = saisis.filter((s) => estDans(s, code));
    if (!details.length) {
      if (montant > 0) panier.set(code, montant);
      return;
    }
    // Détails de premier rang : ceux qui ne sont pas eux-mêmes dans un autre détail.
    const premiers = details.filter((s) => !details.some((autre) => estDans(s, autre)));
    const reste = montant - premiers.reduce((somme, s) => somme + depenses.get(s)!, 0);
    if (reste < -0.005) {
      throw new Error(`Le détail de « ${d.postes[code]!.nom} » dépasse son total.`);
    }
    for (const s of premiers) repartir(s, depenses.get(s)!);
    if (reste <= 0.005) return;

    const libres = postesLibres(d, code, premiers);
    const poidsTotal = libres.reduce((somme, [, poids]) => somme + poids, 0);
    if (!poidsTotal) {
      throw new Error(`Le détail de « ${d.postes[code]!.nom} » n'atteint pas son total.`);
    }
    for (const [libre, poids] of libres) panier.set(libre, (reste * poids) / poidsTotal);
  };

  for (const s of saisis) {
    if (!saisis.some((autre) => estDans(s, autre))) repartir(s, depenses.get(s)!);
  }
  return panier;
}

/** Sous-postes de `code` non détaillés, avec leur dernier poids Insee. */
function postesLibres(d: DonneesIPC, code: string, detailles: string[]): [string, number][] {
  return Object.entries(d.postes)
    .filter(([c]) => parent(c) === code && !detailles.includes(c))
    .flatMap(([c, poste]): [string, number][] =>
      detailles.some((s) => estDans(s, c))
        ? postesLibres(d, c, detailles)
        : [[c, poste.poids.at(-1) ?? 0]])
    .filter(([, poids]) => poids > 0);
}
