import { ConnectivityService } from '../modules/connectivity/connectivity';
import { LocationService } from '../modules/location/locationService';
import { ObdService } from '../modules/obd/obdService';
import type { KeyValueStore } from '../modules/storage/keyValue';
import { TripRecorder } from '../modules/trips/recorder';
import { MemoryTripRepository, type TripRepository } from '../modules/trips/repository';
import { buildGpx, buildJsonExport, importJson, type ImportResult } from '../modules/trips/exchange';
import type { TripRecord } from '../modules/trips/model';
import { VehicleDataService } from '../modules/vehicle/vehicleData';
import type { Platform } from '../platform/platform';
import { Logger, errorMessage } from './logger';
import { SettingsService, type LocationSourceSetting, type ObdSourceSetting, type Settings } from './settings';
import { Store } from './store';
import { provenanceOf } from './types';

/**
 * Noyau : compose les modules, les relie et orchestre le démarrage.
 * Aucune dépendance à l'interface : testable dans Node sans navigateur ni matériel.
 */

export type BootStepId = 'settings' | 'storage' | 'recovery' | 'location' | 'obd';
export interface BootStep {
  id: BootStepId;
  label: string;
  status: 'pending' | 'running' | 'done' | 'failed';
  detail?: string;
}

export interface BootState {
  steps: BootStep[];
  done: boolean;
}

export interface EffectiveSources {
  location: LocationSourceSetting;
  obd: ObdSourceSetting;
  /** Mode démonstration : sources simulées sans modifier les réglages enregistrés. */
  demo: boolean;
}

export interface StorageHealth {
  persistent: boolean;
  detail: string;
}

export interface KernelDeps {
  platform: Platform;
  kv: KeyValueStore;
  openRepository: () => Promise<TripRepository>;
  demo?: boolean;
  now?: () => number;
  logToConsole?: boolean;
}

const BOOT_STEPS: BootStep[] = [
  { id: 'settings', label: 'Réglages', status: 'pending' },
  { id: 'storage', label: 'Stockage local', status: 'pending' },
  { id: 'location', label: 'Localisation', status: 'pending' },
  { id: 'recovery', label: 'Historique des trajets', status: 'pending' },
  { id: 'obd', label: 'Diagnostic OBD-II', status: 'pending' },
];

export class PoloKernel {
  readonly logger: Logger;
  readonly settings: SettingsService;
  readonly vehicle = new VehicleDataService();
  readonly location: LocationService;
  readonly obd: ObdService;
  readonly connectivity: ConnectivityService;
  readonly boot = new Store<BootState>({ steps: BOOT_STEPS.map((s) => ({ ...s })), done: false });
  readonly sources: Store<EffectiveSources>;
  readonly storageHealth = new Store<StorageHealth>({ persistent: false, detail: 'Non initialisé' });
  /** Disponible après l'étape « storage ». */
  repo: TripRepository = new MemoryTripRepository();
  recorder: TripRecorder;

  readonly platform: Platform;
  private readonly now: () => number;
  private readonly cleanup: (() => void)[] = [];
  private started = false;

  constructor(private readonly deps: KernelDeps) {
    this.now = deps.now ?? Date.now;
    this.platform = deps.platform;
    this.logger = new Logger(500, this.now, deps.logToConsole ?? false);
    const log = this.logger.scope('core');
    this.settings = new SettingsService(deps.kv, (fields) => log.warn('Réglages corrigés à la lecture', fields));
    this.location = new LocationService((s) => deps.platform.createLocationSource(s), this.logger.scope('location'), this.now);
    this.obd = new ObdService({
      linkFactory: (s) => deps.platform.createObdLink(s),
      onReading: (signal, reading) => this.vehicle.ingest(signal, reading),
      log: this.logger.scope('obd'),
      now: this.now,
    });
    this.connectivity = new ConnectivityService(this.now);
    this.recorder = new TripRecorder({ repo: this.repo, log: this.logger.scope('trips'), now: this.now });
    this.sources = new Store(this.computeSources(this.settings.get()));
  }

  private computeSources(settings: Settings): EffectiveSources {
    const demo = !!this.deps.demo;
    return {
      location: demo ? 'simulated' : settings.sources.location,
      obd: demo ? 'simulated' : settings.sources.obd,
      demo,
    };
  }

  private step(id: BootStepId, status: BootStep['status'], detail?: string): void {
    this.boot.set((b) => ({
      ...b,
      steps: b.steps.map((s) => (s.id === id ? { ...s, status, ...(detail !== undefined ? { detail } : {}) } : s)),
    }));
  }

  /** Démarre les services. Une étape en échec n'empêche pas les suivantes. */
  async start(): Promise<void> {
    if (this.started) return;
    this.started = true;
    const log = this.logger.scope('core');
    log.info(`Démarrage de Polo OS sur ${this.platform.name}${this.deps.demo ? ' — MODE DÉMONSTRATION' : ''}`);

    this.step('settings', 'running');
    // Les réglages ont pu changer entre la construction et le démarrage.
    this.sources.set(this.computeSources(this.settings.get()));
    this.step('settings', 'done', this.deps.demo ? 'Mode démonstration' : undefined);

    this.step('storage', 'running');
    try {
      this.repo = await this.deps.openRepository();
      this.storageHealth.set({ persistent: true, detail: 'IndexedDB (stockage local de l’appareil)' });
      this.step('storage', 'done');
    } catch (e) {
      this.repo = new MemoryTripRepository();
      this.storageHealth.set({ persistent: false, detail: `Stockage persistant indisponible : ${errorMessage(e)}` });
      this.step('storage', 'failed', 'Mémoire volatile');
      log.error('Stockage persistant indisponible — les trajets ne survivront pas à un redémarrage', errorMessage(e));
    }
    this.recorder.dispose();
    this.recorder = new TripRecorder({ repo: this.repo, log: this.logger.scope('trips'), now: this.now });

    // La localisation démarre avant la reprise : un trajet n'est repris que si sa source
    // de position est celle qui est active.
    this.step('location', 'running');
    this.location.apply(this.sources.get().location);
    this.step('location', this.location.state.get().status.state === 'unavailable' ? 'failed' : 'done');

    this.step('recovery', 'running');
    try {
      await this.recorder.configure(this.settings.get().trips);
      const { resumed, closed } = await this.recorder.recover(this.location.activeSource?.id ?? null);
      this.step('recovery', 'done', resumed ? 'Trajet repris' : closed.length ? `${closed.length} trajet(s) clôturé(s)` : undefined);
    } catch (e) {
      this.step('recovery', 'failed', errorMessage(e));
      log.error('Reprise des trajets impossible', errorMessage(e));
    }

    // Câblage des flux de données.
    this.cleanup.push(
      this.location.onFix((fix) => {
        this.vehicle.ingestFix(fix);
        this.recorder.handleFix(fix).catch((e: unknown) => log.error('Traitement de position', errorMessage(e)));
      }),
      this.settings.store.subscribe((next, prev) => this.onSettingsChanged(next, prev)),
      // La tension mesurée par l'adaptateur rejoint les données véhicule (alertes, tableau de bord).
      this.obd.state.subscribe((next, prev) => {
        const v = next.adapter.voltage;
        if (v && v !== prev.adapter.voltage) this.vehicle.ingest('adapterVoltage', v);
      }),
    );

    this.step('obd', 'running');
    const s = this.settings.get().sources;
    this.obd.configure(this.sources.get().obd, s.obdProtocol, s.obdPollIntervalMs);
    this.step('obd', 'done', this.sources.get().obd === 'off' ? 'Désactivé' : undefined);

    this.connectivity.start();
    this.installLifecycleHooks();
    this.boot.patch({ done: true });
    log.info('Services démarrés');
  }

  private onSettingsChanged(next: Settings, prev: Settings): void {
    const sources = this.computeSources(next);
    const previous = this.sources.get();
    this.sources.set(sources);
    if (sources.location !== previous.location) {
      this.vehicle.clearSource('gps-all');
      this.location.apply(sources.location);
    }
    if (
      sources.obd !== previous.obd ||
      next.sources.obdProtocol !== prev.sources.obdProtocol ||
      next.sources.obdPollIntervalMs !== prev.sources.obdPollIntervalMs
    ) {
      if (sources.obd !== previous.obd) {
        this.vehicle.clearSource('obd');
        this.vehicle.clearSource('adapter');
      }
      this.obd.configure(sources.obd, next.sources.obdProtocol, next.sources.obdPollIntervalMs);
    }
    if (JSON.stringify(next.trips) !== JSON.stringify(prev.trips)) {
      void this.recorder.configure(next.trips);
    }
  }

  private installLifecycleHooks(): void {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const flush = () => void this.recorder.flush();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    this.cleanup.push(
      () => document.removeEventListener('visibilitychange', onVisibility),
      () => window.removeEventListener('pagehide', flush),
    );
  }

  // --- Actions de haut niveau utilisées par l'interface --------------------------

  /** Raison pour laquelle un trajet ne peut pas être démarré, ou `null`. */
  tripStartBlocker(): string | null {
    if (this.settings.get().trips.recording === 'off') return 'Enregistrement des trajets désactivé';
    const source = this.location.activeSource;
    if (!source) return 'Aucune source de localisation active';
    const state = this.location.state.get().status;
    if (state.state === 'error') return `Localisation en erreur : ${state.detail ?? 'inconnue'}`;
    return null;
  }

  async startTrip(): Promise<TripRecord> {
    const blocker = this.tripStartBlocker();
    const source = this.location.activeSource;
    if (blocker || !source) throw new Error(blocker ?? 'Aucune source de localisation');
    return this.recorder.start({ provenance: provenanceOf(source.kind), sourceId: source.id });
  }

  stopTrip(): Promise<TripRecord | null> {
    return this.recorder.stop('manual');
  }

  /** Exporte des trajets et retourne l'emplacement du fichier. */
  async exportTrips(ids: readonly string[] | 'all', format: 'json' | 'gpx', fileStamp: string): Promise<string> {
    await this.recorder.flush();
    const bundle = await buildJsonExport(this.repo, ids, __APP_VERSION__, this.now());
    if (bundle.trips.length === 0) throw new Error('Aucun trajet à exporter');
    const base = `polo-os-trajets-${fileStamp}`;
    const path =
      format === 'json'
        ? await this.platform.saveFile(`${base}.json`, 'application/json', JSON.stringify(bundle, null, 2))
        : await this.platform.saveFile(`${base}.gpx`, 'application/gpx+xml', buildGpx(bundle.trips, __APP_VERSION__, this.now()));
    this.logger.log('info', 'trips', `Export ${format.toUpperCase()} : ${bundle.trips.length} trajet(s)`, path);
    return path;
  }

  async importTrips(text: string): Promise<ImportResult> {
    const result = await importJson(this.repo, text, this.now());
    this.logger.log('info', 'trips', 'Import de trajets', result);
    this.recorder.revision.set((r) => r + 1);
    return result;
  }

  async deleteTrip(id: string): Promise<void> {
    if (this.recorder.active?.id === id) throw new Error('Arrêtez le trajet en cours avant de le supprimer');
    await this.repo.deleteTrip(id);
    this.logger.log('info', 'trips', 'Trajet supprimé à la demande de l’utilisateur', { id });
    this.recorder.revision.set((r) => r + 1);
  }

  async deleteAllTrips(): Promise<void> {
    if (this.recorder.active) await this.recorder.stop('manual');
    await this.repo.deleteAllTrips();
    this.logger.log('warn', 'trips', 'Historique des trajets supprimé à la demande de l’utilisateur');
    this.recorder.revision.set((r) => r + 1);
  }

  async shutdown(): Promise<void> {
    this.cleanup.splice(0).forEach((fn) => fn());
    await this.recorder.flush().catch(() => undefined);
    this.recorder.dispose();
    this.location.stop();
    await this.obd.disconnect();
    this.connectivity.stop();
    this.repo.close();
  }
}
