import type { TrackPoint, TripRecord } from '../trips/model';
import type { TripRepository } from '../trips/repository';

/**
 * Base IndexedDB « polo-os-data ».
 *
 * Migrations : uniquement ADDITIVES (ajout de magasins ou d'index). Aucune migration ne
 * supprime ni ne réécrit de données existantes. Toute évolution incrémente DB_VERSION et
 * ajoute une étape dans `MIGRATIONS`.
 */
export const DB_NAME = 'polo-os-data';
export const DB_VERSION = 1;

const TRIPS = 'trips';
const POINTS = 'trackPoints';

const MIGRATIONS: Record<number, (db: IDBDatabase) => void> = {
  1: (db) => {
    const trips = db.createObjectStore(TRIPS, { keyPath: 'id' });
    trips.createIndex('byStartedAt', 'startedAt');
    trips.createIndex('byStatus', 'status');
    const points = db.createObjectStore(POINTS, { keyPath: ['tripId', 'seq'] });
    points.createIndex('byTrip', 'tripId');
  },
};

export function openPoloDatabase(factory: IDBFactory, name = DB_NAME): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = factory.open(name, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = req.result;
      const from = event.oldVersion;
      for (let v = from + 1; v <= DB_VERSION; v++) MIGRATIONS[v]?.(db);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Ouverture IndexedDB impossible'));
    req.onblocked = () => reject(new Error('Base IndexedDB bloquée par une autre instance'));
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Transaction IndexedDB échouée'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaction IndexedDB annulée'));
  });
}

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Requête IndexedDB échouée'));
  });
}

export class IndexedDbTripRepository implements TripRepository {
  constructor(private readonly db: IDBDatabase) {}

  static async open(factory: IDBFactory, name?: string): Promise<IndexedDbTripRepository> {
    return new IndexedDbTripRepository(await openPoloDatabase(factory, name));
  }

  async saveTrip(trip: TripRecord): Promise<void> {
    const tx = this.db.transaction(TRIPS, 'readwrite');
    tx.objectStore(TRIPS).put(trip);
    await done(tx);
  }

  async appendPoints(points: readonly TrackPoint[]): Promise<number> {
    if (points.length === 0) return 0;
    const tx = this.db.transaction(POINTS, 'readwrite');
    const store = tx.objectStore(POINTS);
    let added = 0;
    for (const p of points) {
      // `add` échoue sur clé existante : on vérifie d'abord pour rester idempotent.
      const existing = store.getKey([p.tripId, p.seq]);
      existing.onsuccess = () => {
        if (existing.result === undefined) {
          store.add(p);
          added++;
        }
      };
    }
    await done(tx);
    return added;
  }

  async getTrip(id: string): Promise<TripRecord | undefined> {
    const tx = this.db.transaction(TRIPS, 'readonly');
    return (await request(tx.objectStore(TRIPS).get(id))) as TripRecord | undefined;
  }

  async listTrips(): Promise<TripRecord[]> {
    const tx = this.db.transaction(TRIPS, 'readonly');
    const all = (await request(tx.objectStore(TRIPS).getAll())) as TripRecord[];
    return all.sort((a, b) => b.startedAt - a.startedAt);
  }

  async getPoints(tripId: string): Promise<TrackPoint[]> {
    const tx = this.db.transaction(POINTS, 'readonly');
    const range = IDBKeyRange.bound([tripId, -Infinity], [tripId, Infinity]);
    return (await request(tx.objectStore(POINTS).getAll(range))) as TrackPoint[];
  }

  async findOpenTrips(): Promise<TripRecord[]> {
    const tx = this.db.transaction(TRIPS, 'readonly');
    return (await request(tx.objectStore(TRIPS).index('byStatus').getAll('recording'))) as TripRecord[];
  }

  async deleteTrip(id: string): Promise<void> {
    const tx = this.db.transaction([TRIPS, POINTS], 'readwrite');
    tx.objectStore(TRIPS).delete(id);
    tx.objectStore(POINTS).delete(IDBKeyRange.bound([id, -Infinity], [id, Infinity]));
    await done(tx);
  }

  async deleteAllTrips(): Promise<void> {
    const tx = this.db.transaction([TRIPS, POINTS], 'readwrite');
    tx.objectStore(TRIPS).clear();
    tx.objectStore(POINTS).clear();
    await done(tx);
  }

  close(): void {
    this.db.close();
  }
}
