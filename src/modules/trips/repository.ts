import type { TrackPoint, TripRecord } from './model';

/**
 * Persistance des trajets. Deux implémentations respectent le même contrat
 * (vérifié par une suite de tests commune) : mémoire (tests) et IndexedDB (application).
 */
export interface TripRepository {
  /** Crée ou remplace le résumé d'un trajet (identifié par son UUID). */
  saveTrip(trip: TripRecord): Promise<void>;
  /** Ajoute des points ; idempotent sur (tripId, seq) : un doublon est ignoré. Retourne le nombre ajouté. */
  appendPoints(points: readonly TrackPoint[]): Promise<number>;
  getTrip(id: string): Promise<TripRecord | undefined>;
  /** Trajets triés du plus récent au plus ancien. */
  listTrips(): Promise<TripRecord[]>;
  getPoints(tripId: string): Promise<TrackPoint[]>;
  /** Trajets restés « en cours » (fermeture inopinée de l'application). */
  findOpenTrips(): Promise<TripRecord[]>;
  /** Suppression explicite demandée par l'utilisateur (trajet et points). */
  deleteTrip(id: string): Promise<void>;
  deleteAllTrips(): Promise<void>;
  close(): void;
}

function sortTrips(trips: TripRecord[]): TripRecord[] {
  return trips.sort((a, b) => b.startedAt - a.startedAt);
}

export class MemoryTripRepository implements TripRepository {
  private readonly trips = new Map<string, TripRecord>();
  private readonly points = new Map<string, Map<number, TrackPoint>>();

  async saveTrip(trip: TripRecord): Promise<void> {
    this.trips.set(trip.id, structuredCopy(trip));
  }

  async appendPoints(points: readonly TrackPoint[]): Promise<number> {
    let added = 0;
    for (const p of points) {
      let map = this.points.get(p.tripId);
      if (!map) {
        map = new Map();
        this.points.set(p.tripId, map);
      }
      if (!map.has(p.seq)) {
        map.set(p.seq, { ...p });
        added++;
      }
    }
    return added;
  }

  async getTrip(id: string): Promise<TripRecord | undefined> {
    const t = this.trips.get(id);
    return t ? structuredCopy(t) : undefined;
  }

  async listTrips(): Promise<TripRecord[]> {
    return sortTrips([...this.trips.values()].map(structuredCopy));
  }

  async getPoints(tripId: string): Promise<TrackPoint[]> {
    return [...(this.points.get(tripId)?.values() ?? [])].sort((a, b) => a.seq - b.seq).map((p) => ({ ...p }));
  }

  async findOpenTrips(): Promise<TripRecord[]> {
    return (await this.listTrips()).filter((t) => t.status === 'recording');
  }

  async deleteTrip(id: string): Promise<void> {
    this.trips.delete(id);
    this.points.delete(id);
  }

  async deleteAllTrips(): Promise<void> {
    this.trips.clear();
    this.points.clear();
  }

  close(): void {
    // rien à libérer
  }
}

function structuredCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
