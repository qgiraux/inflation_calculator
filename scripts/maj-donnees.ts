/**
 * Télécharge l'IPC de l'Insee, le contrôle, et écrit les JSON lus par le site.
 *   npm run donnees                      depuis l'API (sans clé)
 *   npm run donnees -- chemin/ipc.zip    depuis un fichier local
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync, unzipSync, strFromU8 } from 'fflate';
import { controler, ecartMaximal } from '../src/donnees/controles.ts';
import { convertir, depuis } from '../src/donnees/insee.ts';
import type { DonneesIPC } from '../src/donnees/types.ts';

const URL_INSEE = 'https://api.insee.fr/melodi/file/DS_IPC_PRINC/DS_IPC_PRINC_CSV_FR';
const dossier = fileURLToPath(new URL('../public/data/', import.meta.url));

async function telecharger(): Promise<Uint8Array> {
  for (let essai = 1; ; essai++) {
    try {
      const rep = await fetch(URL_INSEE, { signal: AbortSignal.timeout(120_000) });
      if (!rep.ok) throw new Error(`Réponse ${rep.status} de l'Insee`);
      return new Uint8Array(await rep.arrayBuffer());
    } catch (erreur) {
      if (essai === 3) throw erreur;
      console.warn(`Essai ${essai} échoué, nouvelle tentative…`, erreur);
      await new Promise((r) => setTimeout(r, essai * 10_000));
    }
  }
}

const local = process.argv[2];
const zip = local ? new Uint8Array(readFileSync(local)) : await telecharger();

const fichiers = unzipSync(zip, {
  filter: (f) => /_(data|metadata)\.csv$/.test(f.name),
});
const lire = (suffixe: string) => {
  const nom = Object.keys(fichiers).find((n) => n.endsWith(suffixe));
  if (!nom) throw new Error(`Fichier ${suffixe} absent de l'archive Insee`);
  return strFromU8(fichiers[nom]!);
};
const misAJour = dateArchive(zip);

const donnees = convertir(lire('_data.csv'), lire('_metadata.csv'), misAJour);
const complet = `${dossier}ipc-complet.json`;
const precedentes = existsSync(complet)
  ? (JSON.parse(readFileSync(complet, 'utf8')) as DonneesIPC)
  : undefined;
controler(donnees, precedentes);

// Deux années pleines avant l'année en cours : assez pour toute inflation sur un an.
const recent = depuis(donnees, Number(donnees.dernierMois.slice(0, 4)) - 2);
for (const [nom, contenu] of [['ipc-recent.json', recent], ['ipc-complet.json', donnees]] as const) {
  const json = JSON.stringify(contenu);
  writeFileSync(dossier + nom, json + '\n');
  console.log(`${nom} : ${Math.round(json.length / 1024)} Ko, ${Math.round(gzipSync(new TextEncoder().encode(json)).length / 1024)} Ko compressé`);
}
console.log(`${Object.keys(donnees.postes).length} postes, ${donnees.premierMois} à ${donnees.dernierMois}, fichier Insee du ${misAJour}`);
console.log(`Écart maximal avec l'indice officiel : ${ecartMaximal(donnees).toFixed(3)} point`);

/** Date de modification du premier fichier, lue dans l'en-tête ZIP (format DOS). */
function dateArchive(octets: Uint8Array): string {
  const v = new DataView(octets.buffer, octets.byteOffset).getUint16(12, true);
  return `${1980 + (v >> 9)}-${String((v >> 5) & 15).padStart(2, '0')}-${String(v & 31).padStart(2, '0')}`;
}
