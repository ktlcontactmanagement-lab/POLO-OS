import { isUuid } from '../../core/ids';
import { TRIP_SCHEMA, type TrackPoint, type TripRecord } from './model';
import type { TripRepository } from './repository';

/**
 * Export / import des trajets.
 *  - JSON « polo-os.trips-export » v1 : format complet, réimportable, documenté.
 *  - GPX 1.1 : format standard lisible par la plupart des logiciels cartographiques.
 * Spécification : docs/data/DATA_FORMATS.md.
 */

export const EXPORT_FORMAT = 'polo-os.trips-export' as const;
export const EXPORT_VERSION = 1 as const;

export type ExportedPoint = Omit<TrackPoint, 'tripId'>;

export interface TripsExport {
  format: typeof EXPORT_FORMAT;
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  generator: { name: 'Polo OS'; version: string };
  trips: { trip: TripRecord; points: ExportedPoint[] }[];
}

export async function buildJsonExport(
  repo: TripRepository,
  tripIds: readonly string[] | 'all',
  appVersion: string,
  now: number = Date.now(),
): Promise<TripsExport> {
  const trips = tripIds === 'all' ? await repo.listTrips() : (await Promise.all(tripIds.map((id) => repo.getTrip(id)))).filter((t): t is TripRecord => !!t);
  const entries = [];
  for (const trip of trips) {
    const points = (await repo.getPoints(trip.id)).map(({ tripId: _tripId, ...rest }) => rest);
    entries.push({ trip, points });
  }
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date(now).toISOString(),
    generator: { name: 'Polo OS', version: appVersion },
    trips: entries,
  };
}

function xml(text: string): string {
  return text.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);
}

export function buildGpx(entries: TripsExport['trips'], appVersion: string, now: number = Date.now()): string {
  const out: string[] = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>');
  out.push(
    `<gpx version="1.1" creator="Polo OS ${xml(appVersion)}" xmlns="http://www.topografix.com/GPX/1/1" ` +
      'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ' +
      'xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">',
  );
  out.push(`  <metadata><time>${new Date(now).toISOString()}</time></metadata>`);
  for (const { trip, points } of entries) {
    const sim = trip.provenance === 'simulated';
    out.push('  <trk>');
    out.push(`    <name>${xml(`${sim ? '[SIMULATION] ' : ''}Trajet ${new Date(trip.startedAt).toISOString()}`)}</name>`);
    out.push(`    <desc>${xml(`id=${trip.id}; provenance=${trip.provenance}; source=${trip.locationSourceId}`)}</desc>`);
    out.push(`    <type>${sim ? 'simulated' : 'measured'}</type>`);
    out.push('    <trkseg>');
    for (const p of points) {
      const ele = p.altitudeM !== null ? `<ele>${p.altitudeM.toFixed(1)}</ele>` : '';
      out.push(`      <trkpt lat="${p.lat.toFixed(7)}" lon="${p.lon.toFixed(7)}">${ele}<time>${new Date(p.t).toISOString()}</time></trkpt>`);
    }
    out.push('    </trkseg>');
    out.push('  </trk>');
  }
  out.push('</gpx>');
  return out.join('\n');
}

export interface ImportResult {
  imported: number;
  /** Trajets déjà présents (même UUID) : ignorés, jamais écrasés. */
  duplicates: number;
  invalid: number;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isNumOrNull = (v: unknown) => v === null || isNum(v);

export function validateTrip(value: unknown): value is TripRecord {
  if (!value || typeof value !== 'object') return false;
  const t = value as Record<string, unknown>;
  const dist = t.distance as Record<string, unknown> | undefined;
  return (
    isUuid(t.id) &&
    t.schema === TRIP_SCHEMA &&
    (t.status === 'recording' || t.status === 'completed' || t.status === 'interrupted') &&
    (t.provenance === 'measured' || t.provenance === 'simulated') &&
    typeof t.locationSourceId === 'string' &&
    isNum(t.startedAt) &&
    isNumOrNull(t.endedAt) &&
    !!dist &&
    isNum(dist.measuredM) &&
    isNum(dist.estimatedGapM)
  );
}

function validatePoint(value: unknown): value is ExportedPoint {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  return isNum(p.seq) && isNum(p.t) && isNum(p.lat) && isNum(p.lon) && Math.abs(p.lat as number) <= 90 && Math.abs(p.lon as number) <= 180;
}

/**
 * Importe un export JSON. Déduplication par UUID : un trajet existant n'est jamais modifié.
 * Un trajet importé encore « en cours » est marqué « interrompu ».
 */
export async function importJson(repo: TripRepository, text: string, now: number = Date.now()): Promise<ImportResult> {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Fichier illisible : JSON invalide');
  }
  const bundle = data as Partial<TripsExport>;
  if (bundle?.format !== EXPORT_FORMAT) throw new Error('Format non reconnu (attendu : export Polo OS)');
  if (bundle.version !== EXPORT_VERSION) throw new Error(`Version d’export non prise en charge : ${String(bundle.version)}`);
  if (!Array.isArray(bundle.trips)) throw new Error('Export sans liste de trajets');

  const result: ImportResult = { imported: 0, duplicates: 0, invalid: 0 };
  for (const entry of bundle.trips) {
    const trip = (entry as { trip?: unknown })?.trip;
    if (!validateTrip(trip)) {
      result.invalid++;
      continue;
    }
    if (await repo.getTrip(trip.id)) {
      result.duplicates++;
      continue;
    }
    const rawPoints = Array.isArray((entry as { points?: unknown }).points) ? (entry as { points: unknown[] }).points : [];
    const points: TrackPoint[] = rawPoints.filter(validatePoint).map((p) => ({
      tripId: trip.id,
      seq: p.seq,
      t: p.t,
      lat: p.lat,
      lon: p.lon,
      accuracyM: p.accuracyM ?? null,
      speedKmh: p.speedKmh ?? null,
      headingDeg: p.headingDeg ?? null,
      altitudeM: p.altitudeM ?? null,
    }));
    const added = await repo.appendPoints(points);
    const normalized: TripRecord =
      trip.status === 'recording'
        ? { ...trip, status: 'interrupted', endedAt: trip.lastFixAt ?? trip.startedAt, endReason: 'recovered', updatedAt: now }
        : trip;
    await repo.saveTrip({ ...normalized, storedPointCount: added });
    result.imported++;
  }
  return result;
}
