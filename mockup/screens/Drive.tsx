import { Icon } from '../ui/icons';
import { Metric, SpeedScale } from '../ui/parts';
import { sample, useMockup } from '../model';

/**
 * Conduite. La vitesse domine (chiffres 200 px, unité séparée), échelle graduée en dessous,
 * provenance et fraîcheur sur une seule ligne. Colonne droite : données secondaires
 * et accès Waze (bouton principal cuivre, 76 px).
 */
export function Drive() {
  const { scenario, launch } = useMockup();
  const sim = scenario === 'sim';
  return (
    <div class="drive">
      <section class="drive__main">
        <div class="overline">Vitesse</div>
        <div class="drive__speed">
          <span class="drive__value num">{sample.speed}</span>
          <span class="drive__unit">km/h</span>
        </div>
        <SpeedScale value={sample.speed} />
        <div class="drive__source">
          <span class={`source-dot ${sim ? 'source-dot--sim' : ''}`} />
          {sim ? 'Vitesse simulée' : `GPS de l’autoradio · ${sample.gpsAccuracy}`}
          <span class="drive__age num">il y a 0,3 s</span>
        </div>
      </section>
      <aside class="drive__side">
        {sim ? (
          <>
            <Metric label="Régime" value={sample.rpm} unit="tr/min" />
            <Metric label="Liquide de refroidissement" value={sample.coolant} unit="°C" />
          </>
        ) : (
          <>
            <Metric label="Régime" state="unavailable" note="OBD non connecté" />
            <Metric label="Liquide de refroidissement" state="unavailable" note="OBD non connecté" />
          </>
        )}
        <Metric label="Trajet" value={sample.trip.km} unit="km" extra={`${sample.trip.min} min`} />
        <button class="btn btn--primary btn--lg drive__waze" onClick={() => launch('waze')}>
          <Icon name="nav" size={26} />
          Ouvrir Waze
        </button>
      </aside>
    </div>
  );
}
