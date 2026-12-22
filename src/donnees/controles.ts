import { indiceChaine, indiceOfficiel, panierInsee } from '../calcul/indice.ts';
import { ENSEMBLE, rangMois, type DonneesIPC } from './types.ts';

/** Écart maximal, en points d'indice, entre notre calcul et l'indice publié. */
export function ecartMaximal(d: DonneesIPC, niveau = 1): number {
  const officiel = indiceOfficiel(d);
  return Math.max(...indiceChaine(d, (annee) => panierInsee(d, annee, niveau))
    .map((p, i) => Math.abs(p.valeur - officiel[i]!.valeur)));
}

/** Lève une erreur si les données semblent incomplètes ou incohérentes. */
export function controler(d: DonneesIPC, precedentes?: Pick<DonneesIPC, 'dernierMois'>): void {
  const exiger = (ok: boolean, message: string) => {
    if (!ok) throw new Error(`Contrôle échoué : ${message}`);
  };
  const codes = Object.keys(d.postes);
  exiger(codes.length >= 400, `seulement ${codes.length} postes`);
  exiger(codes.filter((c) => c !== ENSEMBLE && !c.includes('.')).length === 13, 'il faut 13 grandes catégories');
  exiger(d.postes[ENSEMBLE]!.indices.every((v) => v !== null), "trou dans l'indice d'ensemble");

  const nbAnnees = d.postes[ENSEMBLE]!.poids.length;
  for (let a = d.premiereAnnee; a < d.premiereAnnee + nbAnnees; a++) {
    const somme = [...panierInsee(d, a).values()].reduce((x, y) => x + y, 0);
    exiger(Math.abs(somme - 10000) <= 10, `les poids ${a} totalisent ${somme}, pas 10 000`);
  }
  if (precedentes) {
    exiger(rangMois(d.dernierMois) >= rangMois(precedentes.dernierMois),
      `données plus anciennes (${d.dernierMois}) que les actuelles (${precedentes.dernierMois})`);
  }
  const ecart = ecartMaximal(d);
  exiger(ecart < 0.05, `écart de ${ecart.toFixed(3)} point avec l'indice officiel`);
}
