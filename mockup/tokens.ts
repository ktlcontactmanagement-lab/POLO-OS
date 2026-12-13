/**
 * Jetons « Dynamic Premium / Copper Edition » — version maquette.
 * Valeurs initiales du brief, complétées et vérifiées en contraste (docs/design/DESIGN_SYSTEM.md).
 * À ajuster après essai sur l'écran réel de l'autoradio.
 */

export const color = {
  background: '#090B0F',
  surface: '#12161C',
  surfaceElevated: '#191F27',
  border: '#2B323B',
  hairline: 'rgba(255, 255, 255, 0.06)',
  copper: '#B8734B',
  copperLight: '#D69A70',
  copperMuted: '#754B35',
  textPrimary: '#F2F3F5',
  textSecondary: '#A8AFB8',
  textTertiary: '#7D858F',
  success: '#5DBE8A',
  warning: '#E3B341',
  error: '#EC5F55',
  /** Bleu fonctionnel secondaire : informations neutres uniquement. */
  info: '#8DB4D9',
  /** Réservé à l'indicateur de simulation (jamais décoratif). */
  simulated: '#A994E8',
  textOnCopper: '#090B0F',
} as const;

export const font = {
  family: '"Inter Variable", "Inter", system-ui, "Segoe UI", Roboto, sans-serif',
} as const;

/** Échelle typographique (px à 1024 × 600). */
export const type = {
  hero: { size: 200, weight: 200, tracking: -0.05 },
  display: { size: 96, weight: 250, tracking: -0.035 },
  metric: { size: 40, weight: 300, tracking: -0.02 },
  title: { size: 26, weight: 500, tracking: -0.01 },
  body: { size: 18, weight: 400, tracking: 0 },
  label: { size: 15, weight: 500, tracking: 0 },
  caption: { size: 13.5, weight: 400, tracking: 0.005 },
  overline: { size: 12, weight: 600, tracking: 0.14 },
} as const;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 } as const;
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;
export const touch = { min: 64, primary: 76 } as const;
export const layout = { width: 1024, height: 600, statusBar: 44, dock: 84, margin: 40 } as const;
export const motion = {
  fast: 140,
  base: 220,
  slow: 360,
  ease: 'cubic-bezier(0.2, 0, 0, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
} as const;

export function tokensCss(): string {
  const v: string[] = [];
  for (const [k, val] of Object.entries(color)) v.push(`--c-${k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}: ${val};`);
  v.push(`--font: ${font.family};`);
  for (const [k, t] of Object.entries(type)) {
    v.push(`--t-${k}-size: ${t.size}px;`, `--t-${k}-weight: ${t.weight};`, `--t-${k}-tracking: ${t.tracking}em;`);
  }
  for (const [k, val] of Object.entries(space)) v.push(`--s-${k}: ${val}px;`);
  for (const [k, val] of Object.entries(radius)) v.push(`--r-${k}: ${val}px;`);
  v.push(`--touch-min: ${touch.min}px;`, `--touch-primary: ${touch.primary}px;`);
  v.push(`--status-bar: ${layout.statusBar}px;`, `--dock: ${layout.dock}px;`, `--margin: ${layout.margin}px;`);
  v.push(`--m-fast: ${motion.fast}ms;`, `--m-base: ${motion.base}ms;`, `--m-slow: ${motion.slow}ms;`, `--ease: ${motion.ease};`, `--ease-out: ${motion.easeOut};`);
  return `:root{${v.join('')}}`;
}
