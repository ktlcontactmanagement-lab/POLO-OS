import { defineConfig } from '@playwright/test';

/**
 * Tests de bout en bout sur le build de production (vite preview).
 * Résolution de référence : 1024×600, la plus courante sur les autoradios 7"/9"
 * (hypothèse à confirmer sur l'autoradio réel via l'écran Diagnostic > Système).
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    viewport: { width: 1024, height: 600 },
    deviceScaleFactor: 1,
    trace: 'off',
  },
  projects: [
    { name: 'headunit-1024x600', use: { viewport: { width: 1024, height: 600 } } },
    { name: 'headunit-1280x720', use: { viewport: { width: 1280, height: 720 } } },
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
