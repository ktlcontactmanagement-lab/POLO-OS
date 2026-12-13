/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  // Chemins relatifs : indispensable pour le WebView Android (Capacitor) et un éventuel kiosque local.
  base: './',
  plugins: [preact()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    // Cible volontairement conservatrice : le WebView des autoradios peut être ancien.
    // Le minimum documenté est Chromium 87 (voir docs/architecture/DECISIONS.md, ADR-004).
    target: ['es2020', 'chrome87'],
    cssTarget: ['chrome87'],
    sourcemap: true,
    chunkSizeWarningLimit: 250,
  },
  server: {
    host: true,
    port: 5173,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    setupFiles: ['tests/setup.ts'],
    restoreMocks: true,
  },
});
