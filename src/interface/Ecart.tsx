import type { EffetPoste, Resultat } from '../calcul/postes.ts';
import { auDixieme, part, tauxSigne } from './format.ts';

const NB = 6;

/** Les postes qui éloignent le plus la personne de l'inflation officielle. */
export function Ecart({ resultat }: { resultat: Resultat }) {
  const principaux = resultat.effets
    .filter((e) => auDixieme(e.effet) !== 0)
    .sort((a, b) => Math.abs(b.effet) - Math.abs(a.effet))
    .slice(0, NB)
    .sort((a, b) => b.effet - a.effet);
  if (!principaux.length) {
    return <p className="ecart-vide">Aucun poste ne vous éloigne nettement de la moyenne : vos dépenses se répartissent comme celles du ménage moyen, ou leurs effets sont très faibles.</p>;
  }
  const max = Math.max(...principaux.map((e) => Math.abs(e.effet)));
  return (
    <div className="ecart">
      <h2>Pourquoi cet écart</h2>
      <p>Effet de chaque poste sur la différence entre votre inflation et celle de l’Insee, en points.</p>
      <ul>
        {principaux.map((e) => (
          <li key={e.poste.id}>
            <div className="ligne">
              <span className="nom">{e.poste.nom}</span>
              <span className="valeur">{tauxSigne(e.effet)}</span>
            </div>
            <div className="barre" aria-hidden="true">
              <i className={e.effet > 0 ? 'hausse' : 'baisse'} style={{ width: `${(50 * Math.abs(e.effet)) / max}%` }} />
            </div>
            <p>{explication(e)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function explication({ part: vous, partInsee, hausse }: EffetPoste): string {
  const place = `${part(vous)} de vos dépenses, ${part(partInsee)} en moyenne.`;
  if (hausse === null) return `Vous n’y dépensez rien, contre ${part(partInsee)} en moyenne.`;
  const h = auDixieme(hausse);
  return `${place} ${h === 0 ? 'Prix stables' : `Prix : ${tauxSigne(hausse)}\u00A0%`} sur un\u00A0an.`;
}
