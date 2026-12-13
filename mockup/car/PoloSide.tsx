/**
 * Volkswagen Polo 9N (2002–2005, 5 portes — HYPOTHÈSE à confirmer) — profil droit, avant à gauche.
 *
 * Dessin original construit en millimètres à partir des dimensions publiées :
 * longueur 3 897, hauteur 1 465, empattement 2 460 (docs/SOURCES.md).
 * Porte-à-faux avant/arrière, hauteur de caisse et position des vitrages sont ESTIMÉS
 * (aucune cote publiée trouvée) et devront être recalés sur une photo de profil du véhicule.
 * Aucun logo ni élément de marque n'est représenté.
 */

export const POLO = {
  length: 3897,
  height: 1465,
  wheelbase: 2460,
  /** Estimés. */
  frontAxle: 800,
  wheelRadius: 293, // 165/70 R14 (monte d'origine courante sur 1.2 — à vérifier)
} as const;

const REAR_AXLE = POLO.frontAxle + POLO.wheelbase; // 3260
const WHEEL_Y = POLO.height - POLO.wheelRadius; // 1172
const ARCH_R = 330;

/** Contour extérieur de la caisse (sans roues). */
export const BODY_PATH = [
  'M 110 1288',
  // bouclier avant, face haute et assez verticale
  'C 40 1270 8 1180 8 1060',
  'C 8 900 26 790 74 724',
  // capot court
  'C 380 662 800 612 1120 590',
  // pare-brise
  'C 1350 400 1560 170 1765 72',
  // pavillon haut
  'C 2150 12 2900 16 3400 70',
  // becquet
  'C 3448 76 3478 96 3490 126',
  // lunette arrière inclinée
  'C 3570 270 3660 420 3720 520',
  // hayon bas
  'C 3790 640 3848 760 3866 880',
  // bouclier arrière
  'C 3902 1000 3906 1200 3858 1290',
  `L ${REAR_AXLE + ARCH_R} 1296`,
  `A ${ARCH_R} ${ARCH_R} 0 0 0 ${REAR_AXLE - ARCH_R} 1296`,
  `L ${POLO.frontAxle + ARCH_R} 1296`,
  `A ${ARCH_R} ${ARCH_R} 0 0 0 ${POLO.frontAxle - ARCH_R} 1296`,
  'Z',
].join(' ');

/** Surface vitrée latérale (ceinture ≈ 900 mm du sol, légèrement montante vers l'arrière). */
export const GLASS_PATH = [
  'M 1214 584',
  'C 1400 420 1600 225 1800 128',
  'C 2150 84 2850 88 3160 124',
  'C 3260 160 3340 360 3392 520',
  'L 1214 584',
  'Z',
].join(' ');

/** Lignes d'ouvrants : portes avant/arrière, hayon. */
export const OPENING_LINES = {
  frontDoor: 'M 1176 596 C 1166 800 1166 1060 1176 1286 M 2150 112 L 2158 1292',
  rearDoor: 'M 2958 104 C 2992 300 3000 470 3004 620 C 3008 760 3004 900 2992 1002',
  tailgate: 'M 3478 112 C 3500 118 3516 126 3528 140 M 3866 886 C 3830 904 3790 912 3748 912',
} as const;

function Wheel({ cx }: { cx: number }) {
  const r = POLO.wheelRadius;
  const spokes = Array.from({ length: 5 }, (_, i) => (i * 72 * Math.PI) / 180);
  return (
    <g>
      <circle cx={cx} cy={WHEEL_Y} r={r} fill="#07090C" />
      <circle cx={cx} cy={WHEEL_Y} r={r - 18} fill="none" stroke="#161B21" stroke-width="10" />
      <circle cx={cx} cy={WHEEL_Y} r={186} fill="url(#polo-rim)" />
      {spokes.map((a) => (
        <path
          key={a}
          d={`M ${cx} ${WHEEL_Y} L ${cx + Math.cos(a - 0.2) * 176} ${WHEEL_Y + Math.sin(a - 0.2) * 176} A 176 176 0 0 1 ${cx + Math.cos(a + 0.2) * 176} ${WHEEL_Y + Math.sin(a + 0.2) * 176} Z`}
          fill="#0B0E12"
          opacity="0.85"
        />
      ))}
      <circle cx={cx} cy={WHEEL_Y} r={186} fill="none" stroke="#3A424D" stroke-width="5" />
      <circle cx={cx} cy={WHEEL_Y} r={44} fill="#1A2028" stroke="#4A535E" stroke-width="4" />
    </g>
  );
}

export interface PoloSideProps {
  /** `render` : carrosserie teintée ; `line` : tracé seul (animation de démarrage). */
  mode?: 'render' | 'line';
  /** Filet de lumière cuivre sur le pavillon et le capot. */
  rimLight?: boolean;
  /** Teinte de carrosserie (inconnue : graphite neutre par défaut). */
  bodyTone?: 'graphite' | 'silver';
  /** Bande de reflet balayant la carrosserie (animation de démarrage, classe `polo-sweep`). */
  sweep?: boolean;
  idPrefix?: string;
  class?: string;
  style?: Record<string, string | number>;
}

export function PoloSide({ mode = 'render', rimLight = true, bodyTone = 'graphite', sweep = false, idPrefix = 'polo', class: cls, style }: PoloSideProps) {
  const id = (n: string) => `${idPrefix}-${n}`;
  const tone =
    bodyTone === 'silver'
      ? { top: '#8D96A1', mid: '#4C545E', low: '#1A1F26' }
      : { top: '#58626E', mid: '#2B323B', low: '#11151A' };
  return (
    <svg viewBox="-60 -60 4020 1600" class={cls} style={style} role="img" aria-label="Volkswagen Polo 9N, vue de profil (illustration provisoire)">
      <defs>
        <linearGradient id={id('body')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={tone.top} />
          <stop offset="0.42" stop-color={tone.mid} />
          <stop offset="0.43" stop-color={tone.mid} stop-opacity="0.92" />
          <stop offset="1" stop-color={tone.low} />
        </linearGradient>
        <linearGradient id={id('shoulder')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#FFFFFF" stop-opacity="0" />
          <stop offset="0.35" stop-color="#FFFFFF" stop-opacity="0.10" />
          <stop offset="0.7" stop-color="#D69A70" stop-opacity="0.16" />
          <stop offset="1" stop-color="#FFFFFF" stop-opacity="0" />
        </linearGradient>
        <linearGradient id={id('glass')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#1B222B" />
          <stop offset="0.55" stop-color="#0A0D11" />
          <stop offset="1" stop-color="#11161C" />
        </linearGradient>
        <linearGradient id={id('rim-light')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#D69A70" stop-opacity="0" />
          <stop offset="0.3" stop-color="#D69A70" stop-opacity="0.9" />
          <stop offset="0.75" stop-color="#B8734B" stop-opacity="0.7" />
          <stop offset="1" stop-color="#B8734B" stop-opacity="0" />
        </linearGradient>
        <linearGradient id={id('sweep')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#FFF4EA" stop-opacity="0" />
          <stop offset="0.5" stop-color="#FFE6D2" stop-opacity="0.28" />
          <stop offset="1" stop-color="#FFF4EA" stop-opacity="0" />
        </linearGradient>
        <radialGradient id="polo-rim" cx="0.45" cy="0.4" r="0.7">
          <stop offset="0" stop-color="#58616C" />
          <stop offset="1" stop-color="#262C34" />
        </radialGradient>
        <clipPath id={id('clip')}>
          <path d={BODY_PATH} />
        </clipPath>
      </defs>

      {mode === 'render' ? (
        <g>
          <path d={BODY_PATH} fill={`url(#${id('body')})`} />
          {/* reflet d'épaule le long de la ligne de ceinture */}
          <g clip-path={`url(#${id('clip')})`}>
            <rect x="0" y="586" width="3900" height="140" fill={`url(#${id('shoulder')})`} />
            {/* baguette latérale de protection */}
            <path d="M 1186 912 L 2990 900 L 2990 934 L 1186 946 Z" fill="#0A0D11" opacity="0.7" />
            {/* bas de caisse plus sombre */}
            <rect x="0" y="1180" width="3900" height="140" fill="#06080B" opacity="0.55" />
            {/* reflet bas de caisse */}
            <rect x="0" y="1150" width="3900" height="6" fill="#FFFFFF" opacity="0.05" />
            {sweep && <rect class="polo-sweep" x="-900" y="-100" width="700" height="1700" fill={`url(#${id('sweep')})`} />}
          </g>
          <path d={GLASS_PATH} fill={`url(#${id('glass')})`} />
          {/* montant central */}
          <path d="M 2116 100 L 2184 100 L 2190 572 L 2122 575 Z" fill="#0C0F13" />
          <path d="M 2924 100 L 2962 102 L 3004 548 L 2968 550 Z" fill="#0C0F13" />
          {/* lignes d'ouvrants */}
          <g fill="none" stroke="#06080B" stroke-width="7" stroke-linecap="round" opacity="0.9">
            <path d={OPENING_LINES.frontDoor} />
            <path d={OPENING_LINES.rearDoor} />
            <path d={OPENING_LINES.tailgate} />
          </g>
          {/* poignées */}
          <rect x="1840" y="650" width="170" height="34" rx="17" fill="#0A0D11" />
          <rect x="2700" y="640" width="160" height="34" rx="17" fill="#0A0D11" />
          {/* rétroviseur */}
          <path d="M 1176 600 C 1186 532 1256 518 1326 530 C 1356 550 1356 612 1326 640 L 1194 646 Z" fill="#1C2229" stroke="#06080B" stroke-width="6" />
          {/* projecteur avant (doubles optiques rondes sous une glace commune, vues de côté) */}
          <path d="M 70 726 C 190 690 330 668 476 656 C 496 704 484 772 440 808 C 300 816 150 816 40 808 C 36 776 46 748 70 726 Z" fill="#0D1116" stroke="#3B444F" stroke-width="5" />
          <circle cx="330" cy="740" r="50" fill="#141A21" stroke="#66707B" stroke-width="5" />
          <circle cx="330" cy="740" r="20" fill="#2A323C" />
          <circle cx="168" cy="752" r="36" fill="#141A21" stroke="#56606B" stroke-width="5" />
          {/* entrée d'air basse du bouclier */}
          <path d="M 16 980 C 60 972 150 970 230 974 L 236 1040 C 150 1046 70 1046 22 1040 Z" fill="#07090C" opacity="0.85" />
          {/* feu arrière vertical */}
          <path d="M 3640 360 C 3700 450 3780 600 3846 780 L 3836 846 C 3790 840 3756 826 3740 806 C 3716 680 3680 520 3640 360 Z" fill="#3A1714" stroke="#5B2420" stroke-width="5" />
          {/* contour fin */}
          <path d={BODY_PATH} fill="none" stroke="#3A424C" stroke-width="5" />
          {rimLight && (
            <path
              d="M 74 724 C 380 662 800 612 1120 590 C 1350 400 1560 170 1765 72 C 2150 12 2900 16 3400 70"
              fill="none"
              stroke={`url(#${id('rim-light')})`}
              stroke-width="9"
              stroke-linecap="round"
            />
          )}
          <Wheel cx={POLO.frontAxle} />
          <Wheel cx={REAR_AXLE} />
        </g>
      ) : (
        <g fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
          <path d={BODY_PATH} pathLength={1} class="polo-trace" />
          <path d={GLASS_PATH} pathLength={1} class="polo-trace polo-trace--late" />
          <circle cx={POLO.frontAxle} cy={WHEEL_Y} r={POLO.wheelRadius} pathLength={1} class="polo-trace polo-trace--late" />
          <circle cx={REAR_AXLE} cy={WHEEL_Y} r={POLO.wheelRadius} pathLength={1} class="polo-trace polo-trace--late" />
        </g>
      )}
    </svg>
  );
}
