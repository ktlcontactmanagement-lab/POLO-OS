import { EventBus } from '../../core/events';
import type { ScopedLogger } from '../../core/logger';
import { silentLogger } from '../../core/logger';
import type { LocationSourceSetting } from '../../core/settings';
import { Store } from '../../core/store';
import type { LinkStatus, Unsubscribe } from '../../core/types';
import type { LocationFix, LocationSource } from './types';

export interface LocationState {
  status: LinkStatus;
  lastFix: LocationFix | null;
  /** Nombre de positions rejetées (horodatage dupliqué ou antérieur). */
  rejectedFixes: number;
}

export type LocationSourceFactory = (setting: Exclude<LocationSourceSetting, 'off'>) => LocationSource | null;

/** Délai sans position au-delà duquel la source est signalée dégradée. */
export const FIX_STALE_MS = 15_000;

/**
 * Service de localisation : sélectionne la source selon les réglages, surveille son état
 * et diffuse les positions. N'interprète pas les positions (rôle du module Trajets).
 */
export class LocationService {
  readonly state: Store<LocationState>;
  private readonly bus = new EventBus<{ fix: LocationFix }>();
  private source: LocationSource | null = null;
  private watchdog: ReturnType<typeof setInterval> | null = null;
  private generation = 0;

  constructor(
    private readonly factory: LocationSourceFactory,
    private readonly log: ScopedLogger = silentLogger,
    private readonly now: () => number = Date.now,
  ) {
    this.state = new Store<LocationState>({
      status: { state: 'idle', since: now() },
      lastFix: null,
      rejectedFixes: 0,
    });
  }

  onFix(listener: (fix: LocationFix) => void): Unsubscribe {
    return this.bus.on('fix', listener);
  }

  get activeSource(): LocationSource | null {
    return this.source;
  }

  apply(setting: LocationSourceSetting): void {
    this.stopSource();
    const generation = ++this.generation;
    if (setting === 'off') {
      this.setStatus({ state: 'disabled', detail: 'Localisation désactivée' });
      return;
    }
    const source = this.factory(setting);
    if (!source) {
      this.setStatus({ state: 'unavailable', detail: 'Localisation non disponible sur cette plateforme' });
      this.log.warn('Aucune source de localisation disponible', { setting });
      return;
    }
    this.source = source;
    this.log.info(`Source de localisation : ${source.label}`, { id: source.id, kind: source.kind });
    source.start({
      onFix: (fix) => {
        if (generation !== this.generation) return;
        this.handleFix(fix);
      },
      onStatus: (status) => {
        if (generation !== this.generation) return;
        this.setStatus(status);
        if (status.state === 'error') this.log.error(status.detail ?? 'Erreur de localisation');
      },
    });
    this.watchdog = setInterval(() => this.checkStale(), 5_000);
  }

  stop(): void {
    this.generation++;
    this.stopSource();
    this.setStatus({ state: 'idle', detail: 'Arrêté' });
  }

  private stopSource(): void {
    if (this.watchdog !== null) {
      clearInterval(this.watchdog);
      this.watchdog = null;
    }
    this.source?.stop();
    this.source = null;
  }

  private handleFix(fix: LocationFix): void {
    const { lastFix } = this.state.get();
    if (lastFix && lastFix.sourceId === fix.sourceId && fix.timestamp <= lastFix.timestamp) {
      this.state.patch({ rejectedFixes: this.state.get().rejectedFixes + 1 });
      return;
    }
    if (!Number.isFinite(fix.lat) || !Number.isFinite(fix.lon) || Math.abs(fix.lat) > 90 || Math.abs(fix.lon) > 180) {
      this.state.patch({ rejectedFixes: this.state.get().rejectedFixes + 1 });
      return;
    }
    const status = this.state.get().status;
    const kind = this.source?.kind;
    const label = this.source?.label;
    this.state.set((s) => ({
      ...s,
      lastFix: fix,
      status:
        status.state === 'connected'
          ? status
          : {
              state: 'connected',
              detail: kind === 'simulated' ? 'Position simulée' : 'Position reçue',
              since: this.now(),
              ...(kind ? { kind } : {}),
              ...(label ? { sourceLabel: label } : {}),
            },
    }));
    this.bus.emit('fix', fix);
  }

  private checkStale(): void {
    const { lastFix, status } = this.state.get();
    if (status.state !== 'connected' || !lastFix) return;
    const age = this.now() - lastFix.timestamp;
    if (age > FIX_STALE_MS) {
      this.setStatus({ state: 'degraded', detail: `Aucune position depuis ${Math.round(age / 1000)} s` });
    }
  }

  private setStatus(status: Omit<LinkStatus, 'since'>): void {
    const kind = this.source?.kind;
    const label = this.source?.label;
    this.state.patch({
      status: {
        ...(kind ? { kind } : {}),
        ...(label ? { sourceLabel: label } : {}),
        ...status,
        since: this.now(),
      },
    });
  }
}
