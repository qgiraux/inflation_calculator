import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contributions, indiceChaine, indiceOfficiel, panierInsee, unAnAvant, variation } from '../src/calcul/indice.ts';
import { controler, ecartMaximal } from '../src/donnees/controles.ts';
import type { DonneesIPC } from '../src/donnees/types.ts';

const lire = (nom: string) =>
  JSON.parse(readFileSync(new URL(`../public/data/${nom}`, import.meta.url), 'utf8')) as DonneesIPC;
const complet = lire('ipc-complet.json');
const recent = lire('ipc-recent.json');

describe('fidélité à l’Insee, sur les vraies données', () => {
  it('passe les contrôles', () => {
    controler(complet);
    controler(recent);
  });

  // Les poids et indices publiés sont arrondis : l'écart croît avec le détail.
  it.each([[1, 0.05], [2, 0.1], [3, 0.25], [4, 0.35]])(
    'redonne l’indice officiel depuis 1996 au niveau %i', (niveau, tolerance) => {
      expect(ecartMaximal(complet, niveau)).toBeLessThan(tolerance);
    });

  it('redonne l’inflation officielle sur un an', () => {
    const fin = recent.dernierMois;
    const calcul = variation(indiceChaine(recent, (a) => panierInsee(recent, a)), unAnAvant(fin), fin);
    expect(calcul).toBeCloseTo(variation(indiceOfficiel(recent), unAnAvant(fin), fin), 1);
  });

  it('donne le même résultat avec le fichier léger et le fichier complet', () => {
    const panier = panierInsee(complet, 2026, 2);
    const fin = recent.dernierMois;
    expect(variation(indiceChaine(recent, panier), unAnAvant(fin), fin))
      .toBeCloseTo(variation(indiceChaine(complet, panier), unAnAvant(fin), fin), 8);
  });

  it('décompose exactement l’inflation, quel que soit le mois', () => {
    const panier = panierInsee(complet, 2026, 3);
    const serie = indiceChaine(complet, panier);
    for (const mois of ['2023-01', '2024-07', '2025-12', recent.dernierMois]) {
      const somme = [...contributions(complet, panier, mois).values()].reduce((a, b) => a + b, 0);
      expect(somme).toBeCloseTo(variation(serie, unAnAvant(mois), mois), 8);
    }
  });
});
