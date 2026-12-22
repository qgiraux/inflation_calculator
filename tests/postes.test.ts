import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { indiceChaine, unAnAvant, variation, verifierPanier } from '../src/calcul/indice.ts';
import { budgetMoyen, calculer, CODES, couverture, POSTES, repartir } from '../src/calcul/postes.ts';
import type { DonneesIPC } from '../src/donnees/types.ts';

const d = JSON.parse(readFileSync(new URL('../public/data/ipc-recent.json', import.meta.url), 'utf8')) as DonneesIPC;
const alimentation = POSTES.find((p) => p.id === 'alimentation')!;

describe('postes du formulaire', () => {
  it('couvrent toute la consommation, sans doublon', () => {
    expect(new Set(CODES).size).toBe(CODES.length);
    verifierPanier(d, new Map(CODES.map((c) => [c, 1])));
    const [couvert, total] = couverture(d, Number(d.dernierMois.slice(0, 4)));
    expect(Math.abs(couvert - total)).toBeLessThanOrEqual(5); // arrondis de l'Insee
  });
});

describe('repartir', () => {
  it('suit les poids Insee sans détail', () => {
    const { parts, ecart } = repartir(d, alimentation, { alimentation: 500 });
    expect([...parts.values()].reduce((a, b) => a + b)).toBeCloseTo(500);
    expect(ecart).toBe(0);
  });
  it('répartit le reste d’un détail partiel', () => {
    const { parts } = repartir(d, alimentation, { alimentation: 500, '01.1.2': 150 });
    expect(parts.get('01.1.2')).toBe(150);
    expect([...parts.values()].reduce((a, b) => a + b)).toBeCloseTo(500);
  });
  it('signale un détail trop grand ou trop petit', () => {
    expect(repartir(d, alimentation, { alimentation: 100, '01.1.2': 150 }).ecart).toBe(-50);
    const tout = Object.fromEntries(alimentation.codes.map(([c]) => [c, 1]));
    expect(repartir(d, alimentation, { alimentation: 100, ...tout }).ecart).toBe(90);
  });
});

describe('calculer', () => {
  it('donne à peu près l’inflation officielle pour un budget moyen', () => {
    const r = calculer(d, budgetMoyen(d, 100000))!;
    expect(Math.abs(r.inflation - r.officielle)).toBeLessThan(0.15);
  });
  it('part d’un budget moyen qui tombe juste', () => {
    expect(Object.values(budgetMoyen(d, 2000)).reduce((a, b) => a + b)).toBe(2000);
  });
  it('explique tout l’écart, et concorde avec l’indice chaîné', () => {
    const r = calculer(d, { ...budgetMoyen(d, 2000), carburant: 400, loyer: 0 })!;
    expect(r.effets.reduce((s, e) => s + e.effet, 0)).toBeCloseTo(r.inflation - r.officielle, 1);
    expect(r.inflation).toBeCloseTo(variation(indiceChaine(d, r.panier), unAnAvant(r.mois), r.mois), 8);
  });
  it('rend null pour un budget vide', () => expect(calculer(d, {})).toBeNull());
});
