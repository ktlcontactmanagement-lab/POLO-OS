/**
 * Polo 9N vue de dessus (avant à gauche), pour les états des ouvrants.
 * Longueur 3 897 mm × largeur 1 650 mm (dimensions publiées) ; découpe des vitrages et
 * des portes ESTIMÉE, cohérente avec la vue de profil (PoloSide).
 *
 * Orientation : avant à gauche ⇒ le côté GAUCHE du véhicule (conducteur en France) est en BAS.
 */

export type OpeningId = 'frontLeft' | 'frontRight' | 'rearLeft' | 'rearRight' | 'tailgate';
export type OpeningState = 'open' | 'closed' | 'unknown';

export interface PoloTopProps {
  /** États par ouvrant. Absent ⇒ ouvrant non représenté en état (source indisponible). */
  states?: Partial<Record<OpeningId, OpeningState>>;
  /** Toute la vue est atténuée quand aucune source d'état n'existe. */
  unavailable?: boolean;
  /** 3 portes (la Polo de l'utilisateur, confirmé le 15/12/2026 ; valeur par défaut) ou 5 portes. */
  doors?: 3 | 5;
  class?: string;
  style?: Record<string, string | number>;
}

const HALF_W = 825;
const L = 3897;

/** Repère du dessin (mm), exporté pour placer les légendes en HTML. */
export const TOP_VIEWBOX = { x: -200, y: -1500, w: 4700, h: 3000 } as const;
// Charnières et longueurs de portes (mm, estimées).
const FRONT_DOOR = { hinge: 1176, end: 2150 };
const REAR_DOOR = { hinge: 2158, end: 2990 };
const FRONT_DOOR_3P = { hinge: 1176, end: 2560 };

/** Ouvrants présents selon la carrosserie. */
export const OPENINGS: Record<3 | 5, readonly OpeningId[]> = {
  3: ['frontRight', 'frontLeft', 'tailgate'],
  5: ['frontRight', 'rearRight', 'frontLeft', 'rearLeft', 'tailgate'],
};

/** Point d'ancrage d'un ouvrant (milieu de l'arête extérieure, mm). */
export function openingAnchor(id: OpeningId, doors: 3 | 5 = 3): { x: number; y: number } {
  if (id === 'tailgate') return { x: 3890, y: 0 };
  const side = id === 'frontRight' || id === 'rearRight' ? -1 : 1;
  const d = doors === 3 ? FRONT_DOOR_3P : id === 'frontRight' || id === 'frontLeft' ? FRONT_DOOR : REAR_DOOR;
  return { x: (d.hinge + d.end) / 2, y: side * HALF_W };
}

const OUTLINE = [
  `M 150 ${-HALF_W + 40}`,
  `C 60 ${-HALF_W + 120} 10 -420 4 0`,
  `C 10 420 60 ${HALF_W - 120} 150 ${HALF_W - 40}`,
  `C 220 ${HALF_W} 300 ${HALF_W} 420 ${HALF_W}`,
  `L 3560 ${HALF_W}`,
  `C 3740 ${HALF_W} 3850 ${HALF_W - 40} 3880 ${HALF_W - 160}`,
  `C 3900 300 3900 -300 3880 ${-HALF_W + 160}`,
  `C 3850 ${-HALF_W + 40} 3740 ${-HALF_W} 3560 ${-HALF_W}`,
  `L 420 ${-HALF_W}`,
  `C 300 ${-HALF_W} 220 ${-HALF_W} 150 ${-HALF_W + 40}`,
  'Z',
].join(' ');

function doorLine(hinge: number, end: number, side: 1 | -1, open: boolean): string {
  const y = side * HALF_W;
  if (!open) return `M ${hinge} ${y} L ${end} ${y}`;
  const len = end - hinge;
  // Angle d'ouverture illustratif : 30°, réduit pour la longue porte des 3 portes afin de rester dans le cadre.
  const a = Math.min((30 * Math.PI) / 180, Math.asin(560 / len));
  return `M ${hinge} ${y} L ${hinge + Math.cos(a) * len} ${y + side * Math.sin(a) * len}`;
}

function stroke(state: OpeningState | undefined) {
  switch (state) {
    case 'open':
      return { stroke: 'var(--c-copper-light)', width: 46, dash: undefined, opacity: 1 };
    case 'unknown':
      return { stroke: 'var(--c-text-tertiary)', width: 26, dash: '70 60', opacity: 1 };
    case 'closed':
      return { stroke: '#56606B', width: 30, dash: undefined, opacity: 1 };
    default:
      return { stroke: '#2B323B', width: 24, dash: undefined, opacity: 0.8 };
  }
}

function Door({ id, hinge, end, side, state }: { id: OpeningId; hinge: number; end: number; side: 1 | -1; state?: OpeningState }) {
  const s = stroke(state);
  const open = state === 'open';
  return (
    <g data-opening={id} data-state={state ?? 'none'}>
      {open && <path d={doorLine(hinge, end, side, true)} stroke="var(--c-copper)" stroke-width={130} stroke-linecap="round" opacity={0.16} />}
      <path d={doorLine(hinge, end, side, open)} stroke={s.stroke} stroke-width={s.width} stroke-linecap="round" stroke-dasharray={s.dash} opacity={s.opacity} class="polo-door" />
      {state === 'unknown' && (
        <text x={(hinge + end) / 2} y={side * (HALF_W + 190) + 60} text-anchor="middle" font-size="200" fill="var(--c-text-tertiary)" font-weight="500">
          ?
        </text>
      )}
    </g>
  );
}

export function PoloTop({ states = {}, unavailable = false, doors = 3, class: cls, style }: PoloTopProps) {
  const tg = states.tailgate;
  const tgStroke = stroke(tg);
  return (
    <svg viewBox={`${TOP_VIEWBOX.x} ${TOP_VIEWBOX.y} ${TOP_VIEWBOX.w} ${TOP_VIEWBOX.h}`} class={cls} style={style} role="img" aria-label="Polo 9N vue de dessus : états des ouvrants">
      <defs>
        <linearGradient id="top-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#1B2129" />
          <stop offset="0.5" stop-color="#262D36" />
          <stop offset="1" stop-color="#1B2129" />
        </linearGradient>
        <linearGradient id="top-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#0B0E12" />
          <stop offset="1" stop-color="#141A21" />
        </linearGradient>
      </defs>
      <g opacity={unavailable ? 0.45 : 1}>
        {/* ombre portée */}
        <ellipse cx={L / 2} cy="0" rx="2150" ry="1050" fill="#000" opacity="0.35" />
        <path d={OUTLINE} fill="url(#top-body)" stroke="#3A424C" stroke-width="14" />
        {/* capot */}
        <path d={`M 300 -640 C 700 -690 1000 -700 1150 -700 L 1150 700 C 1000 700 700 690 300 640 C 200 300 200 -300 300 -640 Z`} fill="none" stroke="#323A44" stroke-width="10" />
        {/* pare-brise */}
        <path d="M 1150 -700 L 1770 -650 L 1770 650 L 1150 700 Z" fill="url(#top-glass)" stroke="#06080B" stroke-width="10" />
        {/* pavillon */}
        <rect x="1790" y="-640" width="1590" height="1280" rx="120" fill="#20262E" stroke="#2D343D" stroke-width="10" />
        <path d="M 1900 -520 L 3260 -520 M 1900 520 L 3260 520" stroke="#2A313A" stroke-width="8" />
        {/* lunette arrière */}
        <path d="M 3400 -620 L 3700 -560 L 3700 560 L 3400 620 Z" fill="url(#top-glass)" stroke="#06080B" stroke-width="10" />
        {/* rétroviseurs */}
        <path d={`M 1190 ${-HALF_W} L 1230 ${-HALF_W - 150} L 1360 ${-HALF_W - 150} L 1350 ${-HALF_W} Z`} fill="#1C2229" stroke="#3A424C" stroke-width="10" />
        <path d={`M 1190 ${HALF_W} L 1230 ${HALF_W + 150} L 1360 ${HALF_W + 150} L 1350 ${HALF_W} Z`} fill="#1C2229" stroke="#3A424C" stroke-width="10" />
        {/* feux arrière (repères) */}
        <path d={`M 3800 -760 L 3870 -600`} stroke="#5B2420" stroke-width="40" stroke-linecap="round" />
        <path d={`M 3800 760 L 3870 600`} stroke="#5B2420" stroke-width="40" stroke-linecap="round" />
        {/* phares (repères) */}
        <path d={`M 110 -640 L 260 -760`} stroke="#56606B" stroke-width="40" stroke-linecap="round" />
        <path d={`M 110 640 L 260 760`} stroke="#56606B" stroke-width="40" stroke-linecap="round" />

        {/* ouvrants */}
        {!unavailable && (
          <g fill="none">
            {doors === 5 ? (
              <>
                <Door id="frontRight" {...FRONT_DOOR} side={-1} state={states.frontRight} />
                <Door id="rearRight" {...REAR_DOOR} side={-1} state={states.rearRight} />
                <Door id="frontLeft" {...FRONT_DOOR} side={1} state={states.frontLeft} />
                <Door id="rearLeft" {...REAR_DOOR} side={1} state={states.rearLeft} />
              </>
            ) : (
              <>
                <Door id="frontRight" {...FRONT_DOOR_3P} side={-1} state={states.frontRight} />
                <Door id="frontLeft" {...FRONT_DOOR_3P} side={1} state={states.frontLeft} />
              </>
            )}
            <g data-opening="tailgate" data-state={tg ?? 'none'}>
              {tg === 'open' ? (
                <>
                  <rect x="3880" y="-600" width="420" height="1200" rx="60" fill="var(--c-copper)" opacity="0.14" />
                  <rect x="3880" y="-600" width="420" height="1200" rx="60" stroke="var(--c-copper-light)" stroke-width="30" />
                </>
              ) : (
                <path d="M 3884 -560 C 3900 -200 3900 200 3884 560" stroke={tgStroke.stroke} stroke-width={tgStroke.width} stroke-dasharray={tgStroke.dash} stroke-linecap="round" />
              )}
            </g>
          </g>
        )}
      </g>
    </svg>
  );
}
