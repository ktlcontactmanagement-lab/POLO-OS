/**
 * Modèle de données des trajets — format stable, versionné et documenté
 * (docs/data/DATA_FORMATS.md). Les identifiants sont des UUID v4 conservés à l'export.
 */

export const TRIP_SCHEMA = 'polo-os.trip/1' as const;

export type TripStatus = 'recording' | 'completed' | 'interrupted';
export type TripEndReason = 'manual' | 'auto-stop' | 'source-changed' | 'recovered' | 'recording-disabled';

export interface TripDistance {
  /** Somme des segments entre positions consécutives valides (mesure GPS). */
  measuredM: number;
  /**
   * Segments franchissant une coupure de réception (> GAP_MS) : ligne droite entre les deux
   * positions encadrantes, donc une ESTIMATION (sous-évaluée en virage).
   */
  estimatedGapM: number;
}

export interface TripEndpoint {
  lat: number;
  lon: number;
  timestamp: number;
}

export interface TripRecord {
  id: string;
  schema: typeof TRIP_SCHEMA;
  status: TripStatus;
  /** `simulated` si les positions viennent d'une source simulée. Jamais mélangé. */
  provenance: 'measured' | 'simulated';
  /** Identifiant de la source de position (ex. `device-geolocation`). */
  locationSourceId: string;
  startedAt: number;
  endedAt: number | null;
  lastFixAt: number | null;
  /** Décalage horaire local au démarrage (minutes, convention `Date#getTimezoneOffset`). */
  timezoneOffsetMin: number;
  distance: TripDistance;
  /** Temps passé au-dessus du seuil de mouvement (ms). */
  movingTimeMs: number;
  maxSpeedKmh: number | null;
  /** Nombre de positions acceptées / effectivement enregistrées. */
  fixCount: number;
  storedPointCount: number;
  /** Faux si l'utilisateur a désactivé l'enregistrement des coordonnées. */
  trackStored: boolean;
  start: TripEndpoint | null;
  end: TripEndpoint | null;
  endReason: TripEndReason | null;
  createdAt: number;
  updatedAt: number;
}

export interface TrackPoint {
  tripId: string;
  /** Numéro d'ordre croissant dans le trajet ; (tripId, seq) est unique. */
  seq: number;
  t: number;
  lat: number;
  lon: number;
  accuracyM: number | null;
  speedKmh: number | null;
  headingDeg: number | null;
  altitudeM: number | null;
}

export function tripDistanceM(trip: Pick<TripRecord, 'distance'>): number {
  return trip.distance.measuredM + trip.distance.estimatedGapM;
}

export function tripDurationMs(trip: Pick<TripRecord, 'startedAt' | 'endedAt' | 'lastFixAt'>, now: number): number {
  const end = trip.endedAt ?? (trip.lastFixAt !== null ? Math.max(trip.lastFixAt, now) : now);
  return Math.max(0, end - trip.startedAt);
}
