import { cycleSpeedKmh } from '../simulation/driveCycle';
import { bearingDeg, destinationPoint, haversineMeters, interpolate, type LatLon } from './geo';
import type { LocationFix, LocationSource, LocationSourceHandlers } from './types';

/**
 * Source réelle : API Geolocation du navigateur ou du WebView Android.
 * Sur l'autoradio, elle s'appuie sur le service de localisation Android (GPS intégré, s'il existe).
 */
export class BrowserGeolocationSource implements LocationSource {
  readonly id = 'device-geolocation';
  readonly kind = 'real' as const;
  readonly label = 'Localisation de l’appareil';
  private watchId: number | null = null;

  constructor(private readonly geolocation: Geolocation) {}

  start(handlers: LocationSourceHandlers): void {
    this.stop();
    handlers.onStatus({ state: 'connecting', detail: 'Recherche de position…' });
    this.watchId = this.geolocation.watchPosition(
      (pos) => {
        const c = pos.coords;
        handlers.onFix({
          timestamp: pos.timestamp,
          lat: c.latitude,
          lon: c.longitude,
          accuracyM: Number.isFinite(c.accuracy) ? c.accuracy : null,
          speedMps: c.speed != null && Number.isFinite(c.speed) ? c.speed : null,
          headingDeg: c.heading != null && Number.isFinite(c.heading) ? c.heading : null,
          altitudeM: c.altitude != null && Number.isFinite(c.altitude) ? c.altitude : null,
          provenance: 'measured',
          sourceId: this.id,
        });
      },
      (err) => {
        if (err.code === 1) {
          handlers.onStatus({ state: 'error', detail: 'Autorisation de localisation refusée' });
        } else if (err.code === 3) {
          handlers.onStatus({ state: 'degraded', detail: 'Aucune position reçue (délai dépassé)' });
        } else {
          handlers.onStatus({ state: 'degraded', detail: 'Position indisponible (signal GPS ?)' });
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    );
  }

  stop(): void {
    if (this.watchId !== null) {
      this.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }
}

/** Origine arbitraire de la boucle simulée. Ne correspond à aucun lieu de l'utilisateur. */
export const SIMULATION_ORIGIN: LatLon = { lat: 48.8566, lon: 2.3522 };

/** Boucle fermée synthétique (~7 km) autour d'une origine, déterministe. */
export function buildSimulatedLoop(origin: LatLon = SIMULATION_ORIGIN): LatLon[] {
  const vertices: LatLon[] = [];
  const count = 14;
  for (let i = 0; i < count; i++) {
    const bearing = (360 / count) * i;
    const radius = 900 + 320 * Math.sin(i * 1.7) + 180 * Math.cos(i * 2.3);
    vertices.push(destinationPoint(origin, bearing, radius));
  }
  vertices.push(vertices[0]!);
  return vertices;
}

/**
 * Source simulée : parcourt une boucle synthétique à la vitesse du cycle de conduite.
 * Toutes ses positions portent `provenance: 'simulated'`.
 */
export class SimulatedRouteSource implements LocationSource {
  readonly id = 'simulated-route';
  readonly kind = 'simulated' as const;
  readonly label = 'Itinéraire simulé';
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly route: LatLon[];
  private readonly cumulative: number[];
  private readonly perimeter: number;
  private travelled = 0;
  private elapsedS = 0;

  constructor(
    private readonly intervalMs = 1000,
    private readonly now: () => number = Date.now,
    origin?: LatLon,
  ) {
    this.route = buildSimulatedLoop(origin);
    this.cumulative = [0];
    for (let i = 1; i < this.route.length; i++) {
      this.cumulative.push(this.cumulative[i - 1]! + haversineMeters(this.route[i - 1]!, this.route[i]!));
    }
    this.perimeter = this.cumulative[this.cumulative.length - 1]!;
  }

  start(handlers: LocationSourceHandlers): void {
    this.stop();
    handlers.onStatus({ state: 'connected', detail: 'Itinéraire simulé actif' });
    const tick = () => {
      const dt = this.intervalMs / 1000;
      this.elapsedS += dt;
      const speedKmh = cycleSpeedKmh(this.elapsedS);
      const speedMps = speedKmh / 3.6;
      this.travelled = (this.travelled + speedMps * dt) % this.perimeter;
      handlers.onFix(this.fixAt(this.travelled, speedMps));
    };
    tick();
    this.timer = setInterval(tick, this.intervalMs);
  }

  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private fixAt(distance: number, speedMps: number): LocationFix {
    let i = 1;
    while (i < this.cumulative.length - 1 && this.cumulative[i]! < distance) i++;
    const a = this.route[i - 1]!;
    const b = this.route[i]!;
    const segLen = this.cumulative[i]! - this.cumulative[i - 1]!;
    const t = segLen > 0 ? (distance - this.cumulative[i - 1]!) / segLen : 0;
    const p = interpolate(a, b, t);
    return {
      timestamp: this.now(),
      lat: p.lat,
      lon: p.lon,
      accuracyM: 5,
      speedMps,
      headingDeg: bearingDeg(a, b),
      altitudeM: 35,
      provenance: 'simulated',
      sourceId: this.id,
    };
  }
}
