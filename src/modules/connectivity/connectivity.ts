import { Store } from '../../core/store';

/**
 * Connectivité réseau. Polo OS n'en dépend pas pour ses fonctions locales :
 * l'état est affiché à titre informatif.
 */
export interface ConnectivityState {
  online: boolean | null;
  since: number;
}

export class ConnectivityService {
  readonly state: Store<ConnectivityState>;
  private readonly cleanup: (() => void)[] = [];

  constructor(private readonly now: () => number = Date.now) {
    const online = typeof navigator !== 'undefined' && 'onLine' in navigator ? navigator.onLine : null;
    this.state = new Store<ConnectivityState>({ online, since: now() });
  }

  start(): void {
    if (typeof window === 'undefined') return;
    const update = () => this.state.set({ online: navigator.onLine, since: this.now() });
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    this.cleanup.push(() => window.removeEventListener('online', update), () => window.removeEventListener('offline', update));
  }

  stop(): void {
    this.cleanup.splice(0).forEach((fn) => fn());
  }
}
