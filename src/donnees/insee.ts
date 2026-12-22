import { ENSEMBLE, moisDepuisRang, rangMois, type DonneesIPC } from './types.ts';

/** Lit une ligne CSV Insee : séparateur ";", guillemets facultatifs. */
function champs(ligne: string): string[] {
  const res: string[] = [];
  let champ = '';
  let entreGuillemets = false;
  for (let i = 0; i < ligne.length; i++) {
    const c = ligne[i]!;
    if (c === '"') {
      if (entreGuillemets && ligne[i + 1] === '"') {
        champ += '"';
        i++;
      } else entreGuillemets = !entreGuillemets;
    } else if (c === ';' && !entreGuillemets) {
      res.push(champ);
      champ = '';
    } else champ += c;
  }
  res.push(champ);
  return res;
}

function* lignes(csv: string, requises: string[]): Generator<Record<string, string>> {
  const [entete, ...corps] = csv.replace(/^\uFEFF/, '').split(/\r?\n/);
  const colonnes = champs(entete ?? '');
  for (const nom of requises) {
    if (!colonnes.includes(nom)) throw new Error(`Colonne absente du fichier Insee : ${nom}`);
  }
  for (const ligne of corps) {
    if (!ligne) continue;
    const valeurs = champs(ligne);
    yield Object.fromEntries(colonnes.map((c, i) => [c, valeurs[i] ?? '']));
  }
}

/**
 * Convertit les CSV du jeu DS_IPC_PRINC. On garde la France entière, l'ensemble
 * des ménages, les séries brutes, et les seuls postes qui ont un indice : au
 * niveau le plus fin, l'Insee ne publie que des poids.
 */
export function convertir(csvDonnees: string, csvLibelles: string, misAJour: string): DonneesIPC {
  const noms = new Map<string, string>();
  for (const l of lignes(csvLibelles, ['COD_VAR', 'COD_MOD', 'LIB_MOD'])) {
    // Les libellés finissent par le type de bien : (ND), (SD), (D) ou (S).
    if (l.COD_VAR === 'COICOP_2018') noms.set(l.COD_MOD!, l.LIB_MOD!.replace(/\s*\((ND|SD|D|S)\)$/, ''));
  }

  const indices = new Map<string, Map<number, number>>();
  const poids = new Map<string, Map<number, number>>();
  const requises = ['IDX_TYPE', 'IND_TYPE', 'PRODUCT_GROUP', 'COICOP_2018', 'SEASONAL_ADJUST', 'GEO',
    'TPH_CPI', 'FREQ', 'BASE_PER', 'TIME_PERIOD', 'OBS_VALUE'];
  for (const l of lignes(csvDonnees, requises)) {
    if (l.GEO !== 'F' || l.TPH_CPI !== '_T' || l.SEASONAL_ADJUST !== 'N' || l.IDX_TYPE !== 'CPI') continue;
    if (l.PRODUCT_GROUP !== '_Z' || l.COICOP_2018 === '_Z' || l.OBS_VALUE === '') continue;
    const estIndice = l.IND_TYPE === 'IX' && l.FREQ === 'M';
    if (!estIndice && l.IND_TYPE !== 'IW') continue;
    if (l.BASE_PER !== '2025') throw new Error(`Base inattendue : ${l.BASE_PER}. Le format Insee a changé.`);
    const valeur = Number(l.OBS_VALUE);
    if (!Number.isFinite(valeur)) throw new Error(`Valeur illisible : ${l.OBS_VALUE}`);
    const table = estIndice ? indices : poids;
    const code = l.COICOP_2018!;
    const periode = estIndice ? rangMois(l.TIME_PERIOD!) : Number(l.TIME_PERIOD);
    if (!table.has(code)) table.set(code, new Map());
    const serie = table.get(code)!;
    if (serie.has(periode)) throw new Error(`Doublon : ${code}, ${l.TIME_PERIOD}`);
    serie.set(periode, valeur);
  }

  const ensemble = indices.get(ENSEMBLE);
  if (!ensemble) throw new Error("L'indice d'ensemble est absent.");
  const debut = Math.min(...ensemble.keys());
  const fin = Math.max(...ensemble.keys());
  const premiereAnnee = Math.floor(debut / 12);
  const nbAnnees = Math.floor(fin / 12) - premiereAnnee + 1;

  const postes: DonneesIPC['postes'] = {};
  for (const code of [...indices.keys()].sort()) {
    postes[code] = {
      nom: code === ENSEMBLE ? 'Ensemble' : (noms.get(code) ?? code),
      indices: Array.from({ length: fin - debut + 1 }, (_, i) => indices.get(code)!.get(debut + i) ?? null),
      poids: Array.from({ length: nbAnnees }, (_, i) => poids.get(code)?.get(premiereAnnee + i) ?? null),
    };
  }
  return {
    source: 'Insee, indice des prix à la consommation (DS_IPC_PRINC)',
    licence: 'Licence Ouverte 2.0',
    misAJour,
    premierMois: moisDepuisRang(debut),
    dernierMois: moisDepuisRang(fin),
    premiereAnnee,
    postes,
  };
}

/** Version légère : garde les données à partir de janvier de l'année donnée. */
export function depuis(donnees: DonneesIPC, annee: number): DonneesIPC {
  const mois = rangMois(`${annee}-01`) - rangMois(donnees.premierMois);
  const annees = annee - donnees.premiereAnnee;
  if (mois <= 0) return donnees;
  return {
    ...donnees,
    premierMois: `${annee}-01`,
    premiereAnnee: annee,
    postes: Object.fromEntries(Object.entries(donnees.postes).map(([code, p]) => [
      code, { nom: p.nom, indices: p.indices.slice(mois), poids: p.poids.slice(annees) },
    ])),
  };
}
