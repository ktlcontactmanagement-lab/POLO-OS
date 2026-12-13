import type { SerialLink } from '../hardware/serialLink';
import { LineSplitter } from '../hardware/serialLink';
import type { LocationFix, LocationSource, LocationSourceHandlers } from './types';

/**
 * Analyseur NMEA 0183 pour récepteurs GPS série/USB (ex. modules u-blox).
 * Phrases prises en charge : RMC (position, vitesse, cap, date) et GGA (qualité, altitude, HDOP).
 */

export interface RmcSentence {
  type: 'RMC';
  talker: string;
  timestamp: number | null;
  valid: boolean;
  lat: number | null;
  lon: number | null;
  speedKnots: number | null;
  courseDeg: number | null;
}

export interface GgaSentence {
  type: 'GGA';
  talker: string;
  fixQuality: number;
  satellites: number | null;
  hdop: number | null;
  altitudeM: number | null;
  lat: number | null;
  lon: number | null;
}

export type NmeaSentence = RmcSentence | GgaSentence;

export function nmeaChecksumOk(line: string): boolean {
  const star = line.lastIndexOf('*');
  if (!line.startsWith('$') || star < 0 || star + 3 > line.length) return false;
  let sum = 0;
  for (let i = 1; i < star; i++) sum ^= line.charCodeAt(i);
  const expected = parseInt(line.slice(star + 1, star + 3), 16);
  return Number.isFinite(expected) && sum === expected;
}

function parseCoord(value: string | undefined, hemi: string | undefined, degDigits: number): number | null {
  if (!value || !hemi) return null;
  const deg = parseInt(value.slice(0, degDigits), 10);
  const min = parseFloat(value.slice(degDigits));
  if (!Number.isFinite(deg) || !Number.isFinite(min)) return null;
  const v = deg + min / 60;
  return hemi === 'S' || hemi === 'W' ? -v : v;
}

function num(value: string | undefined): number | null {
  if (value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function parseUtc(date: string | undefined, time: string | undefined): number | null {
  if (!date || !time || date.length < 6 || time.length < 6) return null;
  const dd = Number(date.slice(0, 2));
  const mo = Number(date.slice(2, 4));
  const yy = Number(date.slice(4, 6));
  const hh = Number(time.slice(0, 2));
  const mi = Number(time.slice(2, 4));
  const ss = Number(time.slice(4));
  if ([dd, mo, yy, hh, mi, ss].some((n) => !Number.isFinite(n))) return null;
  // NMEA n'indique que deux chiffres d'année : pivot à 80 (80-99 → 19xx, 00-79 → 20xx).
  const year = yy >= 80 ? 1900 + yy : 2000 + yy;
  return Date.UTC(year, mo - 1, dd, hh, mi, 0) + Math.round(ss * 1000);
}

/** Analyse une ligne NMEA. Retourne `null` si la ligne est invalide ou non prise en charge. */
export function parseNmeaSentence(line: string): NmeaSentence | null {
  const trimmed = line.trim();
  if (!nmeaChecksumOk(trimmed)) return null;
  const body = trimmed.slice(1, trimmed.lastIndexOf('*'));
  const f = body.split(',');
  const head = f[0] ?? '';
  const talker = head.slice(0, 2);
  const kind = head.slice(2);
  if (kind === 'RMC') {
    return {
      type: 'RMC',
      talker,
      timestamp: parseUtc(f[9], f[1]),
      valid: f[2] === 'A',
      lat: parseCoord(f[3], f[4], 2),
      lon: parseCoord(f[5], f[6], 3),
      speedKnots: num(f[7]),
      courseDeg: num(f[8]),
    };
  }
  if (kind === 'GGA') {
    return {
      type: 'GGA',
      talker,
      fixQuality: num(f[6]) ?? 0,
      satellites: num(f[7]),
      hdop: num(f[8]),
      altitudeM: num(f[9]),
      lat: parseCoord(f[2], f[3], 2),
      lon: parseCoord(f[4], f[5], 3),
    };
  }
  return null;
}

const KNOT_TO_MPS = 0.514444;
/**
 * Approximation documentée : incertitude ≈ HDOP × 5 m (erreur de pseudo-distance typique).
 * C'est une estimation, pas une mesure de précision.
 */
export const HDOP_TO_METERS = 5;

/**
 * Source de position NMEA sur un lien série (Web Serial en développement, USB natif plus tard).
 * Émet une position à chaque phrase RMC valide, complétée par la dernière GGA reçue.
 */
export class NmeaLocationSource implements LocationSource {
  readonly id = 'nmea-serial';
  readonly label: string;
  private lastGga: GgaSentence | null = null;
  private unsubs: (() => void)[] = [];

  constructor(private readonly link: SerialLink) {
    this.label = `Récepteur NMEA (${link.label})`;
  }

  get kind() {
    return this.link.kind;
  }

  start(handlers: LocationSourceHandlers): void {
    this.stop();
    const splitter = new LineSplitter(/\r?\n/);
    handlers.onStatus({ state: 'connecting', detail: 'Ouverture du port série…' });
    this.unsubs.push(
      this.link.onData((chunk) => {
        for (const line of splitter.push(chunk)) this.handleLine(line, handlers);
      }),
      this.link.onClose((reason) => handlers.onStatus({ state: 'disconnected', detail: reason })),
    );
    this.link
      .open()
      .then(() => handlers.onStatus({ state: 'connected', detail: 'Récepteur NMEA connecté' }))
      .catch((e: unknown) => handlers.onStatus({ state: 'error', detail: e instanceof Error ? e.message : String(e) }));
  }

  stop(): void {
    for (const u of this.unsubs) u();
    this.unsubs = [];
    void this.link.close().catch(() => undefined);
  }

  /** Exposé pour les tests : traite une ligne NMEA. */
  handleLine(line: string, handlers: LocationSourceHandlers): void {
    const s = parseNmeaSentence(line);
    if (!s) return;
    if (s.type === 'GGA') {
      this.lastGga = s;
      return;
    }
    if (!s.valid || s.lat === null || s.lon === null || s.timestamp === null) {
      handlers.onStatus({ state: 'degraded', detail: 'Récepteur NMEA sans position valide' });
      return;
    }
    const gga = this.lastGga;
    handlers.onFix({
      timestamp: s.timestamp,
      lat: s.lat,
      lon: s.lon,
      accuracyM: gga?.hdop != null ? gga.hdop * HDOP_TO_METERS : null,
      speedMps: s.speedKnots != null ? s.speedKnots * KNOT_TO_MPS : null,
      headingDeg: s.courseDeg,
      altitudeM: gga?.altitudeM ?? null,
      provenance: this.link.kind === 'simulated' ? 'simulated' : 'measured',
      sourceId: this.id,
    } satisfies LocationFix);
  }
}
