import { useState } from 'preact/hooks';
import { errorMessage } from '../../core/logger';
import { tripDistanceM, tripDurationMs } from '../../modules/trips/model';
import { evaluateAlerts, type TechnicalAlert } from '../../modules/vehicle/alerts';
import { formatDistance, formatDuration } from '../format';
import { useKernel, useStore } from '../hooks';
import { Icon } from './Icon';
import { Button, Notice, ProvenanceBadge } from './primitives';

export function useAlerts(now: number): TechnicalAlert[] {
  const kernel = useKernel();
  const snapshot = useStore(kernel.vehicle.snapshot);
  const obd = useStore(kernel.obd.state);
  const thresholds = useStore(kernel.settings.store, (s) => s.alerts);
  return evaluateAlerts({ snapshot, obdPhase: obd.phase, monitor: obd.vehicle.monitor, dtcs: obd.dtcs, thresholds, now });
}

export function AlertList({ alerts, limit }: { alerts: TechnicalAlert[]; limit?: number }) {
  const kernel = useKernel();
  const obdConnected = useStore(kernel.obd.state, (s) => s.phase === 'connected');
  if (alerts.length === 0) {
    // Sans liaison calculateur, l'absence d'alerte ne prouve rien : on le dit.
    return obdConnected ? (
      <div class="p-row p-muted" data-testid="alerts-empty">
        <Icon name="check" size="1.25rem" />
        Aucune alerte active
      </div>
    ) : (
      <div class="p-row p-muted" data-testid="alerts-unmonitored">
        <Icon name="info" size="1.25rem" />
        Surveillance moteur inactive (OBD non connecté)
      </div>
    );
  }
  return (
    <div class="p-stack" data-testid="alerts-list">
      {alerts.slice(0, limit).map((a) => (
        <div key={a.id} class={`p-alert p-alert--${a.severity}`}>
          <div class="p-stack" style={{ gap: '0.15rem' }}>
            <div class="p-row">
              <span class="p-alert__title">{a.title}</span>
              <ProvenanceBadge provenance={a.provenance} compact />
            </div>
            <span class="p-alert__detail">{a.detail}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Bloc « trajet » : état courant et commandes Démarrer / Arrêter. */
export function TripControl({ now, compact }: { now: number; compact?: boolean }) {
  const kernel = useKernel();
  const active = useStore(kernel.recorder.state, (s) => s.active);
  const recordError = useStore(kernel.recorder.state, (s) => s.lastError);
  const mode = useStore(kernel.settings.store, (s) => s.trips.recording);
  const autoSpeed = useStore(kernel.settings.store, (s) => s.trips.autoStartSpeedKmh);
  useStore(kernel.location.state, (s) => s.status.state); // re-rendu quand la source change
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (active) {
    return (
      <div class="p-stack" data-testid="trip-active">
        <div class="p-row">
          <span class="p-muted">Enregistrement en cours</span>
          <ProvenanceBadge provenance={active.provenance} compact />
        </div>
        <div class="p-metric p-num">
          <span data-testid="trip-duration">{formatDuration(tripDurationMs(active, now))}</span>
          <small data-testid="trip-distance">
            {formatDistance(tripDistanceM(active))}
            {active.distance.estimatedGapM > 0 ? ' (dont estimation)' : ''}
          </small>
        </div>
        {recordError ? <Notice tone="warning">{recordError}</Notice> : null}
        <Button icon="stop" variant="secondary" size={compact ? 'md' : 'lg'} onClick={() => run(() => kernel.stopTrip())} disabled={busy} testId="trip-stop" wide>
          Terminer le trajet
        </Button>
      </div>
    );
  }

  const blocker = kernel.tripStartBlocker();
  return (
    <div class="p-stack" data-testid="trip-idle">
      <span class="p-muted">
        {mode === 'off'
          ? 'Enregistrement des trajets désactivé'
          : mode === 'auto'
            ? `Démarrage automatique au-delà de ${autoSpeed} km/h`
            : 'Aucun trajet en cours'}
      </span>
      {blocker && mode !== 'off' ? <span class="p-faint">{blocker}</span> : null}
      {error ? <Notice tone="critical">{error}</Notice> : null}
      {mode !== 'off' ? (
        <Button icon="play" variant="primary" size={compact ? 'md' : 'lg'} onClick={() => run(() => kernel.startTrip())} disabled={busy || !!blocker} testId="trip-start" wide>
          Démarrer un trajet
        </Button>
      ) : null}
    </div>
  );
}
