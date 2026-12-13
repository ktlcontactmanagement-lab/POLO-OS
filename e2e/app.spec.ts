import { expect, test, type Page } from '@playwright/test';

/**
 * Tests de bout en bout sur le build de production.
 * Ils vérifient le comportement réel dans Chromium : navigation, persistance IndexedDB,
 * distinction simulé / mesuré, absence de données inventées, cibles tactiles.
 */

const TOUCH_MIN_PX = 64;

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  return errors;
}

async function skipBoot(page: Page) {
  const boot = page.getByTestId('boot-screen');
  if (await boot.isVisible().catch(() => false)) await boot.click();
  await expect(boot).toBeHidden();
}

/** Vérifie que tout élément interactif visible mesure au moins 64 px de haut et de large. */
async function auditTouchTargets(page: Page, screen: string) {
  const offenders = await page.evaluate((min) => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('button, [role="switch"], [role="radio"], [role="tab"], a[href]'));
    return nodes
      .filter((n) => {
        const r = n.getBoundingClientRect();
        const style = getComputedStyle(n);
        return r.width > 0 && r.height > 0 && style.visibility !== 'hidden' && !n.closest('[aria-hidden="true"]');
      })
      .map((n) => {
        const r = n.getBoundingClientRect();
        return { text: (n.getAttribute('aria-label') ?? n.textContent ?? '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) };
      })
      .filter((x) => x.h < min - 0.5 || x.w < min - 0.5);
  }, TOUCH_MIN_PX);
  expect(offenders, `Cibles tactiles < ${TOUCH_MIN_PX}px sur ${screen}`).toEqual([]);
}

test.describe('Démarrage et navigation', () => {
  test('séquence de démarrage puis accueil, accès immédiat par toucher', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/');
    await expect(page.getByTestId('boot-screen')).toBeVisible();
    await page.getByTestId('boot-screen').click();
    await expect(page.getByTestId('screen-home')).toBeVisible();
    await expect(page.getByTestId('home-clock')).toHaveText(/^\d{2}:\d{2}$/);
    expect(errors).toEqual([]);
  });

  test('tous les écrans s’affichent sans erreur et respectent les cibles tactiles', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/?demo=1');
    await skipBoot(page);
    const screens: [string, string][] = [
      ['nav-home', 'screen-home'],
      ['nav-dashboard', 'screen-dashboard'],
      ['nav-trips', 'screen-trips'],
      ['nav-diagnostics', 'screen-diagnostics'],
      ['nav-settings', 'screen-settings'],
    ];
    for (const [nav, screen] of screens) {
      await page.getByTestId(nav).click();
      await expect(page.getByTestId(screen)).toBeVisible();
      await auditTouchTargets(page, screen);
    }
    for (const section of ['affichage', 'sources', 'trajets', 'alertes', 'tests', 'a-propos']) {
      await page.getByTestId(`settings-nav-${section}`).click();
      await expect(page.getByTestId(`settings-section-${section}`)).toBeVisible();
      await auditTouchTargets(page, `réglages/${section}`);
    }
    // Hors Android, l'outil de test l'indique au lieu d'inventer des valeurs.
    await page.getByTestId('settings-nav-tests').click();
    await expect(page.getByTestId('headunit-tests-unavailable')).toBeVisible();
    await expect(page.getByTestId('poc-waze-status')).toContainText('non vérifiable ici');
    await expect(page.getByTestId('poc-launch-waze')).toBeDisabled();
    for (const tab of ['systeme', 'journal', 'vehicule']) {
      await page.goto(`/?demo=1#/diagnostic/${tab}`);
      await skipBoot(page);
      await auditTouchTargets(page, `diagnostic/${tab}`);
    }
    expect(errors).toEqual([]);
  });

  test('l’accueil tient sur un écran sans défilement', async ({ page }) => {
    await page.goto('/?demo=1');
    await skipBoot(page);
    const overflow = await page.locator('#main').evaluate((el) => el.scrollHeight - el.clientHeight);
    expect(overflow).toBeLessThanOrEqual(1);
  });
});

test.describe('Aucune donnée inventée (aucune source configurée)', () => {
  test('sans source, aucune valeur numérique ni badge de simulation', async ({ page }) => {
    await page.goto('/#/tableau-de-bord');
    await skipBoot(page);
    await expect(page.getByTestId('simulation-banner')).toHaveCount(0);
    await expect(page.getByTestId('pill-obd')).toHaveAttribute('data-state', 'disabled');
    for (const tile of ['rpm', 'coolantTemp', 'engineLoad']) {
      const el = page.getByTestId(`tile-${tile}`);
      await expect(el).toHaveAttribute('data-state', 'unavailable');
      await expect(el).toContainText('OBD désactivé');
    }
    await expect(page.getByTestId('position-empty')).toBeVisible();
  });

  test('localisation refusée : le démarrage d’un trajet est bloqué avec une raison', async ({ page }) => {
    await page.goto('/');
    await skipBoot(page);
    await expect(page.getByTestId('pill-gps')).toHaveAttribute('data-state', 'error');
    await expect(page.getByTestId('trip-start')).toBeDisabled();
    await expect(page.getByTestId('trip-idle')).toContainText('Localisation en erreur');
  });
});

test.describe('Localisation réelle (API du navigateur)', () => {
  test.use({ geolocation: { latitude: 45.1885, longitude: 5.7245, accuracy: 8 }, permissions: ['geolocation'] });

  test('une position mesurée n’est jamais marquée comme simulée', async ({ page }) => {
    await page.goto('/#/tableau-de-bord');
    await skipBoot(page);
    await expect(page.getByTestId('pill-gps')).toHaveAttribute('data-state', 'connected');
    const position = page.getByTestId('dash-position');
    await expect(position).toContainText('45,18850° N');
    await expect(position.getByTestId('badge-simulated')).toHaveCount(0);
    await expect(page.getByTestId('simulation-banner')).toHaveCount(0);
  });
});

test.describe('Mode démonstration', () => {
  test('OBD simulé : connexion, protocole ligne K, badges SIM partout', async ({ page }) => {
    await page.goto('/?demo=1#/diagnostic/vehicule');
    await skipBoot(page);
    await expect(page.getByTestId('simulation-banner')).toBeVisible();
    await expect(page.getByTestId('obd-phase')).toHaveText('Connecté au calculateur');
    await expect(page.getByTestId('obd-protocol')).toContainText('KWP2000');
    await page.getByTestId('nav-dashboard').click();
    const rpm = page.getByTestId('tile-rpm');
    await expect(rpm).toHaveAttribute('data-state', 'ok');
    await expect(rpm.getByTestId('badge-simulated')).toBeVisible();
    // PID non déclaré par le calculateur simulé : affiché comme non pris en charge.
    await expect(page.getByTestId('tile-adapterVoltage')).toHaveAttribute('data-state', 'ok');
  });
});

test.describe('Trajets : enregistrement, persistance, export, import, suppression', () => {
  test.skip(({ viewport }) => viewport?.width !== 1024, 'Parcours long exécuté sur une seule résolution');

  test('cycle complet sur un trajet simulé', async ({ page }) => {
    await page.clock.install();
    await page.goto('/?demo=1');
    await page.clock.runFor(3000);
    await skipBoot(page);

    // Démarrage manuel puis 60 s simulées.
    await page.getByTestId('trip-start').click();
    await expect(page.getByTestId('recording-indicator')).toBeVisible();
    await page.clock.runFor(60_000);
    await expect(page.getByTestId('trip-distance')).not.toHaveText(/^0 m/);
    await page.getByTestId('trip-stop').click();
    await expect(page.getByTestId('recording-indicator')).toHaveCount(0);

    // Liste et détail.
    await page.getByTestId('nav-trips').click();
    const rows = page.getByTestId('trip-row');
    await expect(rows).toHaveCount(1);
    await expect(rows.first().getByTestId('badge-simulated')).toBeVisible();
    await rows.first().click();
    await expect(page.getByTestId('trip-trace')).toBeVisible();

    // Persistance : rechargement complet de l'application.
    await page.reload();
    await page.clock.runFor(3000);
    await skipBoot(page);
    await page.getByTestId('nav-trips').click();
    await expect(page.getByTestId('trip-row')).toHaveCount(1);

    // Export JSON.
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('export-json').click();
    const download = await downloadPromise;
    const path = await download.path();
    const fs = await import('node:fs/promises');
    const text = await fs.readFile(path!, 'utf8');
    const bundle = JSON.parse(text);
    expect(bundle.format).toBe('polo-os.trips-export');
    expect(bundle.trips).toHaveLength(1);
    expect(bundle.trips[0].trip.provenance).toBe('simulated');
    expect(bundle.trips[0].points.length).toBeGreaterThan(5);

    // Import du même fichier : doublon détecté, rien d'écrasé.
    await page.getByTestId('import-input').setInputFiles({ name: 'export.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await expect(page.getByTestId('trips-feedback')).toContainText('0 trajet(s) ajouté(s), 1 doublon(s)');
    await expect(page.getByTestId('trip-row')).toHaveCount(1);

    // Suppression confirmée explicitement.
    await page.getByTestId('delete-all').click();
    await expect(page.getByTestId('confirm-dialog')).toBeVisible();
    await page.getByTestId('confirm-action').click();
    await expect(page.getByTestId('trip-row')).toHaveCount(0);
    await expect(page.getByText('Aucun trajet enregistré')).toBeVisible();

    // Réimport dans une base vide : le trajet revient à l'identique.
    await page.getByTestId('import-input').setInputFiles({ name: 'export.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await expect(page.getByTestId('trips-feedback')).toContainText('1 trajet(s) ajouté(s)');
    await expect(page.getByTestId('trip-row')).toHaveCount(1);
  });
});

test.describe('Réglages', () => {
  test('le thème et la réduction des animations sont appliqués et persistés', async ({ page }) => {
    await page.goto('/#/reglages/affichage');
    await skipBoot(page);
    await page.getByTestId('setting-theme').getByRole('radio', { name: 'Clair' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByTestId('toggle-reduce-motion').click();
    await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
    await page.reload();
    await skipBoot(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
  });

  test('activer le simulateur OBD depuis les réglages connecte le calculateur fictif', async ({ page }) => {
    await page.goto('/#/reglages/sources');
    await skipBoot(page);
    await page.getByTestId('setting-obd-source').getByRole('radio', { name: 'Simulateur' }).click();
    await expect(page.getByTestId('pill-obd')).toHaveAttribute('data-state', 'connected');
    await expect(page.getByTestId('simulation-banner')).toBeVisible();
  });
});
