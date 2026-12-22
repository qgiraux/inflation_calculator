import { useEffect, useMemo, useRef, useState } from 'react';
import { indiceChaine, indiceOfficiel, type Panier } from '../calcul/indice.ts';
import { moisDepuisRang, rangMois, type DonneesIPC } from '../donnees/types.ts';
import { charger } from './App.tsx';
import { mois, tauxSigne } from './format.ts';

const PERIODES = [
  { nom: '1 an', mois: 12 }, { nom: '5 ans', mois: 60 }, { nom: '10 ans', mois: 120 }, { nom: 'Depuis 1996', mois: Infinity },
] as const;

export function Historique({ recent, panier, modifie }: { recent: DonneesIPC; panier: Panier; modifie: boolean }) {
  const [choix, setChoix] = useState(0);
  const [complet, setComplet] = useState<DonneesIPC | null>(null);
  const [etat, setEtat] = useState<'pret' | 'charge' | 'echec'>('pret');

  const choisir = (i: number) => {
    if (i === 0 || complet) { setChoix(i); return; }
    setEtat('charge');
    charger('ipc-complet.json').then(
      (d) => { setComplet(d); setChoix(i); setEtat('pret'); }, () => setEtat('echec'));
  };

  const series = useMemo(() => {
    const d = choix === 0 ? recent : complet!;
    const vous = indiceChaine(d, panier);
    const insee = indiceOfficiel(d);
    const debut = Math.max(0, vous.length - 1 - PERIODES[choix]!.mois);
    const base = (s: typeof vous) => s.slice(debut).map((p) => (100 * p.valeur) / s[debut]!.valeur);
    return { mois: vous.slice(debut).map((p) => p.mois), vous: base(vous), insee: base(insee) };
  }, [choix, recent, complet, panier]);

  const hausse = (s: number[]) => s.at(-1)! - 100;
  return (
    <section className="historique">
      <h2>Depuis {mois(series.mois[0]!)}</h2>
      <p>
        {modifie && <>Vos prix : <b>{tauxSigne(hausse(series.vous))} %</b>. </>}
        Prix moyens en France : <b>{tauxSigne(hausse(series.insee))} %</b>.
      </p>
      <div className="periodes" role="group" aria-label="Période">
        {PERIODES.map((p, i) => (
          <button key={p.nom} type="button" aria-pressed={i === choix} onClick={() => choisir(i)}>{p.nom}</button>
        ))}
      </div>
      {etat === 'charge' && <p role="status">Chargement de l’historique…</p>}
      {etat === 'echec' && <p role="alert">L’historique n’a pas pu être chargé. Choisissez de nouveau une période pour réessayer.</p>}
      <Courbe {...series} modifie={modifie} />
      <Tableau {...series} modifie={modifie} />
    </section>
  );
}

interface Series { mois: string[]; vous: number[]; insee: number[]; modifie: boolean }

const H = 280;
const M = { haut: 12, droite: 12, bas: 28, gauche: 40 };

function graduations(min: number, max: number): number[] {
  const brut = (max - min) / 4;
  const pas = [0.5, 1, 2, 5, 10, 20, 25, 50, 100].find((p) => p >= brut) ?? 200;
  const res = [];
  for (let v = Math.floor(min / pas + 0.1) * pas; v < max + pas; v += pas) res.push(v);
  return res;
}

function Courbe({ mois: liste, vous, insee, modifie }: Series) {
  const cadre = useRef<HTMLDivElement>(null);
  const [L, setL] = useState(640);
  const [vise, setVise] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setL(Math.max(260, e!.contentRect.width)));
    ro.observe(cadre.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setVise(null), [liste.length]);

  const toutes = modifie ? [...vous, ...insee] : insee;
  const ys = graduations(Math.min(...toutes), Math.max(...toutes));
  const [bas, haut] = [ys[0]!, ys.at(-1)!];
  const n = liste.length - 1;
  const x = (i: number) => M.gauche + (i / n) * (L - M.gauche - M.droite);
  const y = (v: number) => M.haut + ((haut - v) / (haut - bas)) * (H - M.haut - M.bas);
  const trace = (s: number[]) => s.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');

  // Repères : chaque trimestre sur un an, sinon des janviers assez espacés.
  const debut = rangMois(liste[0]!);
  const anneesMax = Math.floor((L - 60) / 52);
  const pas = [1, 2, 5, 10].find((p) => n / 12 / p <= anneesMax) ?? 10;
  const reperes = n <= 12
    ? [0, 3, 6, 9, 12].filter((i) => i <= n)
    : liste.flatMap((_, i) => ((debut + i) % 12 === 0 && Math.floor((debut + i) / 12) % pas === 0 ? [i] : []));

  const viser = (clientX: number) => {
    const r = cadre.current!.getBoundingClientRect();
    const i = Math.round(((clientX - r.left - M.gauche) / (L - M.gauche - M.droite)) * n);
    setVise(Math.max(0, Math.min(n, i)));
  };
  return (
    <>
      <p className="legende">
        {modifie && <span><i className="vous" />Vous</span>}
        <span><i className="insee" />Insee</span>
        <span className="unite">Base 100 en {mois(liste[0]!)}</span>
      </p>
      <div className="courbe" ref={cadre} tabIndex={0} role="img"
        aria-label={`Évolution des prix, de ${mois(liste[0]!)} à ${mois(liste.at(-1)!)}. Les valeurs sont dans le tableau qui suit.`}
        onPointerMove={(e) => viser(e.clientX)} onPointerDown={(e) => viser(e.clientX)} onPointerLeave={() => setVise(null)}
        onBlur={() => setVise(null)}
        onKeyDown={(e) => {
          const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (d) { e.preventDefault(); setVise((v) => Math.max(0, Math.min(n, (v ?? n) + d))); }
        }}>
        <svg width={L} height={H} aria-hidden="true">
          {ys.map((v) => (
            <g key={v}>
              <line className={v === 100 ? 'base' : 'grille'} x1={M.gauche} x2={L - M.droite} y1={y(v)} y2={y(v)} />
              <text x={M.gauche - 8} y={y(v) + 4} textAnchor="end">{String(v).replace('.', ',')}</text>
            </g>
          ))}
          {reperes.map((i) => (
            <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === n ? 'end' : 'middle'}>
              {n <= 12 ? mois(liste[i]!, true) : liste[i]!.slice(0, 4)}
            </text>
          ))}
          <path className="insee" d={trace(insee)} />
          {modifie && <path className="vous" d={trace(vous)} />}
          {vise !== null && (
            <>
              <line className="viseur" x1={x(vise)} x2={x(vise)} y1={M.haut} y2={H - M.bas} />
              <circle className="insee" cx={x(vise)} cy={y(insee[vise]!)} r="4.5" />
              {modifie && <circle className="vous" cx={x(vise)} cy={y(vous[vise]!)} r="4.5" />}
            </>
          )}
        </svg>
        {vise !== null && (
          <div className="bulle" style={x(vise) > L / 2 ? { right: L - x(vise) + 12 } : { left: x(vise) + 12 }}>
            <b>{mois(liste[vise]!)}</b>
            {modifie && <span>Vous : {tauxSigne(vous[vise]! - 100)} %</span>}
            <span>Insee : {tauxSigne(insee[vise]! - 100)} %</span>
          </div>
        )}
      </div>
    </>
  );
}

/** Mêmes chiffres en tableau : par mois sur un an, sinon au même mois chaque année. */
function Tableau({ mois: liste, vous, insee, modifie }: Series) {
  const n = liste.length - 1;
  const pas = n <= 12 ? 1 : 12;
  const lignes = liste.map((_, i) => i).filter((i) => (n - i) % pas === 0 && i > 0).reverse();
  return (
    <details>
      <summary>Voir les chiffres</summary>
      <table>
        <caption>Hausse des prix depuis {mois(moisDepuisRang(rangMois(liste[0]!)))}</caption>
        <thead><tr><th scope="col">Mois</th>{modifie && <th scope="col">Vous</th>}<th scope="col">Insee</th></tr></thead>
        <tbody>
          {lignes.map((i) => (
            <tr key={i}>
              <th scope="row">{mois(liste[i]!)}</th>
              {modifie && <td>{tauxSigne(vous[i]! - 100)} %</td>}
              <td>{tauxSigne(insee[i]! - 100)} %</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
