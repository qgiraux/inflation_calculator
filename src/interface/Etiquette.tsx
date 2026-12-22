import type { Resultat } from '../calcul/postes.ts';
import { auDixieme, euros, mois as nomMois, taux } from './format.ts';

/** Le résultat, présenté comme une étiquette de prix de rayon. */
export function Etiquette({ resultat, modifie, mois }: {
  resultat: Resultat | null; modifie: boolean; mois: string;
}) {
  if (!resultat) {
    return (
      <div className="etiquette" id="resultat">
        <p className="libelle">Indiquez au moins une dépense pour voir votre inflation.</p>
      </div>
    );
  }
  const { inflation, officielle, total } = resultat;
  const affiche = modifie ? inflation : officielle;
  const [unites, decimales] = taux(affiche).split(',');
  const ecart = auDixieme(inflation) - auDixieme(officielle);
  // Ce que le même panier coûtait un an plus tôt, au prix de l'époque.
  const surcout = total - total / (1 + affiche / 100);

  return (
    <div className="etiquette" id="resultat">
      <p className="libelle">
        {modifie ? 'Votre inflation' : 'Inflation moyenne en France'}
        <span>sur un an, {nomMois(mois)}</span>
      </p>
      <p className="prix" aria-label={`${taux(affiche)} %`} aria-live="polite">
        <span aria-hidden="true" className="unites">{unites}</span>
        <span aria-hidden="true" className="droite"><span>%</span><span>,{decimales}</span></span>
      </p>
      <p className="unitaire">
        {modifie
          ? <>{Math.abs(ecart) < 0.05
              ? <b>Comme l’inflation officielle</b>
              : <b>{taux(Math.abs(ecart))} {Math.abs(ecart) < 1.95 ? 'point' : 'points'} de {ecart > 0 ? 'plus' : 'moins'} que l’Insee</b>}
            <span>Insee : {taux(officielle)} %</span></>
          : <b>Modifiez les montants pour obtenir la vôtre</b>}
        <span>
          {Math.abs(surcout) < 0.5
            ? `Vos ${euros(total)} par mois coûtaient autant il y a un\u00A0an`
            : `Pour ${euros(total)} par mois : ${euros(Math.abs(surcout))} de ${surcout > 0 ? 'plus' : 'moins'} qu’il y a un\u00A0an`}
        </span>
      </p>
    </div>
  );
}
