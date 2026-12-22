/** Un poste de la nomenclature COICOP 2018, ex. "01.1.1.1" (Riz). */
export interface Poste {
  nom: string;
  /** Indice mensuel, base 100 en 2025. Une valeur par mois, null si non publié. */
  indices: (number | null)[];
  /** Poids dans le panier Insee, pour 10 000. Une valeur par année, null si absent. */
  poids: (number | null)[];
}

export interface DonneesIPC {
  source: string;
  licence: string;
  /** Date du fichier Insee, AAAA-MM-JJ. */
  misAJour: string;
  /** Mois consécutifs, AAAA-MM. */
  premierMois: string;
  dernierMois: string;
  premiereAnnee: number;
  /** Le code "00" est l'ensemble de la consommation. */
  postes: Record<string, Poste>;
}

export const ENSEMBLE = '00';

/** Parent d'un code : "01.1.1" → "01.1", "01" → "00", "00" → null. */
export function parent(code: string): string | null {
  if (code === ENSEMBLE) return null;
  const point = code.lastIndexOf('.');
  return point < 0 ? ENSEMBLE : code.slice(0, point);
}

/** Nombre de mois depuis l'an 0, pour compter des écarts. */
export function rangMois(mois: string): number {
  const [annee, m] = mois.split('-').map(Number);
  return annee! * 12 + m! - 1;
}

export function moisDepuisRang(rang: number): string {
  return `${Math.floor(rang / 12)}-${String((rang % 12) + 1).padStart(2, '0')}`;
}
