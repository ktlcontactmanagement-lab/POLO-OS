import { render } from 'preact';
import { PoloKernel } from './core/kernel';
import { createDefaultKeyValueStore } from './modules/storage/keyValue';
import { IndexedDbTripRepository } from './modules/storage/indexedDb';
import { createPlatform } from './platform/platform';
import { App } from './ui/App';
import { applyAppearance } from './ui/theme/tokens';
import './ui/styles/app.css';

/**
 * Point d'entrée. `?demo=1` active le mode démonstration (sources simulées) sans
 * modifier les réglages enregistrés.
 */
const params = new URLSearchParams(window.location.search);
const kernel = new PoloKernel({
  platform: createPlatform(),
  kv: createDefaultKeyValueStore(),
  openRepository: async () => {
    if (typeof indexedDB === 'undefined') throw new Error('IndexedDB absente');
    // Demande au navigateur de ne pas purger les données (refus possible, signalé dans Diagnostic).
    void navigator.storage?.persist?.().catch(() => undefined);
    return IndexedDbTripRepository.open(indexedDB);
  },
  demo: params.has('demo'),
  logToConsole: import.meta.env.DEV,
});

// Applique le thème avant le premier rendu pour éviter un flash.
const appearance = kernel.settings.get().appearance;
applyAppearance(document, {
  theme: appearance.theme === 'light' ? 'light' : 'dark',
  uiScale: appearance.uiScale,
  reduceMotion: appearance.reduceMotion,
});

render(<App kernel={kernel} />, document.getElementById('app')!);
void kernel.start();

// Accès de débogage (développement uniquement).
if (import.meta.env.DEV) (window as unknown as { polo: PoloKernel }).polo = kernel;
