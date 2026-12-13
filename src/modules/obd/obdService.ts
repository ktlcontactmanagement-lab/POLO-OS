import type { ScopedLogger } from '../../core/logger';
import { errorMessage, silentLogger } from '../../core/logger';
import type { ObdProtocolSetting, ObdSourceSetting } from '../../core/settings';
import { Store } from '../../core/store';
import { provenanceOf, type LinkStatus, type Provenance, type Reading, type SourceKind } from '../../core/types';
import type { SerialLink } from '../hardware/serialLink';
import type { DiagnosticTroubleCode } from './dtc';
import { Elm327Client, ObdError } from './elm327';
import { PIDS, type MonitorStatus, type VehicleSignal } from './pids';

/**
 * Phases de la connexion OBD, de l'adaptateur jusqu'au calculateur.
 * `vehicle-unreachable` : l'adaptateur répond mais pas le calculateur (contact coupé,
 * protocole non pris en charge, adaptateur sans ligne K…).
 */
export type ObdPhase =
  | 'off'
  | 'unavailable'
  | 'awaiting-port'
  | 'connecting'
  | 'initializing'
  | 'searching'
  | 'connected'
  | 'vehicle-unreachable'
  | 'disconnected'
  | 'error';

export interface DtcSnapshot {
  stored: DiagnosticTroubleCode[];
  pending: DiagnosticTroubleCode[];
  readAt: number;
  provenance: Provenance;
}

export interface ObdState {
  phase: ObdPhase;
  status: LinkStatus;
  sourceKind: SourceKind | null;
  adapter: { identity: string | null; description: string | null; voltage: Reading | null };
  vehicle: {
    protocol: string | null;
    protocolLabel: string | null;
    supportedPids: number[];
    obdStandard: string | null;
    monitor: MonitorStatus | null;
  };
  dtcs: DtcSnapshot | null;
  dtcReadInProgress: boolean;
  lastError: string | null;
  stats: { cycles: number; queries: number; noData: number; errors: number; reconnects: number };
}

/** Fabrique de liens : `null` = indisponible, `'needs-user-port'` = sélection manuelle requise. */
export type ObdLinkFactory = (source: Exclude<ObdSourceSetting, 'off'>) => SerialLink | null | 'needs-user-port';

export interface ObdServiceOptions {
  linkFactory: ObdLinkFactory;
  onReading: (signal: VehicleSignal, reading: Reading) => void;
  log?: ScopedLogger;
  now?: () => number;
  /** Délais de reconnexion successifs (ms). */
  backoffMs?: number[];
  vehicleRetryMs?: number;
}

const PHASE_TO_LINK: Record<ObdPhase, LinkStatus['state']> = {
  off: 'disabled',
  unavailable: 'unavailable',
  'awaiting-port': 'idle',
  connecting: 'connecting',
  initializing: 'connecting',
  searching: 'connecting',
  connected: 'connected',
  'vehicle-unreachable': 'degraded',
  disconnected: 'disconnected',
  error: 'error',
};

const initialState = (now: number): ObdState => ({
  phase: 'off',
  status: { state: 'disabled', detail: 'OBD désactivé', since: now },
  sourceKind: null,
  adapter: { identity: null, description: null, voltage: null },
  vehicle: { protocol: null, protocolLabel: null, supportedPids: [], obdStandard: null, monitor: null },
  dtcs: null,
  dtcReadInProgress: false,
  lastError: null,
  stats: { cycles: 0, queries: 0, noData: 0, errors: 0, reconnects: 0 },
});

export class ObdService {
  readonly state: Store<ObdState>;
  private link: SerialLink | null = null;
  private client: Elm327Client | null = null;
  private generation = 0;
  private source: ObdSourceSetting = 'off';
  private protocol: ObdProtocolSetting = 'auto';
  private pollIntervalMs = 250;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private readonly log: ScopedLogger;
  private readonly now: () => number;
  private readonly backoffMs: number[];
  private readonly vehicleRetryMs: number;

  constructor(private readonly options: ObdServiceOptions) {
    this.log = options.log ?? silentLogger;
    this.now = options.now ?? Date.now;
    this.backoffMs = options.backoffMs ?? [2_000, 5_000, 10_000, 30_000];
    this.vehicleRetryMs = options.vehicleRetryMs ?? 10_000;
    this.state = new Store(initialState(this.now()));
  }

  /** Applique les réglages. Ne se connecte pas tout seul à un port série réel. */
  configure(source: ObdSourceSetting, protocol: ObdProtocolSetting, pollIntervalMs: number): void {
    const changed = source !== this.source || protocol !== this.protocol;
    this.pollIntervalMs = pollIntervalMs;
    if (!changed) return;
    this.source = source;
    this.protocol = protocol;
    void this.disconnect(false);
    if (source === 'off') {
      this.setPhase('off', 'OBD désactivé');
      return;
    }
    const probe = this.options.linkFactory(source);
    if (probe === null) {
      this.setPhase('unavailable', 'Transport OBD indisponible sur cette plateforme');
    } else if (probe === 'needs-user-port') {
      this.setPhase('awaiting-port', 'Sélectionnez le port série de l’adaptateur');
    } else {
      void this.connectWith(probe);
    }
  }

  /** Connexion avec un lien fourni (ex. port Web Serial choisi par l'utilisateur). */
  async connectWith(link: SerialLink): Promise<void> {
    await this.disconnect(false);
    const generation = ++this.generation;
    this.link = link;
    this.client = new Elm327Client(link);
    this.state.patch({ sourceKind: link.kind, lastError: null });
    link.onClose((reason) => {
      if (generation !== this.generation) return;
      this.handleLinkLoss(reason);
    });

    try {
      this.setPhase('connecting', `Ouverture : ${link.label}`);
      await link.open();
      if (generation !== this.generation) return;
      this.setPhase('initializing', 'Initialisation de l’adaptateur…');
      const adapter = await this.client.initialize(this.protocol);
      if (generation !== this.generation) return;
      this.log.info('Adaptateur initialisé', adapter);
      this.state.set((s) => ({ ...s, adapter: { ...s.adapter, ...adapter } }));
      this.reconnectAttempt = 0;
      await this.connectVehicle(generation);
    } catch (e) {
      if (generation !== this.generation) return;
      this.fail(e);
    }
  }

  /** Reconnexion manuelle (bouton « Reconnecter »). */
  async reconnect(): Promise<void> {
    if (this.source === 'off') return;
    const probe = this.options.linkFactory(this.source);
    if (probe && probe !== 'needs-user-port') {
      await this.connectWith(probe);
    } else if (this.link) {
      await this.connectWith(this.link);
    }
  }

  async disconnect(markOff = true): Promise<void> {
    this.generation++;
    this.clearRetry();
    const link = this.link;
    this.link = null;
    this.client = null;
    if (link) {
      try {
        await link.close();
      } catch (e) {
        this.log.warn('Fermeture du lien OBD', errorMessage(e));
      }
    }
    if (markOff) this.setPhase(this.source === 'off' ? 'off' : 'disconnected', 'Déconnecté');
  }

  /** Lecture des codes défaut (services 03 et 07). Ne les efface jamais. */
  async readDtcs(): Promise<void> {
    const client = this.client;
    if (!client || this.state.get().phase !== 'connected') return;
    this.state.patch({ dtcReadInProgress: true });
    try {
      const stored = await client.readDtcs('stored');
      const pending = await client.readDtcs('pending');
      let monitor: MonitorStatus | null = this.state.get().vehicle.monitor;
      if (this.state.get().vehicle.supportedPids.includes(0x01)) {
        monitor = await client.readMonitorStatus().catch(() => monitor);
      }
      this.state.set((s) => ({
        ...s,
        dtcs: { stored, pending, readAt: this.now(), provenance: provenanceOf(this.link?.kind ?? 'real') },
        vehicle: { ...s.vehicle, monitor },
      }));
      this.log.info(`Codes défaut lus : ${stored.length} confirmé(s), ${pending.length} en attente`);
    } catch (e) {
      this.log.error('Lecture des codes défaut impossible', errorMessage(e));
      this.state.patch({ lastError: errorMessage(e) });
    } finally {
      this.state.patch({ dtcReadInProgress: false });
    }
  }

  private async connectVehicle(generation: number): Promise<void> {
    const client = this.client;
    if (!client) return;
    this.setPhase('searching', 'Connexion au calculateur moteur…');
    try {
      const info = await client.connectVehicle();
      if (generation !== this.generation) return;
      let obdStandard: string | null = null;
      if (info.supportedPids.includes(0x1c)) obdStandard = await client.readObdStandard().catch(() => null);
      this.state.set((s) => ({ ...s, vehicle: { ...s.vehicle, ...info, obdStandard } }));
      this.log.info(`Calculateur joint — ${info.protocolLabel ?? 'protocole inconnu'}`, {
        supportedPids: info.supportedPids.map((p) => p.toString(16)),
      });
      this.setPhase('connected', info.protocolLabel ?? 'Connecté');
      void this.readDtcs();
      void this.pollLoop(generation);
    } catch (e) {
      if (generation !== this.generation) return;
      if (e instanceof ObdError && ['UNABLE_TO_CONNECT', 'BUS_INIT', 'NO_DATA', 'TIMEOUT'].includes(e.code)) {
        this.setPhase('vehicle-unreachable', `${e.message} — nouvel essai dans ${Math.round(this.vehicleRetryMs / 1000)} s`);
        this.log.warn('Calculateur injoignable', e.message);
        this.retryTimer = setTimeout(() => {
          if (generation === this.generation) void this.connectVehicle(generation);
        }, this.vehicleRetryMs);
      } else {
        this.fail(e);
      }
    }
  }

  private async pollLoop(generation: number): Promise<void> {
    const client = this.client;
    if (!client) return;
    const supported = new Set(this.state.get().vehicle.supportedPids);
    const schedule = PIDS.filter((p) => supported.has(p.pid));
    const provenance = provenanceOf(this.link?.kind ?? 'real');
    let cycle = 0;
    let consecutiveErrors = 0;

    while (generation === this.generation) {
      const started = this.now();
      for (const def of schedule) {
        if (generation !== this.generation) return;
        if (cycle % def.every !== 0) continue;
        try {
          const data = await client.readPid(def.pid);
          if (generation !== this.generation) return;
          this.bumpStat('queries');
          consecutiveErrors = 0;
          this.options.onReading(def.signal, {
            value: def.decode(data),
            unit: def.unit,
            timestamp: this.now(),
            source: 'obd',
            provenance,
          });
        } catch (e) {
          if (generation !== this.generation) return;
          if (e instanceof ObdError && e.code === 'NO_DATA') {
            this.bumpStat('noData');
          } else if (e instanceof ObdError && e.code === 'LINK_CLOSED') {
            return;
          } else {
            this.bumpStat('errors');
            consecutiveErrors++;
            if (consecutiveErrors >= 5) {
              this.log.warn('Trop d’erreurs consécutives, reconnexion au calculateur', errorMessage(e));
              await this.connectVehicle(generation);
              return;
            }
          }
        }
      }
      if (cycle % 20 === 0) {
        try {
          const v = await client.readAdapterVoltage();
          if (generation !== this.generation) return;
          if (v !== null) {
            const reading: Reading = { value: v, unit: 'V', timestamp: this.now(), source: 'adapter', provenance };
            this.state.set((s) => ({ ...s, adapter: { ...s.adapter, voltage: reading } }));
          }
        } catch {
          this.bumpStat('errors');
        }
      }
      cycle++;
      this.bumpStat('cycles');
      const elapsed = this.now() - started;
      await sleep(Math.max(20, this.pollIntervalMs - elapsed));
    }
  }

  private handleLinkLoss(reason: string): void {
    this.log.warn(`Liaison OBD perdue : ${reason}`);
    this.generation++;
    this.client = null;
    const link = this.link;
    this.setPhase('disconnected', `Liaison perdue : ${reason}`);
    if (!link || this.source === 'off') return;
    // Un lien simulé ou recréable est rouvert automatiquement ; un port choisi manuellement aussi.
    const delay = this.backoffMs[Math.min(this.reconnectAttempt, this.backoffMs.length - 1)]!;
    this.reconnectAttempt++;
    this.bumpStat('reconnects');
    this.clearRetry();
    this.retryTimer = setTimeout(() => {
      const probe = this.options.linkFactory(this.source as Exclude<ObdSourceSetting, 'off'>);
      const next = probe && probe !== 'needs-user-port' ? probe : link;
      void this.connectWith(next);
    }, delay);
  }

  private fail(e: unknown): void {
    const message = errorMessage(e);
    this.log.error('Erreur OBD', message);
    this.state.patch({ lastError: message });
    this.setPhase('error', message);
  }

  private clearRetry(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private bumpStat(key: keyof ObdState['stats']): void {
    this.state.set((s) => ({ ...s, stats: { ...s.stats, [key]: s.stats[key] + 1 } }));
  }

  private setPhase(phase: ObdPhase, detail: string): void {
    const kind = this.state.get().sourceKind;
    const label = this.link?.label;
    this.state.patch({
      phase,
      status: {
        state: PHASE_TO_LINK[phase],
        detail,
        since: this.now(),
        ...(kind && phase !== 'off' ? { kind } : {}),
        ...(label ? { sourceLabel: label } : {}),
      },
    });
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
