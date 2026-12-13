import { useCallback, useEffect, useLayoutEffect, useState } from 'preact/hooks';
import type { PoloKernel } from '../core/kernel';
import { KernelContext, useStore } from './hooks';
import { BootScreen } from './screens/BootScreen';
import { Shell } from './Shell';
import { applyAppearance, type ThemeName } from './theme/tokens';

function usePrefersLight(): boolean {
  const query = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  const [light, setLight] = useState(query?.matches ?? false);
  useEffect(() => {
    if (!query) return;
    const onChange = (e: MediaQueryListEvent) => setLight(e.matches);
    query.addEventListener?.('change', onChange);
    return () => query.removeEventListener?.('change', onChange);
  }, [query]);
  return light;
}

export function App({ kernel }: { kernel: PoloKernel }) {
  const appearance = useStore(kernel.settings.store, (s) => s.appearance);
  const prefersLight = usePrefersLight();
  const [booting, setBooting] = useState(appearance.bootAnimation !== 'off');
  const theme: ThemeName = appearance.theme === 'auto' ? (prefersLight ? 'light' : 'dark') : appearance.theme;

  useLayoutEffect(() => {
    applyAppearance(document, { theme, uiScale: appearance.uiScale, reduceMotion: appearance.reduceMotion });
  }, [theme, appearance.uiScale, appearance.reduceMotion]);

  const endBoot = useCallback(() => setBooting(false), []);

  return (
    <KernelContext.Provider value={kernel}>
      <Shell />
      {booting ? <BootScreen mode={appearance.bootAnimation === 'short' ? 'short' : 'full'} reduceMotion={appearance.reduceMotion} onDone={endBoot} /> : null}
    </KernelContext.Provider>
  );
}
