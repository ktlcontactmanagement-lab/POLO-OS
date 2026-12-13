import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/core/settings';
import type { Reading } from '../src/core/types';
import { describeEnvironment, parseUserAgent, type ProbeEnvironment } from '../src/modules/diagnostics/probe';
import { describeDtc } from '../src/modules/obd/dtc';
import { EXPORT_FORMAT, buildGpx, buildJsonExport, importJson } from '../src/modules/trips/exchange';
import { MemoryTripRepository } from '../src/modules/trips/repository';
import { evaluateAlerts } from '../src/modules/vehicle/alerts';
import { VehicleDataService, isStale } from '../src/modules/vehicle/vehicleData';
import { fix, makeTrip } from './helpers';

const reading = (value: number, timestamp: number, extra: Partial<Reading> = {}): Reading => ({
  value,
  unit: '',
  timestamp,
  source: 'obd',
  provenance: 'measured',
  ...extra,
});

describe('Export / import des trajets', () => {
  async function seeded() {
    const repo = new MemoryTripRepository();
    const real = makeTrip({ startedAt: 2000 });
    const sim = makeTrip({ startedAt: 1000, provenance: 'simulated', locationSourceId: 'simulated-route' });
    await repo.saveTrip(real);
    await repo.saveTrip(sim);
    await repo.appendPoints([
      { tripId: real.id, seq: 0, t: 2000, lat: 45, lon: 5, accuracyM: 4, speedKmh: 10, headingDeg: 0, altitudeM: 200 },
      { tripId: real.id, seq: 1, t: 3000, lat: 45.0001, lon: 5, accuracyM: 4, speedKmh: 12, headingDeg: 0, altitudeM: null },
    ]);
    return { repo, real, sim };
  }

  it('exporte en JSON puis réimporte à l’identique dans une base vide', async () => {
    const { repo, real } = await seeded();
    const bundle = await buildJsonExport(repo, 'all', '0.1.0', 0);
    expect(bundle.format).toBe(EXPORT_FORMAT);
    expect(bundle.trips).toHaveLength(2);
    const target = new MemoryTripRepository();
    const result = await importJson(target, JSON.stringify(bundle));
    expect(result).toEqual({ imported: 2, duplicates: 0, invalid: 0 });
    expect(await target.getTrip(real.id)).toEqual({ ...real, storedPointCount: 2 });
    expect(await target.getPoints(real.id)).toEqual(await repo.getPoints(real.id));
  });

  it('déduplique par UUID sans écraser l’existant', async () => {
    const { repo, real } = await seeded();
    const bundle = await buildJsonExport(repo, [real.id], '0.1.0');
    bundle.trips[0]!.trip.distance.measuredM = 999_999;
    const result = await importJson(repo, JSON.stringify(bundle));
    expect(result).toEqual({ imported: 0, duplicates: 1, invalid: 0 });
    expect((await repo.getTrip(real.id))!.distance.measuredM).toBe(real.distance.measuredM);
  });

  it('ignore les entrées invalides et refuse les formats inconnus', async () => {
    const repo = new MemoryTripRepository();
    const ok = makeTrip();
    const text = JSON.stringify({
      format: EXPORT_FORMAT,
      version: 1,
      trips: [{ trip: { ...ok, id: 'pas-un-uuid' }, points: [] }, { trip: ok, points: [{ seq: 0, t: 1, lat: 999, lon: 0 }] }],
    });
    expect(await importJson(repo, text)).toEqual({ imported: 1, duplicates: 0, invalid: 1 });
    expect(await repo.getPoints(ok.id)).toHaveLength(0);
    await expect(importJson(repo, '{"format":"autre"}')).rejects.toThrow(/non reconnu/);
    await expect(importJson(repo, 'xx')).rejects.toThrow(/JSON invalide/);
  });

  it('marque « interrompu » un trajet importé encore en cours', async () => {
    const repo = new MemoryTripRepository();
    const open = makeTrip({ status: 'recording', endedAt: null });
    await importJson(repo, JSON.stringify({ format: EXPORT_FORMAT, version: 1, trips: [{ trip: open, points: [] }] }));
    expect((await repo.getTrip(open.id))!.status).toBe('interrupted');
  });

  it('produit un GPX 1.1 bien formé qui signale la simulation', async () => {
    const { repo } = await seeded();
    const bundle = await buildJsonExport(repo, 'all', '0.1.0&<test>');
    const gpx = buildGpx(bundle.trips, '0.1.0&<test>', 0);
    expect(gpx).toContain('<gpx version="1.1" creator="Polo OS 0.1.0&amp;&lt;test&gt;"');
    expect(gpx).toContain('[SIMULATION]');
    expect(gpx).toContain('<type>simulated</type>');
    expect(gpx.match(/<trkpt /g)).toHaveLength(2);
    expect(gpx).toContain('<ele>200.0</ele>');
    expect(gpx.trim().endsWith('</gpx>')).toBe(true);
  });
});

describe('Données véhicule', () => {
  it('garde vitesses GPS et OBD distinctes', () => {
    const v = new VehicleDataService();
    v.ingest('speedObd', reading(48, 1000, { unit: 'km/h' }));
    v.ingestFix(fix({ timestamp: 1000, speedMps: 50 / 3.6 }));
    const s = v.snapshot.get();
    expect(s.speedObd?.value).toBe(48);
    expect(s.speedGps?.value).toBeCloseTo(50);
    expect(s.speedGps?.source).toBe('gps');
  });

  it('marque « estimée » une vitesse calculée entre deux positions', () => {
    const v = new VehicleDataService();
    v.ingestFix(fix({ timestamp: 1000 }));
    v.ingestFix(fix({ timestamp: 2000, lat: 45 + 10 / 111_195 }));
    const speed = v.snapshot.get().speedGps!;
    expect(speed.provenance).toBe('estimated');
    expect(speed.source).toBe('computed');
    expect(speed.value).toBeCloseTo(36, 0);
  });

  it('détecte les valeurs périmées et vide une source', () => {
    const v = new VehicleDataService();
    v.ingest('rpm', reading(800, 0));
    v.ingest('adapterVoltage', reading(14, 0, { source: 'adapter' }));
    expect(isStale('rpm', v.snapshot.get().rpm!, 4_000)).toBe(false);
    expect(isStale('rpm', v.snapshot.get().rpm!, 6_000)).toBe(true);
    v.clearSource('obd');
    expect(v.snapshot.get().rpm).toBeUndefined();
    expect(v.snapshot.get().adapterVoltage).toBeDefined();
  });
});

describe('Alertes techniques', () => {
  const base = { obdPhase: 'connected' as const, monitor: null, dtcs: null, thresholds: DEFAULT_SETTINGS.alerts, now: 10_000 };

  it('alerte sur température et tension uniquement si les valeurs sont fraîches', () => {
    const hot = evaluateAlerts({ ...base, snapshot: { coolantTemp: reading(118, 9_000), adapterVoltage: reading(11.2, 9_000) } });
    expect(hot.map((a) => a.id)).toEqual(['coolant-high', 'voltage-low']);
    const stale = evaluateAlerts({ ...base, now: 100_000, snapshot: { coolantTemp: reading(118, 9_000) } });
    expect(stale).toHaveLength(0);
  });

  it('remonte MIL et codes défaut avec leur provenance, triés par gravité', () => {
    const alerts = evaluateAlerts({
      ...base,
      snapshot: {},
      monitor: { milOn: true, dtcCount: 1 },
      dtcs: { stored: [describeDtc('P0301')], pending: [describeDtc('P0128')], readAt: 1, provenance: 'simulated' },
    });
    expect(alerts.map((a) => a.id)).toEqual(['mil-on', 'dtc-stored', 'dtc-pending']);
    expect(alerts.every((a) => a.provenance === 'simulated')).toBe(true);
  });

  it('n’invente aucune alerte sans données', () => {
    expect(evaluateAlerts({ ...base, snapshot: {} })).toEqual([]);
  });
});

describe('Sonde système', () => {
  it('lit Android, modèle et version du WebView', () => {
    const ua =
      'Mozilla/5.0 (Linux; Android 10; T3-V1 Build/QP1A.190711.020; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/83.0.4103.106 Mobile Safari/537.36';
    expect(parseUserAgent(ua)).toEqual({
      androidVersion: '10',
      deviceModel: 'T3-V1',
      chromiumVersion: '83.0.4103.106',
      chromiumMajor: 83,
      isWebView: true,
    });
  });

  it('ignore le modèle réduit « K » des navigateurs récents', () => {
    const ua = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
    expect(parseUserAgent(ua).deviceModel).toBeNull();
  });

  it('signale un WebView trop ancien et les informations manquantes', () => {
    const env: ProbeEnvironment = {
      userAgent: 'Mozilla/5.0 (Linux; Android 9; X; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/70.0.0.0 Mobile Safari/537.36',
      platformName: 'test',
      screen: { width: 1024, height: 600 },
      viewport: { width: 1024, height: 552 },
      devicePixelRatio: 1,
      hardwareConcurrency: null,
      deviceMemoryGb: null,
      language: 'fr-FR',
      timeZone: 'Europe/Paris',
      online: false,
      storage: null,
      persisted: false,
      capabilities: { indexedDb: true, geolocation: true, webSerial: false, serviceWorker: false },
    };
    const entries = Object.fromEntries(describeEnvironment(env).map((e) => [e.key, e]));
    expect(entries.webview!.status).toBe('warning');
    expect(entries.cpu!.value).toBe('Non communiqué');
    expect(entries.physical!.value).toBe('1024 × 600');
    expect(entries.persisted!.status).toBe('warning');
  });
});
