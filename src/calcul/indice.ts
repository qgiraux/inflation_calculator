import { ENSEMBLE, moisDepuisRang, parent, rangMois, type DonneesIPC } from '../donnees/types.ts';

/** Part ou montant par code COICOP. Seules les proportions comptent. */
export type Panier = Map<string, number>;

export interface Point {
  mois: string;
  valeur: number;
}

/** Indice d'un poste, ou de son plus proche parent si l'un des deux mois manque. */
function evolution(d: DonneesIPC, code: string, de: number, a: number): number {
  for (let c: string | null = code; c; c = parent(c)) {
    const avant = d.postes[c]?.indices[de];
    const apres = d.postes[c]?.indices[a];
    if (avant && apres) return apres / avant;
  }
  throw new Error(`Aucun indice pour ${code}`);
}

/** Refuse un panier vide, négatif, inconnu, ou qui compte deux fois une dépense. */
export function verifierPanier(d: DonneesIPC, panier: Panier): number {
  let total = 0;
  for (const [code, part] of panier) {
    if (!d.postes[code]) throw new Error(`Poste inconnu : ${code}`);
    if (!Number.isFinite(part) || part < 0) throw new Error(`Montant invalide pour ${code}`);
    for (let p = parent(code); p; p = parent(p)) {
      if (panier.has(p)) throw new Error(`${code} est déjà compris dans ${p}`);
    }
    total += part;
  }
  if (total <= 0) throw new Error('Le panier est vide.');
  return total;
}

/** Panier officiel de l'Insee pour une année, à un niveau de détail donné (1 à 4). */
export function panierInsee(d: DonneesIPC, annee: number, niveau = 1): Panier {
  const i = annee - d.premiereAnnee;
  const panier: Panier = new Map();
  for (const [code, poste] of Object.entries(d.postes)) {
    const poids = poste.poids[i];
    if (code !== ENSEMBLE && code.split('.').length === niveau && poids) panier.set(code, poids);
  }
  return panier;
}

/**
 * Indice de prix chaîné, selon la méthode de l'Insee : chaque année, les parts
 * du panier s'appliquent à l'évolution des prix depuis décembre précédent, et
 * les années sont raccordées en décembre. Base 100 au premier décembre connu.
 *
 * `panier` est fixe, ou une fonction qui donne celui de chaque année.
 */
export function indiceChaine(d: DonneesIPC, panier: Panier | ((annee: number) => Panier)): Point[] {
  const debut = rangMois(d.premierMois);
  const fin = rangMois(d.dernierMois);
  const premierDecembre = debut + (11 - (debut % 12));
  if (premierDecembre >= fin) throw new Error("Il faut au moins un mois après un mois de décembre.");

  const points: Point[] = [{ mois: moisDepuisRang(premierDecembre), valeur: 100 }];
  let valeurDecembre = 100;
  for (let dec = premierDecembre; dec < fin; dec += 12) {
    const p = typeof panier === 'function' ? panier(Math.floor(dec / 12) + 1) : panier;
    const total = verifierPanier(d, p);
    for (let m = dec + 1; m <= Math.min(dec + 12, fin); m++) {
      let somme = 0;
      for (const [code, part] of p) if (part) somme += part * evolution(d, code, dec - debut, m - debut);
      points.push({ mois: moisDepuisRang(m), valeur: (valeurDecembre * somme) / total });
    }
    valeurDecembre = points.at(-1)!.valeur;
  }
  return points;
}

/** Indice officiel publié par l'Insee, ramené à la même base que `indiceChaine`. */
export function indiceOfficiel(d: DonneesIPC): Point[] {
  const debut = rangMois(d.premierMois);
  const depart = 11 - (debut % 12);
  const serie = d.postes[ENSEMBLE]!.indices;
  return serie.slice(depart).map((v, i) => ({
    mois: moisDepuisRang(debut + depart + i),
    valeur: (100 * v!) / serie[depart]!,
  }));
}

/** Évolution en % entre deux mois. */
export function variation(points: Point[], de: string, a: string): number {
  const trouver = (mois: string) => {
    const point = points.find((p) => p.mois === mois);
    if (!point) throw new Error(`Mois hors de la série : ${mois}`);
    return point.valeur;
  };
  return (trouver(a) / trouver(de) - 1) * 100;
}

/** Même mois, un an plus tôt. */
export function unAnAvant(mois: string): string {
  return moisDepuisRang(rangMois(mois) - 12);
}

/**
 * Contribution de chaque poste, en points de %, à l'inflation sur un an. La
 * somme des contributions est exactement l'inflation sur un an du panier.
 */
export function contributions(
  d: DonneesIPC, panier: Panier | ((annee: number) => Panier), mois = d.dernierMois,
): Map<string, number> {
  const points = new Map(indiceChaine(d, panier).map((p) => [p.mois, p.valeur]));
  const debut = rangMois(d.premierMois);
  const valeur = (rang: number) => {
    const v = points.get(moisDepuisRang(rang));
    if (v === undefined) throw new Error(`Mois hors de la série : ${moisDepuisRang(rang)}`);
    return v;
  };
  const m = rangMois(mois);
  const avant = m - 12;
  const dec = m - (m % 12) - 1;
  const base = valeur(avant);

  const res = new Map<string, number>();
  // Un maillon : la période [de, a], calculée à partir du décembre `ref`.
  const ajouter = (ref: number, de: number, a: number) => {
    if (de === a) return;
    const p = typeof panier === 'function' ? panier(Math.floor(ref / 12) + 1) : panier;
    const total = verifierPanier(d, p);
    for (const [code, part] of p) {
      const hausse = evolution(d, code, ref - debut, a - debut) - evolution(d, code, ref - debut, de - debut);
      res.set(code, (res.get(code) ?? 0) + (100 * (part / total) * hausse * valeur(ref)) / base);
    }
  };
  if (avant < dec) ajouter(dec - 12, avant, dec);
  ajouter(dec, Math.max(dec, avant), m);
  return res;
}
