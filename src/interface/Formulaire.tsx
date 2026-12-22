import { useState } from 'react';
import { RUBRIQUES, repartir, type Budget, type PosteBudget } from '../calcul/postes.ts';
import type { DonneesIPC } from '../donnees/types.ts';
import { euros, lireMontant } from './format.ts';

export type Saisies = Record<string, string>;

interface Commun {
  donnees: DonneesIPC;
  valeurs: Saisies;
  budget: Budget;
  changer: (cle: string, texte: string) => void;
}

export function Formulaire({ total, modifie, moyenne, vider, ...commun }: Commun & {
  total: number;
  modifie: boolean;
  moyenne: (montant: number) => void;
  vider: () => void;
}) {
  const [texte, setTexte] = useState('2000');
  const montant = lireMontant(texte);
  return (
    <section className="formulaire" aria-labelledby="titre-depenses">
      <h2 id="titre-depenses">Vos dépenses par mois</h2>
      <p className="intro">
        {modifie
          ? 'Mettez 0 là où vous ne dépensez rien.'
          : 'Les montants affichés sont ceux d’un ménage moyen. Remplacez-les par les vôtres.'}
      </p>

      {RUBRIQUES.map((r) => (
        <fieldset key={r.nom}>
          <legend>{r.nom}</legend>
          {r.postes.map((p) => <Ligne key={p.id} poste={p} {...commun} />)}
        </fieldset>
      ))}

      <p className="total"><span>Total par mois</span><b>{euros(total)}</b></p>

      <form className="depart" onSubmit={(e) => { e.preventDefault(); if (montant) moyenne(montant); }}>
        <label htmlFor="budget-moyen">Repartir d’un ménage moyen qui dépense</label>
        <span className="champ">
          <input id="budget-moyen" inputMode="decimal" autoComplete="off" value={texte} onChange={(e) => setTexte(e.target.value)} />
          <span aria-hidden="true">€</span>
        </span>
        <button className="bouton" disabled={!montant}>Remplir</button>
        <button className="bouton discret" type="button" onClick={vider}>Tout vider</button>
      </form>
    </section>
  );
}

function Ligne({ poste, donnees, valeurs, budget, changer }: Commun & { poste: PosteBudget }) {
  const detaillable = poste.codes.length > 1;
  const [ouvert, setOuvert] = useState(() => poste.codes.some(([c]) => valeurs[c] !== undefined));
  const { parts, ecart } = repartir(donnees, poste, budget);
  const idAide = `${poste.id}-aide`;
  return (
    <div className="poste">
      <div className="rangee">
        <label htmlFor={poste.id}>{poste.nom}</label>
        {detaillable && (
          <button type="button" className="detail" aria-expanded={ouvert} aria-label={`Détailler ${poste.nom}`}
            onClick={() => setOuvert(!ouvert)}>{ouvert ? 'Fermer' : 'Détailler'}</button>
        )}
        <Montant id={poste.id} texte={valeurs[poste.id] ?? ''} changer={changer} decrit={poste.aide ? idAide : undefined} />
      </div>
      {poste.aide && <p className="aide" id={idAide}>{poste.aide}</p>}
      {detaillable && ouvert && (
        <div className="sous-postes">
          <p className="aide">Remplissez ce que vous connaissez. Le reste est réparti comme chez le ménage moyen.</p>
          {poste.codes.map(([code, nom]) => (
            <div className="rangee" key={code}>
              <label htmlFor={code}>{nom}</label>
              <Montant id={code} texte={valeurs[code] ?? ''} changer={changer}
                indice={String(Math.round(parts.get(code) ?? 0))} />
            </div>
          ))}
        </div>
      )}
      {ecart !== 0 && (
        <p className="alerte" role="status">
          {ecart < 0
            ? `Le détail dépasse le total de ${euros(-ecart)}.`
            : `Il manque ${euros(ecart)} dans le détail pour atteindre le total.`}{' '}
          <button type="button" onClick={() => changer(poste.id, String(Math.round(((budget[poste.id] ?? 0) - ecart) * 100) / 100).replace('.', ','))}>
            Ajuster le total
          </button>
        </p>
      )}
    </div>
  );
}

function Montant({ id, texte, changer, indice, decrit }: {
  id: string; texte: string; changer: Commun['changer']; indice?: string; decrit?: string | undefined;
}) {
  const invalide = lireMontant(texte) === null;
  return (
    <span className="champ" data-invalide={invalide || undefined}>
      <input id={id} inputMode="decimal" autoComplete="off" value={texte} placeholder={indice ?? '0'}
        aria-invalid={invalide} aria-describedby={decrit}
        onFocus={(e) => e.target.select()} onChange={(e) => changer(id, e.target.value)} />
      <span aria-hidden="true">€</span>
      {invalide && <span className="erreur" role="alert">Entrez un nombre, par exemple 45,50</span>}
    </span>
  );
}
