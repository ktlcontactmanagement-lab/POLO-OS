import { afterEach, describe, expect, it, vi } from 'vitest';
import { BaseSerialLink } from '../src/modules/hardware/serialLink';
import { bearingDeg, destinationPoint, haversineMeters, projectToBox } from '../src/modules/location/geo';
import { FIX_STALE_MS, LocationService } from '../src/modules/location/locationService';
import { HDOP_TO_METERS, NmeaLocationSource, nmeaChecksumOk, parseNmeaSentence } from '../src/modules/location/nmea';
import { SimulatedRouteSource, buildSimulatedLoop } from '../src/modules/location/sources';
import type { LocationFix, LocationSource, LocationSourceHandlers } from '../src/modules/location/types';
import { cycleSpeedKmh, DRIVE_CYCLE_PERIOD_S } from '../src/modules/simulation/driveCycle';
import { fix, manualClock } from './helpers';

afterEach(() => {
  vi.useRealTimers();
});

describe('Géodésie', () => {
  it('calcule la distance Paris–Londres (≈ 343,5 km)', () => {
    const d = haversineMeters({ lat: 48.8566, lon: 2.3522 }, { lat: 51.5074, lon: -0.1278 });
    expect(d / 1000).toBeGreaterThan(342);
    expect(d / 1000).toBeLessThan(345);
  });

  it('destinationPoint et bearing sont cohérents', () => {
    const a = { lat: 45, lon: 5 };
    const b = destinationPoint(a, 90, 1000);
    expect(haversineMeters(a, b)).toBeCloseTo(1000, 0);
    expect(bearingDeg(a, b)).toBeCloseTo(90, 0);
  });

  it('projette une trace dans un cadre en respectant les marges', () => {
    const pts = buildSimulatedLoop();
    const projected = projectToBox(pts, 400, 300, 20);
    for (const p of projected) {
      expect(p.x).toBeGreaterThanOrEqual(19.99);
      expect(p.x).toBeLessThanOrEqual(380.01);
      expect(p.y).toBeGreaterThanOrEqual(19.99);
      expect(p.y).toBeLessThanOrEqual(280.01);
    }
  });
});

describe('Cycle de conduite simulé', () => {
  it('est périodique, borné et comporte des arrêts', () => {
    expect(cycleSpeedKmh(0)).toBe(0);
    expect(cycleSpeedKmh(DRIVE_CYCLE_PERIOD_S + 60)).toBeCloseTo(cycleSpeedKmh(60));
    for (let t = 0; t < DRIVE_CYCLE_PERIOD_S; t += 5) {
      expect(cycleSpeedKmh(t)).toBeGreaterThanOrEqual(0);
      expect(cycleSpeedKmh(t)).toBeLessThanOrEqual(90);
    }
  });
});

describe('NMEA', () => {
  const RMC = '$GPRMC,123519,A,4807.038,N,01131.000,E,022.4,084.4,230394,003.1,W*6A';
  const GGA = '$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47';

  it('vérifie la somme de contrôle', () => {
    expect(nmeaChecksumOk(RMC)).toBe(true);
    expect(nmeaChecksumOk(RMC.replace('*6A', '*6B'))).toBe(false);
    expect(parseNmeaSentence(RMC.replace('4807', '4808'))).toBeNull();
  });

  it('analyse RMC et GGA', () => {
    const rmc = parseNmeaSentence(RMC);
    expect(rmc?.type).toBe('RMC');
    if (rmc?.type !== 'RMC') throw new Error();
    expect(rmc.valid).toBe(true);
    expect(rmc.lat).toBeCloseTo(48.1173, 4);
    expect(rmc.lon).toBeCloseTo(11.516667, 5);
    expect(rmc.speedKnots).toBe(22.4);
    expect(new Date(rmc.timestamp!).toISOString()).toBe('1994-03-23T12:35:19.000Z');

    const gga = parseNmeaSentence(GGA);
    if (gga?.type !== 'GGA') throw new Error();
    expect(gga.fixQuality).toBe(1);
    expect(gga.satellites).toBe(8);
    expect(gga.hdop).toBe(0.9);
    expect(gga.altitudeM).toBe(545.4);
  });

  it('NmeaLocationSource fusionne RMC et GGA et ignore les lignes invalides', () => {
    class NullLink extends BaseSerialLink {
      readonly kind = 'real' as const;
      readonly label = 'test';
      readonly isOpen = true;
      async open() {}
      async close() {}
      async write() {}
    }
    const source = new NmeaLocationSource(new NullLink());
    const fixes: LocationFix[] = [];
    const handlers: LocationSourceHandlers = { onFix: (f) => fixes.push(f), onStatus: () => undefined };
    source.handleLine('$GPXYZ,garbage*00', handlers);
    source.handleLine(GGA, handlers);
    source.handleLine(RMC, handlers);
    expect(fixes).toHaveLength(1);
    expect(fixes[0]!.accuracyM).toBeCloseTo(0.9 * HDOP_TO_METERS);
    expect(fixes[0]!.altitudeM).toBe(545.4);
    expect(fixes[0]!.speedMps).toBeCloseTo(22.4 * 0.514444, 3);
    expect(fixes[0]!.provenance).toBe('measured');
  });
});

class ManualSource implements LocationSource {
  readonly id = 'manual';
  readonly label = 'Manuelle';
  handlers: LocationSourceHandlers | null = null;
  stopped = false;
  constructor(readonly kind: 'real' | 'simulated' = 'real') {}
  start(h: LocationSourceHandlers) {
    this.handlers = h;
  }
  stop() {
    this.stopped = true;
  }
}

describe('LocationService', () => {
  it('signale une source indisponible', () => {
    const service = new LocationService(() => null);
    service.apply('device');
    expect(service.state.get().status.state).toBe('unavailable');
  });

  it('passe à « connected » à la première position, rejette doublons et coordonnées invalides', () => {
    const source = new ManualSource();
    const service = new LocationService(() => source);
    const received: LocationFix[] = [];
    service.onFix((f) => received.push(f));
    service.apply('device');
    source.handlers!.onFix(fix({ timestamp: 1000, sourceId: 'manual' }));
    source.handlers!.onFix(fix({ timestamp: 1000, sourceId: 'manual' }));
    source.handlers!.onFix(fix({ timestamp: 2000, lat: 123, sourceId: 'manual' }));
    expect(received).toHaveLength(1);
    expect(service.state.get().status.state).toBe('connected');
    expect(service.state.get().rejectedFixes).toBe(2);
    service.stop();
  });

  it('signale une source dégradée sans position récente', () => {
    vi.useFakeTimers();
    const clock = manualClock(10_000);
    const source = new ManualSource();
    const service = new LocationService(() => source, undefined, clock.now);
    service.apply('device');
    source.handlers!.onFix(fix({ timestamp: 10_000, sourceId: 'manual' }));
    clock.advance(FIX_STALE_MS + 1000);
    vi.advanceTimersByTime(5_000);
    expect(service.state.get().status.state).toBe('degraded');
    service.stop();
  });

  it('ignore les événements d’une source remplacée', () => {
    const first = new ManualSource();
    const second = new ManualSource();
    let call = 0;
    const service = new LocationService(() => (call++ === 0 ? first : second));
    const received: LocationFix[] = [];
    service.onFix((f) => received.push(f));
    service.apply('device');
    service.apply('simulated');
    expect(first.stopped).toBe(true);
    first.handlers!.onFix(fix({ timestamp: 1, sourceId: 'manual' }));
    expect(received).toHaveLength(0);
    service.stop();
  });

  it('la source simulée produit des positions marquées « simulated »', () => {
    vi.useFakeTimers();
    const source = new SimulatedRouteSource(1000);
    const fixes: LocationFix[] = [];
    source.start({ onFix: (f) => fixes.push(f), onStatus: () => undefined });
    vi.advanceTimersByTime(60_000);
    source.stop();
    expect(fixes.length).toBeGreaterThanOrEqual(60);
    expect(fixes.every((f) => f.provenance === 'simulated')).toBe(true);
    const moved = haversineMeters(fixes[0]!, fixes[fixes.length - 1]!);
    expect(moved).toBeGreaterThan(100);
  });
});
