import type { DonneesIPC } from '../donnees/types.ts';
import { contributions, indiceOfficiel, panierInsee, unAnAvant, variation, type Panier } from './indice.ts';

/** Une ligne du formulaire. `codes` : les postes Insee qu'elle regroupe. */
export interface PosteBudget {
  id: string;
  nom: string;
  aide?: string;
  codes: [code: string, nom: string][];
}
export interface Rubrique {
  nom: string;
  postes: PosteBudget[];
}

/** Ensemble, ces codes couvrent toute la consommation, sans doublon (voir les tests). */
export const RUBRIQUES: Rubrique[] = [
  { nom: 'Logement', postes: [
    { id: 'loyer', nom: 'Loyer', aide: 'Mettez 0 si vous êtes propriétaire : le crédit immobilier n’entre pas dans l’indice. Le montant moyen mélange locataires et propriétaires.',
      codes: [['04.1', 'Loyer']] },
    { id: 'electricite', nom: 'Électricité', codes: [['04.5.1', 'Électricité']] },
    { id: 'chauffage', nom: 'Gaz, fioul et bois', codes: [
      ['04.5.2', 'Gaz'], ['04.5.3', 'Fioul'], ['04.5.4', 'Bois et granulés'], ['04.5.5', 'Chauffage urbain et autres']] },
    { id: 'charges', nom: 'Eau, ordures et charges', codes: [
      ['04.4.1', 'Eau'], ['04.4.2', 'Ordures ménagères'], ['04.4.3', 'Assainissement'], ['04.4.4', 'Charges et autres services']] },
    { id: 'travaux', nom: 'Travaux et bricolage', codes: [
      ['04.3', 'Entretien du logement'], ['05.5', 'Outillage et jardin']] },
    { id: 'equipement', nom: 'Meubles et électroménager', codes: [
      ['05.1', 'Meubles et tapis'], ['05.2', 'Linge de maison'], ['05.3', 'Électroménager'], ['05.4', 'Vaisselle et ustensiles']] },
  ] },
  { nom: 'Courses', postes: [
    { id: 'alimentation', nom: 'Alimentation', codes: [
      ['01.1.1', 'Pain, pâtes et céréales'], ['01.1.2', 'Viande'], ['01.1.3', 'Poisson'], ['01.1.4', 'Lait, fromage et œufs'],
      ['01.1.5', 'Huiles et beurre'], ['01.1.6', 'Fruits'], ['01.1.7', 'Légumes'], ['01.1.8', 'Sucre et desserts'],
      ['01.1.9', 'Plats préparés et autres'], ['01.2', 'Boissons sans alcool']] },
    { id: 'alcool', nom: 'Vin, bière et alcools', codes: [
      ['02.1.1', 'Spiritueux'], ['02.1.2', 'Vin'], ['02.1.3', 'Bière']] },
    { id: 'tabac', nom: 'Tabac', codes: [['02.3', 'Tabac']] },
    { id: 'hygiene', nom: 'Hygiène et entretien', codes: [
      ['05.6.1', 'Produits ménagers'], ['13.1.1', 'Rasoirs, sèche-cheveux'], ['13.1.2', 'Hygiène et beauté']] },
  ] },
  { nom: 'Transports', postes: [
    { id: 'carburant', nom: 'Carburant', codes: [['07.2.2', 'Carburant']] },
    { id: 'voiture', nom: 'Entretien, péages et parking', codes: [
      ['07.2.1', 'Pièces et pneus'], ['07.2.3', 'Garage'], ['07.2.4', 'Péages, parking et autres']] },
    { id: 'vehicule', nom: 'Achat de véhicule', aide: 'Pour un achat ponctuel, comptez le prix divisé par le nombre de mois d’usage.',
      codes: [['07.1.1', 'Voiture'], ['07.1.2', 'Moto et scooter'], ['07.1.3', 'Vélo']] },
    { id: 'train', nom: 'Train et transports en commun', codes: [
      ['07.3.1', 'Train'], ['07.3.2', 'Bus, car et taxi'], ['07.3.5', 'Abonnements combinés']] },
    { id: 'avion', nom: 'Avion et bateau', codes: [['07.3.3', 'Avion'], ['07.3.4', 'Bateau']] },
  ] },
  { nom: 'Santé et assurances', postes: [
    { id: 'sante', nom: 'Santé', aide: 'Ce qui reste à votre charge. Le montant moyen est plus élevé : il compte aussi ce qui est remboursé.', codes: [
      ['06.1', 'Médicaments et produits'], ['06.2', 'Consultations et dentiste'], ['06.3', 'Hôpital'], ['06.4', 'Analyses, imagerie, urgences']] },
    { id: 'mutuelle', nom: 'Mutuelle', codes: [['12.1.2', 'Mutuelle']] },
    { id: 'assurances', nom: 'Autres assurances', codes: [
      ['12.1.3', 'Habitation'], ['12.1.4', 'Véhicule'], ['12.1.1', 'Accidents et vie'], ['12.1.9', 'Autres']] },
    { id: 'banque', nom: 'Frais bancaires', codes: [['12.2', 'Frais bancaires']] },
  ] },
  { nom: 'Loisirs et quotidien', postes: [
    { id: 'telecom', nom: 'Téléphone, internet, abonnements', codes: [
      ['08.3.2', 'Forfait mobile'], ['08.3.3', 'Internet'], ['08.3.4', 'Offre groupée box et mobile'],
      ['08.3.1', 'Téléphone fixe'], ['08.3.9', 'Streaming et autres'], ['08.3.5', 'Réparation']] },
    { id: 'appareils', nom: 'Téléphones, ordinateurs, télés', codes: [['08.1', 'Appareils']] },
    { id: 'restaurant', nom: 'Restaurants et cantine', codes: [
      ['11.1.1', 'Restaurants et cafés'], ['11.1.2', 'Cantine']] },
    { id: 'vacances', nom: 'Hôtels et voyages organisés', codes: [
      ['11.2', 'Hôtels et locations'], ['09.8', 'Voyages organisés']] },
    { id: 'vetements', nom: 'Vêtements et chaussures', codes: [['03.1', 'Vêtements'], ['03.2', 'Chaussures']] },
    { id: 'loisirs', nom: 'Loisirs, sport et culture', codes: [
      ['09.4', 'Sorties, sport, jeux et vétérinaire'], ['09.2', 'Jeux et articles de sport'], ['09.3', 'Jardin et animaux'],
      ['09.6', 'Cinéma, concerts, musées'], ['09.7', 'Livres et presse'], ['09.1', 'Gros équipements de loisirs'],
      ['09.5', 'Instruments, disques, films']] },
    { id: 'coiffeur', nom: 'Coiffeur et soins', codes: [['13.1.3', 'Coiffeur et soins']] },
  ] },
  { nom: 'Famille et divers', postes: [
    { id: 'aide', nom: 'Garde d’enfants et aide à la personne', codes: [
      ['13.3', 'Crèche, aide à domicile, maison de retraite'], ['05.6.2', 'Ménage et services à domicile']] },
    { id: 'etudes', nom: 'Études et cours', codes: [['10', 'Études et cours']] },
    { id: 'divers', nom: 'Bijoux, bagages, services divers', codes: [
      ['13.2', 'Bijoux, bagages et accessoires'], ['13.9', 'Frais administratifs et autres services'], ['07.4', 'Courrier et déménagement']] },
  ] },
];

export const POSTES = RUBRIQUES.flatMap((r) => r.postes);
export const CODES = POSTES.flatMap((p) => p.codes.map(([code]) => code));

/** Montants par mois : la clé est l'id d'un poste, ou un code Insee pour le détail. */
export type Budget = Record<string, number>;

export const poids = (d: DonneesIPC, code: string, annee?: number) =>
  (annee === undefined ? d.postes[code]?.poids.at(-1) : d.postes[code]?.poids[annee - d.premiereAnnee]) ?? 0;

const somme = (valeurs: Iterable<number>) => [...valeurs].reduce((a, b) => a + b, 0);

/** Budget réparti comme le panier moyen de l'Insee, arrondi à l'euro. */
export function budgetMoyen(d: DonneesIPC, total: number): Budget {
  const budget: Budget = Object.fromEntries(POSTES.map((p) =>
    [p.id, Math.round((total * somme(p.codes.map(([c]) => poids(d, c)))) / 10000)]));
  // Les quelques euros d'arrondi vont au plus gros poste.
  const plusGros = Object.keys(budget).reduce((a, b) => (budget[b]! > budget[a]! ? b : a));
  budget[plusGros]! += total - somme(Object.values(budget));
  return budget;
}

/**
 * Répartit le montant d'un poste entre ses codes. Le détail peut être partiel :
 * le reste suit les poids de l'Insee. `ecart` vaut le montant impossible à
 * placer : négatif si le détail dépasse le total, positif s'il ne l'atteint pas.
 */
export function repartir(d: DonneesIPC, poste: PosteBudget, budget: Budget): { parts: Panier; ecart: number } {
  const montant = budget[poste.id] ?? 0;
  const saisis = poste.codes.filter(([c]) => budget[c] !== undefined);
  const libres = poste.codes.filter(([c]) => budget[c] === undefined);
  const reste = montant - somme(saisis.map(([c]) => budget[c]!));
  const poidsLibres = somme(libres.map(([c]) => poids(d, c)));
  const parts: Panier = new Map(saisis.map(([c]) => [c, budget[c]!]));
  const place = reste > 0 && poidsLibres > 0;
  for (const [c] of libres) parts.set(c, place ? (reste * poids(d, c)) / poidsLibres : 0);
  return { parts, ecart: place || Math.abs(reste) < 0.005 ? 0 : reste };
}

export interface EffetPoste {
  poste: PosteBudget;
  /** Part du poste dans vos dépenses et dans le panier moyen, de 0 à 1. */
  part: number;
  partInsee: number;
  /** Hausse des prix de ce poste sur un an, en %. null si vous n'y dépensez rien. */
  hausse: number | null;
  /** Ce que ce poste ajoute ou retire à votre écart avec l'Insee, en points. */
  effet: number;
}
export interface Resultat {
  mois: string;
  panier: Panier;
  total: number;
  inflation: number;
  officielle: number;
  effets: EffetPoste[];
}

export function panierDuBudget(d: DonneesIPC, budget: Budget): Panier {
  return new Map(POSTES.flatMap((p) => [...repartir(d, p, budget).parts]).filter(([, m]) => m > 0));
}

/** null si le budget est vide. */
export function calculer(d: DonneesIPC, budget: Budget): Resultat | null {
  const panier = panierDuBudget(d, budget);
  const total = somme(panier.values());
  if (!total) return null;
  const mois = d.dernierMois;
  const officielle = variation(indiceOfficiel(d), unAnAvant(mois), mois);
  const vous = contributions(d, panier, mois);
  const insee = contributions(d, (annee) => panierInseeDetaille(d, annee), mois);
  const annee = Number(mois.slice(0, 4));

  const effets = POSTES.map((poste): EffetPoste => {
    const codes = poste.codes.map(([c]) => c);
    const part = somme(codes.map((c) => panier.get(c) ?? 0)) / total;
    const partInsee = somme(codes.map((c) => poids(d, c, annee))) / 10000;
    const contribution = somme(codes.map((c) => vous.get(c) ?? 0));
    const contributionInsee = somme(codes.map((c) => insee.get(c) ?? 0));
    return {
      poste, part, partInsee,
      hausse: part ? contribution / part : null,
      // Dépenser plus dans un poste qui augmente moins que la moyenne fait
      // baisser votre inflation : on compare donc à l'inflation officielle.
      effet: contribution - contributionInsee - (part - partInsee) * officielle,
    };
  });
  return { mois, panier, total, inflation: somme(vous.values()), officielle, effets };
}

function panierInseeDetaille(d: DonneesIPC, annee: number): Panier {
  return new Map(CODES.map((c): [string, number] => [c, poids(d, c, annee)]).filter(([, p]) => p > 0));
}

/** Utilisé par les tests : poids total couvert, à comparer aux 10 000 de l'Insee. */
export const couverture = (d: DonneesIPC, annee: number) =>
  [somme(panierInseeDetaille(d, annee).values()), somme(panierInsee(d, annee).values())] as const;
