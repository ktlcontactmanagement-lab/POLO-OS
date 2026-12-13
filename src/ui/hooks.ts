import { createContext } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import type { PoloKernel } from '../core/kernel';
import type { Store } from '../core/store';

export const KernelContext = createContext<PoloKernel | null>(null);

export function useKernel(): PoloKernel {
  const kernel = useContext(KernelContext);
  if (!kernel) throw new Error('KernelContext manquant');
  return kernel;
}

/** Abonnement à un Store avec sélecteur ; ne re-rend que si la valeur sélectionnée change. */
export function useStore<S, T = S>(store: Store<S>, selector?: (s: S) => T): T {
  const select = (selector ?? ((s: S) => s as unknown as T)) as (s: S) => T;
  const [value, setValue] = useState<T>(() => select(store.get()));
  const selectRef = useRef(select);
  selectRef.current = select;
  useEffect(() => {
    setValue(() => selectRef.current(store.get()));
    return store.subscribe((s) => {
      const next = selectRef.current(s);
      setValue((prev) => (Object.is(prev, next) ? prev : next));
    });
  }, [store]);
  return value;
}

/** Heure courante, rafraîchie à l'intervalle demandé (aligné sur la seconde). */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(Date.now());
      timer = setTimeout(tick, intervalMs - (Date.now() % intervalMs));
    };
    timer = setTimeout(tick, intervalMs - (Date.now() % intervalMs));
    return () => clearTimeout(timer);
  }, [intervalMs]);
  return now;
}

/** Routage par hash (#/trajets/…) : simple, sans dépendance, compatible WebView. */
export interface Route {
  screen: 'home' | 'dashboard' | 'trips' | 'trip' | 'diagnostics' | 'settings';
  param?: string;
}

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [head, param] = parts;
  switch (head) {
    case 'tableau-de-bord':
      return { screen: 'dashboard' };
    case 'trajets':
      return param ? { screen: 'trip', param } : { screen: 'trips' };
    case 'diagnostic':
      return { screen: 'diagnostics', ...(param ? { param } : {}) };
    case 'reglages':
      return { screen: 'settings', ...(param ? { param } : {}) };
    default:
      return { screen: 'home' };
  }
}

export function routeToHash(route: Route): string {
  switch (route.screen) {
    case 'dashboard':
      return '#/tableau-de-bord';
    case 'trips':
      return '#/trajets';
    case 'trip':
      return `#/trajets/${route.param ?? ''}`;
    case 'diagnostics':
      return `#/diagnostic${route.param ? `/${route.param}` : ''}`;
    case 'settings':
      return `#/reglages${route.param ? `/${route.param}` : ''}`;
    default:
      return '#/accueil';
  }
}

export function navigate(route: Route): void {
  const hash = routeToHash(route);
  if (window.location.hash !== hash) window.location.hash = hash;
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
