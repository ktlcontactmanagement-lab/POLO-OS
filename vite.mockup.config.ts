import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

/**
 * Maquette visuelle « Copper Edition » — ISOLÉE de l'application fonctionnelle.
 * Elle n'est pas incluse dans `npm run build` ni dans l'APK.
 *   npm run mockup:dev    → http://localhost:5180/
 *   npm run mockup:build  → dist-mockup/
 */
export default defineConfig({
  root: 'mockup',
  base: './',
  plugins: [preact()],
  server: { port: 5180, strictPort: true },
  preview: { port: 5181, strictPort: true },
  build: { outDir: '../dist-mockup', emptyOutDir: true, target: ['es2020', 'chrome87'] },
});
