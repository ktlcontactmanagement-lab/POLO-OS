import { createId } from '../../core/ids';
import type { ScopedLogger } from '../../core/logger';
import { errorMessage, silentLogger } from '../../core/logger';
import type { Settings } from '../../core/settings';
import { Store } from '../../core/store';
import { haversineMeters } from '../location/geo';
import type { LocationFix } from '../location/types';
import { TRIP_SCHEMA, type TrackPoint, type TripEndReason, type TripRecord } from './model';
import type { TripRepository } from './repository';

/** Précision horizontale au-delà de laquelle une position est ignorée (m). */
export const MAX_ACCURACY_M = 50;
/** Vitesse implicite au-delà de laquelle un saut de position est rejeté (m/s ≈ 252 km/h). */
export const MAX_PLAUSIBLE_MPS = 70;
/** Écart entre positions au-delà duquel le segment est compté comme estimé (ms). */
export const GAP_MS = 30_000;
/** Seuil de mouvement pour le temps de roulage et l'arrêt automatique (km/h). */
export const MOVING_KMH = 3;
/** Un point n'est enregistré que s'il s'est déplacé de MIN_POINT_SPACING_M ou après MAX_POINT_INTERVAL_MS. */
export const MIN_POINT_SPACING_M = 5;
export const MAX_POINT_INTERVAL_MS = 30_000;
/** Positions consécutives au-dessus du seuil nécessaires au démarrage automatique. */
export const AUTO_START_FIXES = 3;
/** Taille maximale du tampon en mémoire si le stockage échoue. */
export const MAX_BUFFER = 5_000;

export type RecorderConfig = Settings['trips'];

export interface RecorderState {
  active: TripRecord | null;
  pendingPoints: number;
  lastFlushAt: number | null;
  lastError: string | null;
  rejected: { accuracy: number; jump: number; duplicate: number; source: number };
}

export interface TripSourceInfo {
  provenance: 'measured' | 'simulated';
  sourceId: string;
}

export interface TripRecorderOptions {
  repo: TripRepository;
  log?: ScopedLogger;
  now?: () => number;
  timezoneOffsetMin?: () => number;
  flushIntervalMs?: number;
  flushBatchSize?: number;
  /** Fenêtre pendant laquelle un trajet interrompu peut être repris (ms). */
  resumeWindowMs?: number;
}

/**
 * Enregistreur de trajets : transforme un flux de positions en trajets persistés.
 * Toutes les opérations sont sérialisées pour éviter les écritures concurrentes.
 */
export class TripRecorder {
  readonly state = new Store<RecorderState>({
    active: null,
    pendingPoints: 0,
    lastFlushAt: null,
    lastError: null,
    rejected: { accuracy: 0, jump: 0, duplicate: 0, source: 0 },
  });
  /** Incrémenté à chaque modification persistée de la liste des trajets. */
  readonly revision = new Store(0);

  private config: RecorderConfig = { recording: 'manual', storeTrackPoints: true, autoStartSpeedKmh: 8, autoStopAfterMin: 5 };
  private chain: Promise<unknown> = Promise.resolve();
  private buffer: TrackPoint[] = [];
  private nextSeq = 0;
  private lastAccepted: { lat: number; lon: number; t: number } | null = null;
  private lastStored: { lat: number; lon: number; t: number } | null = null;
  private lastMovingAt: number | null = null;
  private movingStreak = 0;
  private previousIdleFix: LocationFix | null = null;
  private autoStopTimer: ReturnType<typeof setInterval> | null = null;

  private readonly repo: TripRepository;
  private readonly log: ScopedLogger;
  private readonly now: () => number;
  private readonly tzOffset: () => number;
  private readonly flushIntervalMs: number;
  private readonly flushBatchSize: number;
  private readonly resumeWindowMs: number;

  constructor(options: TripRecorderOptions) {
    this.repo = options.repo;
    this.log = options.log ?? silentLogger;
    this.now = options.now ?? Date.now;
    this.tzOffset = options.timezoneOffsetMin ?? (() => new Date().getTimezoneOffset());
    this.flushIntervalMs = options.flushIntervalMs ?? 10_000;
    this.flushBatchSize = options.flushBatchSize ?? 20;
    this.resumeWindowMs = options.resumeWindowMs ?? 5 * 60_000;
  }

  get active(): TripRecord | null {
    return this.state.get().active;
  }

  configure(config: RecorderConfig): Promise<void> {
    return this.enqueue(async () => {
      const previous = this.config;
      this.config = { ...config };
      if (config.recording === 'off' && this.active) {
        await this.stopInternal('recording-disabled');
      }
      if (config.recording !== previous.recording) this.movingStreak = 0;
      this.syncAutoStopTimer();
    });
  }

  /**
   * Reprise après redémarrage : un trajet resté « en cours » est repris s'il est récent et
   * provient de la source active, sinon clôturé comme « interrompu » (aucune donnée supprimée).
   */
  recover(activeSourceId: string | null = null): Promise<{ resumed: TripRecord | null; closed: TripRecord[] }> {
    return this.enqueue(async () => {
      const open = (await this.repo.findOpenTrips()).sort((a, b) => b.startedAt - a.startedAt);
      let resumed: TripRecord | null = null;
      const closed: TripRecord[] = [];
      const now = this.now();
      for (const trip of open) {
        const last = trip.lastFixAt ?? trip.startedAt;
        // Reprise seulement si la même source de position est active : un trajet simulé
        // n'est jamais prolongé par des positions réelles (et inversement).
        const sameSource = activeSourceId !== null && trip.locationSourceId === activeSourceId;
        if (!resumed && sameSource && this.config.recording !== 'off' && now - last <= this.resumeWindowMs) {
          const points = await this.repo.getPoints(trip.id);
          const lastPoint = points[points.length - 1];
          this.nextSeq = lastPoint ? lastPoint.seq + 1 : 0;
          this.lastStored = lastPoint ? { lat: lastPoint.lat, lon: lastPoint.lon, t: lastPoint.t } : null;
          this.lastAccepted = trip.end ? { lat: trip.end.lat, lon: trip.end.lon, t: trip.end.timestamp } : this.lastStored;
          this.lastMovingAt = last;
          this.state.patch({ active: trip });
          resumed = trip;
          this.log.info('Trajet repris après redémarrage', { id: trip.id });
        } else {
          const done: TripRecord = { ...trip, status: 'interrupted', endedAt: last, endReason: 'recovered', updatedAt: now };
          await this.repo.saveTrip(done);
          closed.push(done);
          this.log.warn('Trajet interrompu clôturé', { id: trip.id });
        }
      }
      if (closed.length || resumed) this.bumpRevision();
      this.syncAutoStopTimer();
      return { resumed, closed };
    });
  }

  /** Démarrage manuel. */
  start(source: TripSourceInfo): Promise<TripRecord> {
    return this.enqueue(async () => {
      if (this.config.recording === 'off') throw new Error('L’enregistrement des trajets est désactivé');
      if (this.active) return this.active;
      return this.startInternal(source, this.now());
    });
  }

  /** Arrêt manuel. */
  stop(reason: TripEndReason = 'manual'): Promise<TripRecord | null> {
    return this.enqueue(() => this.stopInternal(reason));
  }

  handleFix(fix: LocationFix): Promise<void> {
    return this.enqueue(() => this.processFix(fix));
  }

  flush(): Promise<void> {
    return this.enqueue(() => this.flushInternal());
  }

  dispose(): void {
    if (this.autoStopTimer !== null) clearInterval(this.autoStopTimer);
    this.autoStopTimer = null;
  }

  /** Attend la fin des opérations en cours (tests, arrêt propre). */
  idle(): Promise<void> {
    return this.chain.then(() => undefined);
  }

  // --- interne ---------------------------------------------------------------

  private enqueue<T>(op: () => Promise<T>): Promise<T> {
    const run = this.chain.then(op);
    this.chain = run.catch((e: unknown) => {
      this.state.patch({ lastError: errorMessage(e) });
    });
    return run;
  }

  private async startInternal(source: TripSourceInfo, startedAt: number): Promise<TripRecord> {
    const now = this.now();
    const trip: TripRecord = {
      id: createId(),
      schema: TRIP_SCHEMA,
      status: 'recording',
      provenance: source.provenance,
      locationSourceId: source.sourceId,
      startedAt,
      endedAt: null,
      lastFixAt: null,
      timezoneOffsetMin: this.tzOffset(),
      distance: { measuredM: 0, estimatedGapM: 0 },
      movingTimeMs: 0,
      maxSpeedKmh: null,
      fixCount: 0,
      storedPointCount: 0,
      trackStored: this.config.storeTrackPoints,
      start: null,
      end: null,
      endReason: null,
      createdAt: now,
      updatedAt: now,
    };
    this.buffer = [];
    this.nextSeq = 0;
    this.lastAccepted = null;
    this.lastStored = null;
    this.lastMovingAt = startedAt;
    await this.repo.saveTrip(trip);
    this.state.patch({ active: trip, pendingPoints: 0, lastFlushAt: now });
    this.bumpRevision();
    this.syncAutoStopTimer();
    this.log.info(`Trajet démarré${trip.provenance === 'simulated' ? ' (SIMULATION)' : ''}`, { id: trip.id });
    return trip;
  }

  private async stopInternal(reason: TripEndReason): Promise<TripRecord | null> {
    const trip = this.active;
    if (!trip) return null;
    await this.flushInternal();
    const current = this.active ?? trip;
    let endedAt: number;
    if (reason === 'auto-stop') endedAt = this.lastMovingAt ?? current.lastFixAt ?? this.now();
    else if (reason === 'manual' || reason === 'recording-disabled') endedAt = this.now();
    else endedAt = current.lastFixAt ?? this.now();
    const done: TripRecord = {
      ...current,
      status: 'completed',
      endedAt: Math.max(endedAt, current.startedAt),
      endReason: reason,
      updatedAt: this.now(),
    };
    await this.repo.saveTrip(done);
    this.state.patch({ active: null, pendingPoints: 0 });
    this.buffer = [];
    this.lastAccepted = null;
    this.lastStored = null;
    this.movingStreak = 0;
    this.bumpRevision();
    this.syncAutoStopTimer();
    this.log.info(`Trajet terminé (${reason})`, { id: done.id });
    return done;
  }

  private async processFix(fix: LocationFix): Promise<void> {
    if (this.config.recording === 'off') return;
    let trip = this.active;

    if (!trip) {
      if (this.config.recording !== 'auto') return;
      const speed = this.speedOf(fix, this.previousIdleFix);
      this.previousIdleFix = fix;
      if (fix.accuracyM !== null && fix.accuracyM > MAX_ACCURACY_M) return;
      this.movingStreak = speed !== null && speed >= this.config.autoStartSpeedKmh ? this.movingStreak + 1 : 0;
      if (this.movingStreak < AUTO_START_FIXES) return;
      trip = await this.startInternal({ provenance: fix.provenance, sourceId: fix.sourceId }, fix.timestamp);
    }

    // Garde de provenance : jamais de mélange simulé / mesuré ni de changement de source.
    if (fix.provenance !== trip.provenance || fix.sourceId !== trip.locationSourceId) {
      this.bumpRejected('source');
      this.log.warn('Source de position changée : trajet clôturé', { from: trip.locationSourceId, to: fix.sourceId });
      await this.stopInternal('source-changed');
      return;
    }

    if (fix.accuracyM !== null && fix.accuracyM > MAX_ACCURACY_M) {
      this.bumpRejected('accuracy');
      return;
    }
    const prev = this.lastAccepted;
    if (prev && fix.timestamp <= prev.t) {
      this.bumpRejected('duplicate');
      return;
    }

    let measured = trip.distance.measuredM;
    let gap = trip.distance.estimatedGapM;
    let moving = trip.movingTimeMs;
    let speedKmh: number | null = fix.speedMps !== null ? fix.speedMps * 3.6 : null;
    if (prev) {
      const d = haversineMeters(prev, fix);
      const dtMs = fix.timestamp - prev.t;
      if (d / (dtMs / 1000) > MAX_PLAUSIBLE_MPS) {
        this.bumpRejected('jump');
        return;
      }
      if (dtMs > GAP_MS) gap += d;
      else measured += d;
      if (speedKmh === null) speedKmh = (d / (dtMs / 1000)) * 3.6;
      if (speedKmh >= MOVING_KMH) moving += Math.min(dtMs, GAP_MS);
    }
    if (speedKmh !== null && speedKmh >= MOVING_KMH) this.lastMovingAt = fix.timestamp;

    const endpoint = { lat: fix.lat, lon: fix.lon, timestamp: fix.timestamp };
    const updated: TripRecord = {
      ...trip,
      distance: { measuredM: measured, estimatedGapM: gap },
      movingTimeMs: moving,
      maxSpeedKmh: speedKmh !== null ? Math.max(trip.maxSpeedKmh ?? 0, speedKmh) : trip.maxSpeedKmh,
      fixCount: trip.fixCount + 1,
      lastFixAt: fix.timestamp,
      start: trip.trackStored ? (trip.start ?? endpoint) : null,
      end: trip.trackStored ? endpoint : null,
      updatedAt: this.now(),
    };
    this.lastAccepted = { lat: fix.lat, lon: fix.lon, t: fix.timestamp };

    if (trip.trackStored && this.shouldStorePoint(fix)) {
      if (this.buffer.length >= MAX_BUFFER) this.buffer.shift();
      this.buffer.push({
        tripId: trip.id,
        seq: this.nextSeq++,
        t: fix.timestamp,
        lat: fix.lat,
        lon: fix.lon,
        accuracyM: fix.accuracyM,
        speedKmh,
        headingDeg: fix.headingDeg,
        altitudeM: fix.altitudeM,
      });
      this.lastStored = { lat: fix.lat, lon: fix.lon, t: fix.timestamp };
    }
    this.state.patch({ active: updated, pendingPoints: this.buffer.length });

    const lastFlush = this.state.get().lastFlushAt ?? 0;
    if (this.buffer.length >= this.flushBatchSize || this.now() - lastFlush >= this.flushIntervalMs) {
      await this.flushInternal();
    }
    await this.checkAutoStop();
  }

  private shouldStorePoint(fix: LocationFix): boolean {
    const last = this.lastStored;
    if (!last) return true;
    return haversineMeters(last, fix) >= MIN_POINT_SPACING_M || fix.timestamp - last.t >= MAX_POINT_INTERVAL_MS;
  }

  private speedOf(fix: LocationFix, previous: LocationFix | null): number | null {
    if (fix.speedMps !== null) return fix.speedMps * 3.6;
    if (!previous || previous.sourceId !== fix.sourceId) return null;
    const dt = (fix.timestamp - previous.timestamp) / 1000;
    if (dt <= 0 || dt > 10) return null;
    return (haversineMeters(previous, fix) / dt) * 3.6;
  }

  private async flushInternal(): Promise<void> {
    const trip = this.active;
    if (!trip) return;
    const points = this.buffer.splice(0);
    try {
      const added = await this.repo.appendPoints(points);
      const updated: TripRecord = { ...(this.active ?? trip), storedPointCount: (this.active ?? trip).storedPointCount + added, updatedAt: this.now() };
      await this.repo.saveTrip(updated);
      this.state.patch({ active: updated, pendingPoints: this.buffer.length, lastFlushAt: this.now(), lastError: null });
      this.bumpRevision();
    } catch (e) {
      // Les points restent en mémoire et seront réessayés au prochain enregistrement.
      this.buffer = [...points, ...this.buffer].slice(-MAX_BUFFER);
      this.state.patch({ pendingPoints: this.buffer.length, lastError: errorMessage(e) });
      this.log.error('Écriture du trajet impossible, nouvel essai plus tard', errorMessage(e));
    }
  }

  private async checkAutoStop(): Promise<void> {
    if (this.config.recording !== 'auto' || !this.active) return;
    const last = this.lastMovingAt ?? this.active.startedAt;
    if (this.now() - last >= this.config.autoStopAfterMin * 60_000) {
      await this.stopInternal('auto-stop');
    }
  }

  private syncAutoStopTimer(): void {
    const needed = this.config.recording === 'auto' && this.active !== null;
    if (needed && this.autoStopTimer === null) {
      this.autoStopTimer = setInterval(() => void this.enqueue(() => this.checkAutoStop()), 30_000);
    } else if (!needed && this.autoStopTimer !== null) {
      clearInterval(this.autoStopTimer);
      this.autoStopTimer = null;
    }
  }

  private bumpRejected(key: keyof RecorderState['rejected']): void {
    this.state.set((s) => ({ ...s, rejected: { ...s.rejected, [key]: s.rejected[key] + 1 } }));
  }

  private bumpRevision(): void {
    this.revision.set((r) => r + 1);
  }
}
