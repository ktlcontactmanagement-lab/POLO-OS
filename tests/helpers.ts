import type { LocationFix } from '../src/modules/location/types';
import { destinationPoint, type LatLon } from '../src/modules/location/geo';
import { createId } from '../src/core/ids';
import { TRIP_SCHEMA, type TripRecord } from '../src/modules/trips/model';

export const ORIGIN: LatLon = { lat: 45.0, lon: 5.0 };

/** Fabrique une position de test (mesurée par défaut). */
export function fix(partial: Partial<LocationFix> & { timestamp: number }): LocationFix {
  return {
    lat: ORIGIN.lat,
    lon: ORIGIN.lon,
    accuracyM: 5,
    speedMps: null,
    headingDeg: null,
    altitudeM: null,
    provenance: 'measured',
    sourceId: 'test-gps',
    ...partial,
  };
}

/** Suite de positions en ligne droite vers le nord, à vitesse constante. */
export function straightLine(count: number, opts: { start?: number; stepMs?: number; speedKmh?: number; provenance?: 'measured' | 'simulated'; sourceId?: string; withSpeed?: boolean } = {}): LocationFix[] {
  const start = opts.start ?? 1_700_000_000_000;
  const stepMs = opts.stepMs ?? 1000;
  const speedKmh = opts.speedKmh ?? 36;
  const stepM = (speedKmh / 3.6) * (stepMs / 1000);
  const out: LocationFix[] = [];
  for (let i = 0; i < count; i++) {
    const p = destinationPoint(ORIGIN, 0, stepM * i);
    out.push(
      fix({
        timestamp: start + i * stepMs,
        lat: p.lat,
        lon: p.lon,
        speedMps: opts.withSpeed === false ? null : speedKmh / 3.6,
        provenance: opts.provenance ?? 'measured',
        sourceId: opts.sourceId ?? 'test-gps',
      }),
    );
  }
  return out;
}

/** Horloge manuelle pour les modules qui acceptent `now`. */
export function manualClock(start = 1_700_000_000_000) {
  let t = start;
  return {
    now: () => t,
    set: (v: number) => {
      t = v;
    },
    advance: (ms: number) => {
      t += ms;
    },
  };
}

export function makeTrip(partial: Partial<TripRecord> = {}): TripRecord {
  const now = 1_700_000_000_000;
  return {
    id: createId(),
    schema: TRIP_SCHEMA,
    status: 'completed',
    provenance: 'measured',
    locationSourceId: 'test-gps',
    startedAt: now,
    endedAt: now + 60_000,
    lastFixAt: now + 60_000,
    timezoneOffsetMin: -60,
    distance: { measuredM: 1000, estimatedGapM: 0 },
    movingTimeMs: 50_000,
    maxSpeedKmh: 50,
    fixCount: 60,
    storedPointCount: 0,
    trackStored: true,
    start: null,
    end: null,
    endReason: 'manual',
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

