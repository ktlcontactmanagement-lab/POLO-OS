import { PoloTop, OPENINGS, openingAnchor, TOP_VIEWBOX, type OpeningId, type OpeningState } from '../car/PoloTop';
import { Icon } from '../ui/icons';
import { Metric } from '../ui/parts';
import { useMockup } from '../model';

/** La Polo de l'utilisateur est une 3 portes (donnée utilisateur, 15/12/2026). */
const DOORS = 3;
const CAR_W = 560;
const CAR_H = (CAR_W * TOP_VIEWBOX.h) / TOP_VIEWBOX.w;
const px = (id: OpeningId) => {
  const a = openingAnchor(id, DOORS);
  return {
    x: ((a.x - TOP_VIEWBOX.x) / TOP_VIEWBOX.w) * CAR_W,
    y: ((a.y - TOP_VIEWBOX.y) / TOP_VIEWBOX.h) * CAR_H,
  };
};

const LABELS: Record<OpeningId, string> =
  DOORS === 3
    ? { frontRight: 'Porte droite', frontLeft: 'Porte gauche', rearRight: '', rearLeft: '', tailgate: 'Hayon' }
    : { frontRight: 'Avant droite', rearRight: 'Arrière droite', frontLeft: 'Avant gauche', rearLeft: 'Arrière gauche', tailgate: 'Hayon' };
const STATE_TEXT: Record<OpeningState, { f: string; m: string }> = {
  open: { f: 'Ouverte', m: 'Ouvert' },
  closed: { f: 'Fermée', m: 'Fermé' },
  unknown: { f: 'Inconnu', m: 'Inconnu' },
};

/** Scénario de simulation : une porte ouverte, un hayon d'état inconnu (pour montrer les 3 états). */
const SIM_ALL: Record<OpeningId, OpeningState> = {
  frontRight: 'open',
  rearRight: 'closed',
  frontLeft: 'closed',
  rearLeft: 'closed',
  tailgate: 'unknown',
};
const SIM_STATES: Partial<Record<OpeningId, OpeningState>> = Object.fromEntries(OPENINGS[DOORS].map((id) => [id, SIM_ALL[id]]));

function Callout({ id, state }: { id: OpeningId; state: OpeningState }) {
  const p = px(id);
  const side = id === 'tailgate' ? 'right' : openingAnchor(id, DOORS).y < 0 ? 'top' : 'bottom';
  const text = id === 'tailgate' ? STATE_TEXT[state].m : STATE_TEXT[state].f;
  // Légendes du côté droit au-dessus du dessin (au-delà d'une porte ouverte), filet jusqu'à l'arête.
  const label =
    side === 'top'
      ? { left: `${p.x}px`, bottom: `${CAR_H + 6}px` }
      : side === 'bottom'
        ? { left: `${p.x}px`, top: `${p.y + 22}px` }
        : { left: `${p.x + 46}px`, top: `${p.y}px` };
  const leader =
    side === 'top'
      ? { left: `${p.x}px`, top: '-6px', width: '1px', height: `${p.y - 4}px` }
      : side === 'bottom'
        ? { left: `${p.x}px`, top: `${p.y + 8}px`, width: '1px', height: '10px' }
        : { left: `${p.x + 8}px`, top: `${p.y}px`, width: '30px', height: '1px' };
  return (
    <>
      <span class="leader" style={leader} />
      <div class={`callout callout--${side} callout--${state}`} style={label}>
        <span class="callout__state">{text}</span>
        <span class="callout__where">{LABELS[id]}</span>
      </div>
    </>
  );
}

function Legend() {
  const items: Array<[string, string]> = [
    ['open', 'Ouvert'],
    ['closed', 'Fermé'],
    ['unknown', 'Inconnu'],
    ['none', 'Indisponible'],
    ['sim', 'Simulé'],
  ];
  return (
    <ul class="legend">
      {items.map(([k, label]) => (
        <li key={k}>
          <span class={`legend__glyph legend__glyph--${k}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}

/**
 * Véhicule. La vue de dessus ne dépend d'aucune source : elle reçoit des états.
 * Sans source réelle (cas actuel), elle est atténuée et l'écran explique pourquoi.
 */
export function Vehicle() {
  const { scenario, go } = useMockup();
  const sim = scenario === 'sim';
  return (
    <div class="vehicle">
      <section class="vehicle__plan">
        <div class="vehicle__car" style={{ width: `${CAR_W}px`, height: `${CAR_H}px` }}>
          <PoloTop doors={DOORS} states={sim ? SIM_STATES : {}} unavailable={!sim} style={{ width: '100%', height: '100%' }} />
          {sim && OPENINGS[DOORS].map((id) => <Callout key={id} id={id} state={SIM_ALL[id]} />)}
          {!sim && (
            <div class="vehicle__na">
              <div class="vehicle__na-title">États des ouvrants indisponibles</div>
              <div class="caption">Aucune source ne fournit ces informations pour l’instant.</div>
            </div>
          )}
        </div>
        <Legend />
      </section>
      <aside class="vehicle__side">
        <div class="overline">Ouvrants · source</div>
        <div class="vehicle__src">{sim ? 'Simulation' : 'Indisponible'}</div>
        <p class="vehicle__text">
          {sim
            ? 'États générés par le simulateur pour valider l’affichage. Aucune donnée mesurée.'
            : 'L’OBD-II standard ne transmet pas l’état des portes ni du hayon. Une source possible (boîtier CAN de l’autoradio, module confort) reste à vérifier sur le véhicule.'}
        </p>
        <div class="vehicle__metrics">
          {sim ? (
            <>
              <Metric size="sm" label="Témoin moteur" value="Éteint" />
              <Metric size="sm" label="Codes défaut" value="0" />
            </>
          ) : (
            <>
              <Metric size="sm" label="Témoin moteur" state="unavailable" note="OBD non connecté" />
              <Metric size="sm" label="Codes défaut" state="unavailable" note="OBD non connecté" />
            </>
          )}
        </div>
        <div class="vehicle__links">
          <button class="link-row" onClick={() => go('diagnostic')}>
            <Icon name="diag" size={20} />
            Diagnostic
            <Icon name="chevron" size={18} class="link-row__chev" />
          </button>
          <button class="link-row" onClick={() => go('trips')}>
            <Icon name="trips" size={20} />
            Trajets
            <Icon name="chevron" size={18} class="link-row__chev" />
          </button>
        </div>
      </aside>
    </div>
  );
}
