import { Store } from '../../core/store';
import type { Reading } from '../../core/types';
import type { LocationFix } from '../location/types';
import { haversineMeters } from '../location/geo';
import type { VehicleSignal } from '../obd/pids';

/**
 * Signaux normalisés exposés à l'interface. Les vitesses GPS et OBD restent DISTINCTES :
 * aucune fusion silencieuse.
 */
export type SnapshotSignal = VehicleSignal | 'speedGps' | 'adapterVoltage';

export type VehicleSnapshot = Partial<Record<SnapshotSignal, Reading>>;

/** Durée au-delà de laquelle une valeur est considérée périmée (ms). */
export const STALE_AFTER_MS: Partial<Record<SnapshotSignal, number>> & { default: number } = {
  default: 5_000,
  coolantTemp: 30_000,
  intakeAirTemp: 30_000,
  fuelLevel: 60_000,
  baroPressure: 120_000,
  ambientTemp: 120_000,
  adapterVoltage: 30_000,
  longFuelTrim1: 30_000,
};

export function isStale(signal: SnapshotSignal, reading: Reading, now: number): boolean {
  const limit = STALE_AFTER_MS[signal] ?? STALE_AFTER_MS.default;
  return now - reading.timestamp > limit;
}

/**
 * Service de normalisation des données véhicule.
 */
export class VehicleDataService {
  readonly snapshot = new Store<VehicleSnapshot>({});
  private lastFix: LocationFix | null = null;

  ingest(signal: SnapshotSignal, reading: Reading): void {
    this.snapshot.set((s) => ({ ...s, [signal]: reading }));
  }

  /**
   * Vitesse GPS : celle fournie par le récepteur (mesurée) si disponible, sinon
   * calculée entre deux positions et marquée « estimée ».
   */
  ingestFix(fix: LocationFix): void {
    const previous = this.lastFix;
    this.lastFix = fix;
    if (fix.speedMps !== null) {
      this.ingest('speedGps', {
        value: fix.speedMps * 3.6,
        unit: 'km/h',
        timestamp: fix.timestamp,
        source: 'gps',
        provenance: fix.provenance,
      });
      return;
    }
    if (previous && previous.sourceId === fix.sourceId) {
      const dt = (fix.timestamp - previous.timestamp) / 1000;
      if (dt > 0 && dt <= 10) {
        const v = (haversineMeters(previous, fix) / dt) * 3.6;
        this.ingest('speedGps', {
          value: v,
          unit: 'km/h',
          timestamp: fix.timestamp,
          source: 'computed',
          provenance: fix.provenance === 'simulated' ? 'simulated' : 'estimated',
        });
      }
    }
  }

  /** Retire toutes les valeurs d'une famille de sources (ex. à la déconnexion OBD). */
  clearSource(source: Reading['source'] | 'gps-all'): void {
    this.snapshot.set((s) => {
      const next: VehicleSnapshot = {};
      for (const [key, reading] of Object.entries(s) as [SnapshotSignal, Reading][]) {
        const drop = source === 'gps-all' ? key === 'speedGps' : reading.source === source;
        if (!drop) next[key] = reading;
      }
      return next;
    });
    if (source === 'gps-all') this.lastFix = null;
  }
}
