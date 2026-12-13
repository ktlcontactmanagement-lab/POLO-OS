import { describe, expect, it } from 'vitest';
import { getAppLauncher, isValidPackageName, ReturnTimer, WAZE_PACKAGE } from '../src/platform/appLauncher';

describe('greffon AppLauncher (preuves de concept)', () => {
  it('n’est pas disponible hors de l’application Android', () => {
    expect(getAppLauncher(false)).toBeNull();
  });

  it('valide les noms de paquet Android', () => {
    expect(isValidPackageName(WAZE_PACKAGE)).toBe(true);
    expect(isValidPackageName('com.example.bt_phone2')).toBe(true);
    for (const bad of ['', 'waze', 'com..waze', '1com.waze', 'com.waze;rm', 'com.waze/.Main', ' com.waze']) {
      expect(isValidPackageName(bad)).toBe(false);
    }
  });

  it('mesure le temps de retour une seule fois', () => {
    const t = new ReturnTimer();
    expect(t.pending).toBe(false);
    expect(t.onVisible(1_000)).toBeNull();
    t.markLaunch(WAZE_PACKAGE, 10_000);
    expect(t.pending).toBe(true);
    expect(t.onVisible(14_500)).toEqual({ packageName: WAZE_PACKAGE, seconds: 4.5 });
    expect(t.pending).toBe(false);
    expect(t.onVisible(20_000)).toBeNull();
  });

  it('ne produit jamais de durée négative (horloge recalée)', () => {
    const t = new ReturnTimer();
    t.markLaunch('com.example.app', 5_000);
    expect(t.onVisible(4_000)?.seconds).toBe(0);
  });
});
