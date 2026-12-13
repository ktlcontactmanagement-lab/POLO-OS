import { describe, expect, it } from 'vitest';
import { createId } from '../src/core/ids';
import { DB_NAME, IndexedDbTripRepository } from '../src/modules/storage/indexedDb';
import type { TrackPoint } from '../src/modules/trips/model';
import { makeTrip } from './helpers';
import { MemoryTripRepository, type TripRepository } from '../src/modules/trips/repository';

function points(tripId: string, count: number, from = 0): TrackPoint[] {
  return Array.from({ length: count }, (_, i) => ({
    tripId,
    seq: from + i,
    t: 1_700_000_000_000 + (from + i) * 1000,
    lat: 45 + (from + i) * 1e-4,
    lon: 5,
    accuracyM: 5,
    speedKmh: 30,
    headingDeg: 0,
    altitudeM: null,
  }));
}

let dbCounter = 0;
const factories: [string, () => Promise<TripRepository>][] = [
  ['mémoire', async () => new MemoryTripRepository()],
  ['IndexedDB', async () => IndexedDbTripRepository.open(indexedDB, `test-db-${++dbCounter}`)],
];

describe.each(factories)('Contrat TripRepository (%s)', (_name, create) => {
  it('enregistre, relit et trie les trajets du plus récent au plus ancien', async () => {
    const repo = await create();
    const old = makeTrip({ startedAt: 1000 });
    const recent = makeTrip({ startedAt: 5000 });
    await repo.saveTrip(old);
    await repo.saveTrip(recent);
    expect((await repo.listTrips()).map((t) => t.id)).toEqual([recent.id, old.id]);
    expect(await repo.getTrip(old.id)).toEqual(old);
    expect(await repo.getTrip(createId())).toBeUndefined();
    repo.close();
  });

  it('remplace un trajet existant (même UUID) sans le dupliquer', async () => {
    const repo = await create();
    const trip = makeTrip({ status: 'recording', endedAt: null });
    await repo.saveTrip(trip);
    await repo.saveTrip({ ...trip, status: 'completed', endedAt: 42 });
    const all = await repo.listTrips();
    expect(all).toHaveLength(1);
    expect(all[0]!.status).toBe('completed');
    repo.close();
  });

  it('ajoute les points de façon idempotente (déduplication tripId+seq)', async () => {
    const repo = await create();
    const trip = makeTrip();
    await repo.saveTrip(trip);
    expect(await repo.appendPoints(points(trip.id, 10))).toBe(10);
    expect(await repo.appendPoints(points(trip.id, 10, 5))).toBe(5);
    const stored = await repo.getPoints(trip.id);
    expect(stored.map((p) => p.seq)).toEqual([...Array(15).keys()]);
    repo.close();
  });

  it('isole les points de chaque trajet', async () => {
    const repo = await create();
    const a = makeTrip();
    const b = makeTrip();
    await repo.saveTrip(a);
    await repo.saveTrip(b);
    await repo.appendPoints(points(a.id, 3));
    await repo.appendPoints(points(b.id, 7));
    expect(await repo.getPoints(a.id)).toHaveLength(3);
    expect(await repo.getPoints(b.id)).toHaveLength(7);
    repo.close();
  });

  it('retrouve les trajets restés ouverts', async () => {
    const repo = await create();
    const open = makeTrip({ status: 'recording', endedAt: null });
    await repo.saveTrip(open);
    await repo.saveTrip(makeTrip());
    expect((await repo.findOpenTrips()).map((t) => t.id)).toEqual([open.id]);
    repo.close();
  });

  it('supprime un trajet et ses points sur demande explicite', async () => {
    const repo = await create();
    const a = makeTrip();
    const b = makeTrip();
    await repo.saveTrip(a);
    await repo.saveTrip(b);
    await repo.appendPoints(points(a.id, 4));
    await repo.appendPoints(points(b.id, 4));
    await repo.deleteTrip(a.id);
    expect(await repo.getTrip(a.id)).toBeUndefined();
    expect(await repo.getPoints(a.id)).toHaveLength(0);
    expect(await repo.getPoints(b.id)).toHaveLength(4);
    await repo.deleteAllTrips();
    expect(await repo.listTrips()).toHaveLength(0);
    repo.close();
  });
});

describe('Persistance IndexedDB', () => {
  it('conserve les trajets et points après fermeture et réouverture (redémarrage)', async () => {
    const name = `persist-${Date.now()}`;
    const first = await IndexedDbTripRepository.open(indexedDB, name);
    const trip = makeTrip();
    await first.saveTrip(trip);
    await first.appendPoints(points(trip.id, 25));
    first.close();

    const second = await IndexedDbTripRepository.open(indexedDB, name);
    expect(await second.getTrip(trip.id)).toEqual(trip);
    expect(await second.getPoints(trip.id)).toHaveLength(25);
    second.close();
  });

  it('utilise le nom de base documenté', () => {
    expect(DB_NAME).toBe('polo-os-data');
  });
});
