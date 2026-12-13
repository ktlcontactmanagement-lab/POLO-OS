/**
 * Design tokens de Polo OS — Direction A « OEM Premium ».
 *
 * PROPOSITION INITIALE, NON DÉFINITIVE : palette, typographie et rayons seront ajustés
 * après la phase de recherche de références (docs/design/REFERENCE_BRIEF.md).
 * Ce fichier est la source unique : les variables CSS en sont générées au démarrage,
 * et les tests vérifient automatiquement les contrastes (tests/design-tokens.test.ts).
 */

export type ThemeName = 'dark' | 'light';

export interface ColorTokens {
  /** Fond général de l'écran. */
  bg: string;
  /** Surfaces : cartes (1), éléments internes (2), contrôles pressés / pistes (3). */
  surface1: string;
  surface2: string;
  surface3: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  /** Texte non essentiel uniquement (métadonnées) : contraste ≥ 3:1. */
  textTertiary: string;
  textOnAccent: string;
  accent: string;
  accentMuted: string;
  positive: string;
  warning: string;
  critical: string;
  info: string;
  /** Couleur réservée aux données simulées : ne doit ressembler à aucun état réel. */
  simulated: string;
  simulatedMuted: string;
  focus: string;
  scrim: string;
}

export const colors: Record<ThemeName, ColorTokens> = {
  dark: {
    bg: '#0A0B0D',
    surface1: '#121417',
    surface2: '#191C20',
    surface3: '#23272D',
    border: 'rgba(255, 255, 255, 0.07)',
    borderStrong: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#F1F3F5',
    textSecondary: '#A6ACB4',
    textTertiary: '#7C838D',
    textOnAccent: '#0A0B0D',
    accent: '#8FB8DE',
    accentMuted: 'rgba(143, 184, 222, 0.14)',
    positive: '#62C394',
    warning: '#E2B54A',
    critical: '#EE6E62',
    info: '#8FB8DE',
    simulated: '#B9A2F2',
    simulatedMuted: 'rgba(185, 162, 242, 0.14)',
    focus: '#D3E5F7',
    scrim: 'rgba(0, 0, 0, 0.62)',
  },
  light: {
    bg: '#ECEEF1',
    surface1: '#FFFFFF',
    surface2: '#F5F6F8',
    surface3: '#E4E7EB',
    border: 'rgba(10, 12, 16, 0.08)',
    borderStrong: 'rgba(10, 12, 16, 0.16)',
    textPrimary: '#0E1114',
    textSecondary: '#4A515B',
    textTertiary: '#6A717B',
    textOnAccent: '#FFFFFF',
    accent: '#2D6AA3',
    accentMuted: 'rgba(45, 106, 163, 0.12)',
    positive: '#1D7A4C',
    warning: '#8A5A00',
    critical: '#B3261E',
    info: '#2D6AA3',
    simulated: '#6A48C2',
    simulatedMuted: 'rgba(106, 72, 194, 0.12)',
    focus: '#1F4E7A',
    scrim: 'rgba(14, 17, 20, 0.45)',
  },
};

export interface TypeStyle {
  size: number;
  lineHeight: number;
  weight: number;
  tracking: number;
  uppercase?: boolean;
}

export const typography = {
  /**
   * Pile système provisoire : Roboto est présent sur Android. Une police définitive
   * (licence compatible, fichiers embarqués pour le hors-ligne) sera choisie après la
   * recherche de références.
   */
  fontFamily: {
    ui: '"Roboto", "Inter", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
    numeric: '"Roboto", "Inter", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
  },
  scale: {
    display: { size: 88, lineHeight: 1, weight: 200, tracking: -0.02 },
    hero: { size: 68, lineHeight: 1, weight: 300, tracking: -0.015 },
    metric: { size: 34, lineHeight: 1.1, weight: 400, tracking: -0.005 },
    title: { size: 24, lineHeight: 1.25, weight: 500, tracking: 0 },
    subtitle: { size: 19, lineHeight: 1.3, weight: 500, tracking: 0 },
    body: { size: 17, lineHeight: 1.45, weight: 400, tracking: 0 },
    label: { size: 15, lineHeight: 1.3, weight: 500, tracking: 0.005 },
    caption: { size: 13.5, lineHeight: 1.35, weight: 400, tracking: 0.01 },
    overline: { size: 12.5, lineHeight: 1.2, weight: 600, tracking: 0.09, uppercase: true },
  } satisfies Record<string, TypeStyle>,
} as const;

/** Espacements (px, base 4). */
export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

/** Rayons (px). */
export const radii = { sm: 10, md: 16, lg: 22, pill: 999 } as const;

/** Cibles tactiles (px CSS à l'échelle 100 %). */
export const touch = {
  /** Minimum absolu pour tout élément interactif. */
  min: 64,
  /** Actions principales utilisables en roulant. */
  comfortable: 76,
} as const;

/** Mise en page (px). Référence : écran 1024 × 600. */
export const layout = { statusBar: 52, navRail: 104, contentPadding: 24, gutter: 16 } as const;

/** Mouvement : durées (ms) et courbes. Toutes ramenées à 0 si « réduire les animations ». */
export const motion = {
  duration: { fast: 120, base: 200, slow: 320, boot: 1400 },
  easing: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    decelerate: 'cubic-bezier(0, 0, 0, 1)',
    accelerate: 'cubic-bezier(0.3, 0, 1, 1)',
  },
} as const;

const rem = (px: number) => `${+(px / 16).toFixed(4)}rem`;
const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Génère les variables CSS d'un thème. */
export function themeToCss(theme: ThemeName, reduceMotion = false): string {
  const vars: string[] = [];
  for (const [k, v] of Object.entries(colors[theme])) vars.push(`--p-color-${kebab(k)}: ${v};`);
  vars.push(`--p-font-ui: ${typography.fontFamily.ui};`);
  vars.push(`--p-font-numeric: ${typography.fontFamily.numeric};`);
  for (const [k, t] of Object.entries(typography.scale) as [string, TypeStyle][]) {
    vars.push(`--p-type-${k}-size: ${rem(t.size)};`);
    vars.push(`--p-type-${k}-line: ${t.lineHeight};`);
    vars.push(`--p-type-${k}-weight: ${t.weight};`);
    vars.push(`--p-type-${k}-tracking: ${t.tracking}em;`);
  }
  for (const [k, v] of Object.entries(spacing)) vars.push(`--p-space-${k}: ${rem(v)};`);
  for (const [k, v] of Object.entries(radii)) vars.push(`--p-radius-${k}: ${k === 'pill' ? '999px' : rem(v)};`);
  for (const [k, v] of Object.entries(touch)) vars.push(`--p-touch-${k}: ${rem(v)};`);
  for (const [k, v] of Object.entries(layout)) vars.push(`--p-layout-${kebab(k)}: ${rem(v)};`);
  for (const [k, v] of Object.entries(motion.duration)) vars.push(`--p-duration-${k}: ${reduceMotion ? 0 : v}ms;`);
  for (const [k, v] of Object.entries(motion.easing)) vars.push(`--p-easing-${k}: ${v};`);
  return `:root {\n  ${vars.join('\n  ')}\n  color-scheme: ${theme};\n}`;
}

export interface AppearanceOptions {
  theme: ThemeName;
  uiScale: number;
  reduceMotion: boolean;
}

/** Applique l'apparence au document (variables, échelle, thème). */
export function applyAppearance(doc: Document, options: AppearanceOptions): void {
  let style = doc.getElementById('polo-tokens') as HTMLStyleElement | null;
  if (!style) {
    style = doc.createElement('style');
    style.id = 'polo-tokens';
    doc.head.appendChild(style);
  }
  style.textContent = themeToCss(options.theme, options.reduceMotion);
  const root = doc.documentElement;
  root.dataset.theme = options.theme;
  root.dataset.reduceMotion = options.reduceMotion ? 'true' : 'false';
  root.style.fontSize = `${16 * options.uiScale}px`;
  const meta = doc.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', colors[options.theme].bg);
}

// --- Contraste (WCAG 2.x) : utilisé par les tests du design system ---

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function parseHex(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Couleur hexadécimale attendue : ${hex}`);
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
