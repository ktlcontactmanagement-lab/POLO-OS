import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LocationFix } from '../src/modules/location/types';
import type { TrackPoint, TripRecord } from '../src/modules/trips/model';
import { tripDistanceM } from '../src/modules/trips/model';
import { TripRecorder, type RecorderConfig } from '../src/modules/trips/recorder';
import { MemoryTripRepository, type TripRepository } from '../src/modules/trips/repository';
import { fix, makeTrip, manualClock, straightLine } from './helpers';

const MANUAL: RecorderConfig = { recording: 'manual', storeTrackPoints: true, autoStartSpeedKmh: 8, autoStopAfterMin: 5 };
const AUTO: RecorderConfig = { ...MANUAL, recording: 'auto' };
const SRC = { provenance: 'measured' as const, sourceId: 'test-gps' };

afterEach(() => {
  vi.useRealTimers();
});

async function setup(config: RecorderConfig = MANUAL, repo: TripRepository = new MemoryTripRepository()) {
  const clock = manualClock();
  const recorder = new TripRecorder({ repo, now: clock.now, timezoneOffsetMin: () => -60, flushBatchSize: 20, flushIntervalMs: 10_000 });
  await recorder.configure(config);
  const feed = async (fixes: LocationFix[]) => {
    for (const f of fixes) {
      clock.set(f.timestamp);
      await recorder.handleFix(f);
    }
  };
  return { clock, recorder, repo, feed };
}

describe('TripRecorder — enregistrement manuel', () => {
  it('mesure distance, durée de roulage et points puis persiste à l’arrêt', async () => {
    const { recorder, repo, feed, clock } = await setup();
    const fixes = straightLine(61, { speedKmh: 36 });
    clock.set(fixes[0]!.timestamp);
    await recorder.start(SRC);
    await feed(fixes);
    const done = (await recorder.stop()) as TripRecord;
    expect(done.status).toBe('completed');
    expect(done.endReason).toBe('manual');
    expect(done.distance.measuredM).toBeCloseTo(600, 0);
    expect(done.distance.estimatedGapM).toBe(0);
    expect(done.movingTimeMs).toBe(60_000);
    expect(done.maxSpeedKmh).toBeCloseTo(36, 5);
    expect(done.fixCount).toBe(61);
    expect(done.storedPointCount).toBe(61);
    expect(done.start).not.toBeNull();
    expect(await repo.getPoints(done.id)).toHaveLength(61);
    expect((await repo.getTrip(done.id))?.status).toBe('completed');
    expect(recorder.active).toBeNull();
  });

  it('écrit par lots pendant le trajet (pas seulement à l’arrêt)', async () => {
    const { recorder, repo, feed, clock } = await setup();
    const fixes = straightLine(25);
    clock.set(fixes[0]!.timestamp);
    const trip = await recorder.start(SRC);
    await feed(fixes);
    expect((await repo.getPoints(trip.id)).length).toBeGreaterThanOrEqual(20);
  });

  it('rejette précision insuffisante, doublons et sauts invraisemblables', async () => {
    const { recorder, feed, clock } = await setup();
    const base = straightLine(3);
    clock.set(base[0]!.timestamp);
    await recorder.start(SRC);
    await feed(base);
    const last = base[2]!;
    await feed([
      fix({ ...last, timestamp: last.timestamp + 1000, accuracyM: 120 }),
      fix({ ...last }),
      fix({ ...last, timestamp: last.timestamp + 2000, lat: last.lat + 0.5 }),
    ]);
    const { rejected, active } = recorder.state.get();
    expect(rejected).toMatchObject({ accuracy: 1, duplicate: 1, jump: 1 });
    expect(active!.fixCount).toBe(3);
    expect(active!.distance.measuredM).toBeCloseTo(20, 0);
  });

  it('compte comme estimée la distance franchissant une coupure GPS', async () => {
    const { recorder, feed, clock } = await setup();
    const a = straightLine(2, { speedKmh: 36 });
    const after = straightLine(1, { speedKmh: 36, start: a[1]!.timestamp + 60_000 });
    // Position après la coupure : 600 m plus loin.
    const gapFix = { ...after[0]!, lat: a[1]!.lat + 600 / 111_195 };
    clock.set(a[0]!.timestamp);
    await recorder.start(SRC);
    await feed([...a, gapFix]);
    const trip = recorder.active!;
    expect(trip.distance.measuredM).toBeCloseTo(10, 0);
    expect(trip.distance.estimatedGapM).toBeGreaterThan(590);
    expect(tripDistanceM(trip)).toBeGreaterThan(600);
  });

  it('ne mélange jamais positions mesurées et simulées', async () => {
    const { recorder, repo, feed, clock } = await setup();
    const real = straightLine(5);
    clock.set(real[0]!.timestamp);
    const trip = await recorder.start(SRC);
    await feed(real);
    await feed(straightLine(3, { start: real[4]!.timestamp + 1000, provenance: 'simulated', sourceId: 'simulated-route' }));
    const stored = (await repo.getTrip(trip.id))!;
    expect(stored.status).toBe('completed');
    expect(stored.endReason).toBe('source-changed');
    expect(stored.provenance).toBe('measured');
    expect(stored.fixCount).toBe(5);
    expect(recorder.state.get().rejected.source).toBe(1);
    expect(recorder.active).toBeNull();
  });

  it('n’enregistre aucune coordonnée si l’option est désactivée', async () => {
    const { recorder, repo, feed, clock } = await setup({ ...MANUAL, storeTrackPoints: false });
    const fixes = straightLine(30);
    clock.set(fixes[0]!.timestamp);
    await recorder.start(SRC);
    await feed(fixes);
    const done = (await recorder.stop())!;
    expect(done.trackStored).toBe(false);
    expect(done.start).toBeNull();
    expect(done.end).toBeNull();
    expect(done.distance.measuredM).toBeGreaterThan(280);
    expect(await repo.getPoints(done.id)).toHaveLength(0);
  });

  it('refuse de démarrer si l’enregistrement est désactivé', async () => {
    const { recorder, feed } = await setup({ ...MANUAL, recording: 'off' });
    await expect(recorder.start(SRC)).rejects.toThrow(/désactivé/);
    await feed(straightLine(10));
    expect(recorder.active).toBeNull();
  });
});

describe('TripRecorder — mode automatique', () => {
  it('démarre après 3 positions en mouvement et s’arrête après l’inactivité', async () => {
    const { recorder, repo, feed } = await setup(AUTO);
    const t0 = 1_700_000_000_000;
    await feed(straightLine(5, { start: t0, speedKmh: 0 }));
    expect(recorder.active).toBeNull();
    const moving = straightLine(30, { start: t0 + 10_000, speedKmh: 40 });
    await feed(moving);
    const trip = recorder.active!;
    expect(trip).not.toBeNull();
    expect(trip.startedAt).toBe(moving[2]!.timestamp);
    const lastMoving = moving[moving.length - 1]!;
    // Arrêt prolongé : positions immobiles pendant 6 minutes.
    const parked = Array.from({ length: 13 }, (_, i) =>
      fix({ timestamp: lastMoving.timestamp + (i + 1) * 30_000, lat: lastMoving.lat, lon: lastMoving.lon, speedMps: 0 }),
    );
    await feed(parked);
    const done = (await repo.getTrip(trip.id))!;
    expect(done.status).toBe('completed');
    expect(done.endReason).toBe('auto-stop');
    expect(done.endedAt).toBe(lastMoving.timestamp);
    expect(recorder.active).toBeNull();
  });

  it('s’arrête aussi sans nouvelle position (perte GPS en stationnement)', async () => {
    vi.useFakeTimers();
    const { recorder, repo, feed, clock } = await setup(AUTO);
    const moving = straightLine(10, { speedKmh: 40 });
    await feed(moving);
    const id = recorder.active!.id;
    clock.advance(6 * 60_000);
    await vi.advanceTimersByTimeAsync(30_000);
    await recorder.idle();
    expect((await repo.getTrip(id))!.endReason).toBe('auto-stop');
    recorder.dispose();
  });
});

describe('TripRecorder — reprise et robustesse', () => {
  it('reprend un trajet récent et poursuit la numérotation des points', async () => {
    const repo = new MemoryTripRepository();
    const first = await setup(MANUAL, repo);
    const fixes = straightLine(30);
    first.clock.set(fixes[0]!.timestamp);
    const trip = await first.recorder.start(SRC);
    await first.feed(fixes);
    await first.recorder.flush();
    // « Crash » : on abandonne l'instance sans arrêter le trajet.
    const second = await setup(MANUAL, repo);
    second.clock.set(fixes[29]!.timestamp + 60_000);
    const { resumed, closed } = await second.recorder.recover('test-gps');
    expect(resumed?.id).toBe(trip.id);
    expect(closed).toHaveLength(0);
    await second.feed(straightLine(10, { start: fixes[29]!.timestamp + 61_000 }).map((f) => ({ ...f, lat: f.lat + 0.003 })));
    await second.recorder.stop();
    const pts: TrackPoint[] = await repo.getPoints(trip.id);
    const seqs = pts.map((p) => p.seq);
    expect(new Set(seqs).size).toBe(seqs.length);
    expect(pts.length).toBe(40);
  });

  it('ne reprend jamais un trajet si la source active a changé (ex. simulé → réel)', async () => {
    const repo = new MemoryTripRepository();
    const simTrip = makeTrip({ status: 'recording', endedAt: null, provenance: 'simulated', locationSourceId: 'simulated-route', lastFixAt: 1_700_000_000_000, endReason: null });
    await repo.saveTrip(simTrip);
    const { recorder, clock } = await setup(MANUAL, repo);
    clock.set(1_700_000_000_000 + 30_000);
    const { resumed, closed } = await recorder.recover('device-geolocation');
    expect(resumed).toBeNull();
    expect(closed.map((t) => t.id)).toEqual([simTrip.id]);
    expect(recorder.active).toBeNull();
  });

  it('clôture comme « interrompu » un trajet ancien sans rien supprimer', async () => {
    const repo = new MemoryTripRepository();
    const open = makeTrip({ status: 'recording', endedAt: null, lastFixAt: 1_700_000_000_000, endReason: null });
    await repo.saveTrip(open);
    const { recorder, clock } = await setup(MANUAL, repo);
    clock.set(1_700_000_000_000 + 3 * 3600_000);
    const { resumed, closed } = await recorder.recover('test-gps');
    expect(resumed).toBeNull();
    expect(closed.map((t) => t.id)).toEqual([open.id]);
    const stored = (await repo.getTrip(open.id))!;
    expect(stored).toMatchObject({ status: 'interrupted', endedAt: open.lastFixAt, endReason: 'recovered' });
    expect(stored.distance).toEqual(open.distance);
  });

  it('conserve les points en mémoire si le stockage échoue puis les réécrit', async () => {
    const inner = new MemoryTripRepository();
    let failing = true;
    const flaky: TripRepository = Object.assign(Object.create(inner) as TripRepository, {
      appendPoints: async (p: readonly TrackPoint[]) => {
        if (failing) throw new Error('disque plein');
        return inner.appendPoints(p);
      },
    });
    const { recorder, feed, clock } = await setup(MANUAL, flaky);
    const fixes = straightLine(20);
    clock.set(fixes[0]!.timestamp);
    const trip = await recorder.start(SRC);
    await feed(fixes);
    expect(recorder.state.get().lastError).toMatch(/disque plein/);
    expect(recorder.state.get().pendingPoints).toBe(20);
    expect(await inner.getPoints(trip.id)).toHaveLength(0);
    failing = false;
    await recorder.flush();
    expect(recorder.state.get().lastError).toBeNull();
    expect(await inner.getPoints(trip.id)).toHaveLength(20);
  });
});
