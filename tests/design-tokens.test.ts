import { describe, expect, it } from 'vitest';
import { colors, contrastRatio, themeToCss, touch, typography, type ThemeName } from '../src/ui/theme/tokens';

const THEMES: ThemeName[] = ['dark', 'light'];

describe.each(THEMES)('Design system — thème %s', (theme) => {
  const c = colors[theme];
  const surfaces = [c.bg, c.surface1, c.surface2];

  it('texte principal ≥ 7:1 sur toutes les surfaces (lecture en conduite)', () => {
    for (const s of surfaces) expect(contrastRatio(c.textPrimary, s)).toBeGreaterThanOrEqual(7);
  });

  it('texte secondaire ≥ 4,5:1 (WCAG AA)', () => {
    for (const s of surfaces) expect(contrastRatio(c.textSecondary, s)).toBeGreaterThanOrEqual(4.5);
  });

  it('texte tertiaire ≥ 3:1 (métadonnées uniquement)', () => {
    for (const s of surfaces) expect(contrastRatio(c.textTertiary, s)).toBeGreaterThanOrEqual(3);
  });

  it('couleurs d’état, d’accent et de simulation ≥ 3:1 sur les cartes', () => {
    for (const color of [c.accent, c.positive, c.warning, c.critical, c.info, c.simulated]) {
      expect(contrastRatio(color, c.surface1)).toBeGreaterThanOrEqual(3);
    }
  });

  it('texte sur accent lisible (≥ 4,5:1)', () => {
    expect(contrastRatio(c.textOnAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
  });

  it('la couleur « simulation » se distingue des couleurs d’état', () => {
    for (const color of [c.positive, c.warning, c.critical, c.accent]) expect(c.simulated).not.toBe(color);
  });

  it('génère toutes les variables CSS attendues', () => {
    const css = themeToCss(theme);
    for (const v of ['--p-color-bg', '--p-color-simulated', '--p-type-hero-size', '--p-touch-min', '--p-duration-base', '--p-layout-nav-rail']) {
      expect(css).toContain(v);
    }
    expect(themeToCss(theme, true)).toContain('--p-duration-base: 0ms;');
  });
});

describe('Règles de lisibilité automobile', () => {
  it('aucun style de texte sous 12 px, texte courant ≥ 17 px', () => {
    for (const t of Object.values(typography.scale)) expect(t.size).toBeGreaterThanOrEqual(12);
    expect(typography.scale.body.size).toBeGreaterThanOrEqual(17);
  });

  it('cibles tactiles ≥ 64 px', () => {
    expect(touch.min).toBeGreaterThanOrEqual(64);
    expect(touch.comfortable).toBeGreaterThanOrEqual(touch.min);
  });
});
