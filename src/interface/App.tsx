import { useEffect, useMemo, useState } from 'react';
import { budgetMoyen, calculer, POSTES, repartir, type Budget } from '../calcul/postes.ts';
import type { DonneesIPC } from '../donnees/types.ts';
import { Ecart } from './Ecart.tsx';
import { Etiquette } from './Etiquette.tsx';
import { Formulaire, type Saisies } from './Formulaire.tsx';
import { euros, lireMontant, mois, taux } from './format.ts';
import { Historique } from './Historique.tsx';

const CLE = 'mon-inflation-v1';
const BUDGET_DEPART = 2000;

const enSaisies = (b: Budget): Saisies =>
  Object.fromEntries(Object.entries(b).map(([k, v]) => [k, String(v)]));

function relire(): Saisies | null {
  try {
    const s: unknown = JSON.parse(localStorage.getItem(CLE) ?? 'null');
    if (!s || typeof s !== 'object') return null;
    return Object.fromEntries(Object.entries(s).filter((e): e is [string, string] => typeof e[1] === 'string'));
  } catch {
    return null;
  }
}

export async function charger(nom: string): Promise<DonneesIPC> {
  const rep = await fetch(`${import.meta.env.BASE_URL}data/${nom}`);
  if (!rep.ok) throw new Error(`Réponse ${rep.status}`);
  return rep.json() as Promise<DonneesIPC>;
}

export function App() {
  const [donnees, setDonnees] = useState<DonneesIPC | null>(null);
  const [echec, setEchec] = useState(false);
  // null tant que la personne n'a rien modifié : on montre alors le budget moyen.
  const [saisies, setSaisies] = useState<Saisies | null>(relire);

  const lancer = () => {
    setEchec(false);
    charger('ipc-recent.json').then(setDonnees, () => setEchec(true));
  };
  useEffect(lancer, []);
  useEffect(() => {
    try {
      if (saisies) localStorage.setItem(CLE, JSON.stringify(saisies));
      else localStorage.removeItem(CLE);
    } catch { /* stockage indisponible : la page marche sans */ }
  }, [saisies]);

  if (echec) {
    return (
      <main className="attente">
        <p>Les données de l’Insee n’ont pas pu être chargées. Vérifiez votre connexion.</p>
        <button className="bouton" onClick={lancer}>Réessayer</button>
      </main>
    );
  }
  if (!donnees) return <main className="attente"><p>Chargement des données de l’Insee…</p></main>;
  return <Page donnees={donnees} saisies={saisies} setSaisies={setSaisies} />;
}

function Page({ donnees, saisies, setSaisies }: {
  donnees: DonneesIPC;
  saisies: Saisies | null;
  setSaisies: (s: Saisies | null) => void;
}) {
  const depart = useMemo(() => enSaisies(budgetMoyen(donnees, BUDGET_DEPART)), [donnees]);
  const valeurs = saisies ?? depart;
  const budget = useMemo(() => {
    const b: Budget = {};
    for (const [cle, texte] of Object.entries(valeurs)) {
      const montant = lireMontant(texte);
      if (montant != null) b[cle] = montant;
    }
    return b;
  }, [valeurs]);
  const resultat = useMemo(() => calculer(donnees, budget), [donnees, budget]);
  const modifie = saisies !== null;

  return (
    <>
      <header className="tete">
        <h1>Mon inflation</h1>
        <p>L’Insee mesure la hausse des prix pour un ménage moyen. Indiquez vos dépenses pour connaître la vôtre.</p>
      </header>

      <main className="page">
        <section className="resultat" aria-label="Résultat">
          <Etiquette resultat={resultat} modifie={modifie} mois={donnees.dernierMois} />
          {resultat && modifie && <Ecart resultat={resultat} />}
        </section>

        <Formulaire
          donnees={donnees}
          valeurs={valeurs}
          budget={budget}
          total={resultat?.total ?? 0}
          modifie={modifie}
          changer={(cle, texte) => {
            const suite = { ...valeurs, [cle]: texte };
            // Un détail vidé redevient « réparti automatiquement ».
            if (!texte && !POSTES.some((p) => p.id === cle)) delete suite[cle];
            setSaisies(suite);
          }}
          moyenne={(montant) => setSaisies(montant === BUDGET_DEPART ? null : enSaisies(budgetMoyen(donnees, montant)))}
          vider={() => setSaisies(Object.fromEntries(POSTES.map((p) => [p.id, ''])))}
        />

        {resultat && <Historique recent={donnees} panier={resultat.panier} modifie={modifie} />}

        <section className="methode">
          <h2>Ce que ce chiffre mesure, et ce qu’il ne mesure pas</h2>
          <ul>
            <li>Il combine votre répartition de dépenses avec les hausses de prix nationales. Il ne connaît pas les prix de vos magasins.</li>
            <li>Les remboursements de crédit immobilier, les impôts et l’épargne n’en font pas partie, comme dans l’indice de l’Insee.</li>
            <li>Pour les années passées, il suppose que vous répartissiez vos dépenses comme aujourd’hui.</li>
          </ul>
          <p>
            Source : <a href="https://www.data.gouv.fr/datasets/indice-des-prix-a-la-consommation-jeu-de-donnees-principal">Insee, indice des prix à la consommation</a>,
            Licence Ouverte 2.0. Données jusqu’en {mois(donnees.dernierMois)}, fichier du{' '}
            {new Date(`${donnees.misAJour}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.
            {' '}<a href="https://github.com/qgiraux/inflation_calculator">Code source</a>.
          </p>
          <p>
            Vos montants restent dans ce navigateur. Ils ne sont envoyés nulle part. Seules les visites
            sont comptées, avec <a href="https://www.goatcounter.com/">GoatCounter</a>, sans cookie.
          </p>
          {resultat && modifie && !import.meta.env.VITE_APERCU && (
            <button className="bouton discret" onClick={() => exporter(donnees, budget, resultat.effets)}>
              Télécharger mes résultats (CSV)
            </button>
          )}
        </section>
      </main>

      {resultat && (
        <a className="rappel" href="#resultat">
          <span>{modifie ? <>Vous <b>{taux(resultat.inflation)} %</b></> : 'Votre inflation'}</span>
          <span>Insee <b>{taux(resultat.officielle)} %</b></span>
          <span>{euros(resultat.total)}</span>
        </a>
      )}
    </>
  );
}

function exporter(d: DonneesIPC, budget: Budget, effets: NonNullable<ReturnType<typeof calculer>>['effets']) {
  const n = (v: number) => v.toFixed(2).replace('.', ',');
  const lignes = effets.map((e) => {
    const montant = [...repartir(d, e.poste, budget).parts.values()].reduce((a, b) => a + b, 0);
    return [`"${e.poste.nom}"`, n(montant), n(e.part * 100), n(e.partInsee * 100), e.hausse === null ? '' : n(e.hausse), n(e.effet)].join(';');
  });
  const csv = ['Poste;Montant mensuel (€);Votre part (%);Part Insee (%);Hausse sur un an (%);Effet sur l’écart (points)', ...lignes].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  const lien = Object.assign(document.createElement('a'), { href: url, download: `mon-inflation-${d.dernierMois}.csv` });
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
