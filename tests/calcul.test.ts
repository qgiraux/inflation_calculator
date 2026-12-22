import { describe, expect, it } from 'vitest';
import { panierDepuisBudget } from '../src/calcul/budget.ts';
import { indiceChaine, variation } from '../src/calcul/indice.ts';
import type { DonneesIPC, Poste } from '../src/donnees/types.ts';

/** De décembre 2024 à décembre 2026 ; les prix sautent en janvier puis restent stables. */
const poste = (dec24: number | null, an25: number, an26: number, poids = 5000): Poste => ({
  nom: 'test',
  indices: [dec24, ...Array<number>(12).fill(an25), ...Array<number>(12).fill(an26)],
  poids: [poids, poids, poids],
});
const mini: DonneesIPC = {
  source: '', licence: '', misAJour: '', premierMois: '2024-12', dernierMois: '2026-12', premiereAnnee: 2024,
  postes: {
    '00': poste(100, 100, 100, 10000),
    '01': poste(100, 110, 110),
    '01.1': poste(100, 120, 120, 3000),
    '01.2': poste(null, 90, 180, 2000),
    '02': poste(200, 200, 100),
    '02.1': poste(200, 200, 100, 5000),
  },
};
const panier = (o: Record<string, number>) => new Map(Object.entries(o));

describe('indiceChaine', () => {
  it('chaîne les années en décembre avec des parts constantes', () => {
    const s = indiceChaine(mini, panier({ '01': 50, '02': 50 }));
    expect(s[0]).toEqual({ mois: '2024-12', valeur: 100 });
    expect(s[1]!.valeur).toBeCloseTo(105); // (1,10 + 1) / 2
    expect(s.at(-1)!.valeur).toBeCloseTo(78.75); // 105 × (1 + 0,5) / 2
    expect(variation(s, '2025-12', '2026-12')).toBeCloseTo(-25);
  });

  it('ne dépend que des proportions', () => {
    const a = indiceChaine(mini, panier({ '01': 1, '02': 3 }));
    const b = indiceChaine(mini, panier({ '01': 100, '02': 300 }));
    a.forEach((p, i) => expect(p.valeur).toBeCloseTo(b[i]!.valeur, 9));
  });

  it('prend l’indice du parent quand un poste n’existait pas encore', () => {
    const s = indiceChaine(mini, panier({ '01.2': 1 }));
    expect(s[1]!.valeur).toBeCloseTo(110);
    expect(s.at(-1)!.valeur).toBeCloseTo(220);
  });

  it('refuse un double compte, un poste inconnu et un panier vide', () => {
    expect(() => indiceChaine(mini, panier({ '01': 1, '01.1': 1 }))).toThrow('déjà compris');
    expect(() => indiceChaine(mini, panier({ '99': 1 }))).toThrow('inconnu');
    expect(() => indiceChaine(mini, new Map())).toThrow('vide');
    expect(() => indiceChaine(mini, panier({ '01': NaN }))).toThrow('invalide');
  });
});

describe('panierDepuisBudget', () => {
  it('garde un poste non détaillé tel quel', () => {
    expect(panierDepuisBudget(mini, panier({ '01': 500 }))).toEqual(panier({ '01': 500 }));
  });
  it('répartit le reste d’un poste détaillé en partie', () => {
    expect(panierDepuisBudget(mini, panier({ '01': 500, '01.1': 150 })))
      .toEqual(panier({ '01.1': 150, '01.2': 350 }));
  });
  it('descend plusieurs niveaux', () => {
    // Reste 70 € : 01.2 pèse 2000, 02 pèse 5000, 01.1 est déjà saisi.
    const p = panierDepuisBudget(mini, panier({ '00': 100, '01.1': 30 }));
    expect(p.get('01.1')).toBe(30);
    expect(p.get('01.2')).toBeCloseTo(20);
    expect(p.get('02')).toBeCloseTo(50);
    expect(p.size).toBe(3);
  });
  it('refuse un détail incohérent avec le total', () => {
    expect(() => panierDepuisBudget(mini, panier({ '01': 100, '01.1': 150 }))).toThrow('dépasse');
    expect(() => panierDepuisBudget(mini, panier({ '02': 100, '02.1': 50 }))).toThrow("n'atteint pas");
  });
});
