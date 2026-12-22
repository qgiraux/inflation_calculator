const nombre = (min: number, max: number) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: min, maximumFractionDigits: max });
const dixieme = nombre(1, 1);
const entier = nombre(0, 0);

/** Arrondi au dixième, sans « −0 ». */
export const auDixieme = (v: number) => Math.round(v * 10) / 10 + 0;
export const taux = (v: number) => dixieme.format(auDixieme(v)).replace('-', '−');
export const tauxSigne = (v: number) => (auDixieme(v) > 0 ? '+' : '') + taux(v);
export const euros = (v: number) => `${entier.format(Math.round(v) + 0).replace('-', '−')}\u00A0€`;
export const part = (v: number) => {
  const p = v * 100;
  return p > 0 && p < 1 ? 'moins de 1\u00A0%' : `${entier.format(p)}\u00A0%`;
};
export const mois = (m: string, court = false) =>
  new Date(`${m}-15T12:00:00Z`).toLocaleDateString('fr-FR',
    { month: court ? 'short' : 'long', year: 'numeric', timeZone: 'UTC' });

/** Lit « 1 250,50 » ; undefined si vide, null si illisible. */
export function lireMontant(texte: string): number | null | undefined {
  const t = texte.replace(/[\s€]/g, '').replace(',', '.');
  if (!t) return undefined;
  return /^(\d+\.?\d*|\.\d+)$/.test(t) && Number(t) <= 1e6 ? Number(t) : null;
}
