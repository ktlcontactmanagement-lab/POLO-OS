import { useState } from 'preact/hooks';
import { Icon } from '../ui/icons';
import { Metric } from '../ui/parts';
import { TRACE, TRIPS } from '../model';

/**
 * Trajets : liste à gauche, détail à droite. Fond de carte absent (hors ligne, pas de tuiles) :
 * tracé seul sur grille graphite. Un trajet issu de la simulation reste marqué comme tel
 * dans la liste (enregistrements de provenances différentes).
 */
export function Trips() {
  const [sel, setSel] = useState(TRIPS[0]!.id);
  const t = TRIPS.find((x) => x.id === sel) ?? TRIPS[0]!;
  const d = TRACE.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');
  const [sx, sy] = TRACE[0]!;
  const [ex, ey] = TRACE[TRACE.length - 1]!;
  return (
    <div class="trips">
      <ul class="trips__list">
        {TRIPS.map((x) => (
          <li key={x.id}>
            <button class="trip-row" aria-current={x.id === sel ? 'true' : undefined} onClick={() => setSel(x.id)}>
              <span class="trip-row__when">
                {x.day} · <span class="num">{x.start}</span>
                {x.simulated && <span class="trip-row__sim">Simulé</span>}
              </span>
              <span class="trip-row__what num">
                {x.km} km <span class="facts__dot">·</span> {x.min} min
              </span>
            </button>
          </li>
        ))}
      </ul>
      <section class="trips__detail">
        <div class="trips__head">
          <div>
            <div class="overline">
              {t.day} · <span class="num">{t.start} – {t.end}</span>
            </div>
            <div class="caption">Positions GPS stockées sur l’appareil uniquement</div>
          </div>
          <button class="btn btn--secondary btn--sm">
            <Icon name="export" size={20} />
            Exporter GPX
          </button>
        </div>
        <svg class="trips__map" viewBox="0 0 600 260" aria-label="Tracé du trajet (sans fond de carte)">
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="1" />
            </pattern>
            <linearGradient id="trace" x1="0" x2="1">
              <stop offset="0" stop-color="#754B35" />
              <stop offset="1" stop-color="#D69A70" />
            </linearGradient>
          </defs>
          <rect width="600" height="260" fill="url(#grid)" />
          <path d={d} fill="none" stroke="#B8734B" stroke-opacity="0.18" stroke-width="10" stroke-linejoin="round" stroke-linecap="round" />
          <path d={d} fill="none" stroke="url(#trace)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />
          <circle cx={sx} cy={sy} r="6" fill="#090B0F" stroke="#A8AFB8" stroke-width="2" />
          <circle cx={ex} cy={ey} r="7" fill="#D69A70" />
        </svg>
        <div class="trips__stats">
          <Metric size="sm" label="Distance" value={t.km} unit="km" />
          <Metric size="sm" label="Durée" value={t.min} unit="min" />
          <Metric size="sm" label="Moyenne" value={t.avg} unit="km/h" />
          <Metric size="sm" label="Maximum" value={t.max} unit="km/h" />
        </div>
      </section>
    </div>
  );
}
