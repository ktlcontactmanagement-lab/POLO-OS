import type { LinkStatus, Provenance, SourceKind } from '../../core/types';

/** Une position reçue d'une source de localisation. */
export interface LocationFix {
  /** Horodatage de la position (epoch ms), fourni par la source. */
  timestamp: number;
  lat: number;
  lon: number;
  /** Rayon d'incertitude horizontale estimé (m), si fourni. */
  accuracyM: number | null;
  /** Vitesse sol fournie par le récepteur (m/s), si disponible. */
  speedMps: number | null;
  headingDeg: number | null;
  altitudeM: number | null;
  provenance: Extract<Provenance, 'measured' | 'simulated'>;
  /** Identifiant de la source (ex. `device-geolocation`, `simulated-route`, `nmea-serial`). */
  sourceId: string;
}

export interface LocationSourceHandlers {
  onFix(fix: LocationFix): void;
  onStatus(status: Omit<LinkStatus, 'since'>): void;
}

/** Contrat commun à toutes les sources de position. */
export interface LocationSource {
  readonly id: string;
  readonly kind: SourceKind;
  readonly label: string;
  start(handlers: LocationSourceHandlers): void;
  stop(): void;
}
