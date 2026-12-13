import { useState } from 'preact/hooks';
import { Icon } from '../components/Icon';
import { Card, LINK_LABEL, Notice, ProvenanceBadge, SourceChip, StatusDot, linkTone } from '../components/primitives';
import { AlertList, TripControl, useAlerts } from '../components/shared';
import { formatClock, formatLongDate, formatNumber } from '../format';
import { navigate, useKernel, useNow, useStore } from '../hooks';
import { OBD_PHASE_LABEL, SPEED_SOURCE_LABEL, signalView, speedView } from '../viewModels';

function speedReason(speed: ReturnType<typeof speedView>, source: 'gps' | 'obd'): string {
  const view = speed.primary.source === source ? speed.primary.view : speed.secondary.view;
  if (view.state === 'unsupported') return 'non pris en charge';
  if (view.state === 'stale') return 'valeur périmée';
  return (view.reason ?? 'indisponible').toLowerCase();
}

export function HomeScreen() {
  const kernel = useKernel();
  const now = useNow(1000);
  const location = useStore(kernel.location.state, (s) => s.status);
  const obd = useStore(kernel.obd.state);
  const snapshot = useStore(kernel.vehicle.snapshot);
  const storage = useStore(kernel.storageHealth);
  const online = useStore(kernel.connectivity.state, (s) => s.online);
  const preferred = useStore(kernel.settings.store, (s) => s.dashboard.preferredSpeedSource);
  const demo = useStore(kernel.sources, (s) => s.demo);
  const alerts = useAlerts(now);
  const [navMessage, setNavMessage] = useState<string | null>(null);

  const speed = speedView(snapshot, obd, preferred, now);
  const coolant = signalView('coolantTemp', snapshot, obd, now);

  const openNavigation = async () => {
    const ok = await kernel.platform.openNavigation();
    setNavMessage(ok ? null : 'La navigation s’ouvre dans l’application de l’autoradio. Indisponible dans le navigateur.');
  };

  return (
    <div class="p-home">
      <section class="p-home__clock" aria-label="Heure et état">
        <div>
          <div class="p-home__time p-num" data-testid="home-clock">
            {formatClock(now)}
          </div>
          <div class="p-home__date">{formatLongDate(now)}</div>
        </div>
        <div class="p-home__status">
          {demo ? (
            <Notice tone="simulated" icon="flask" testId="demo-notice">
              Mode démonstration : données simulées.
            </Notice>
          ) : null}
          {!storage.persistent && kernel.boot.get().done ? (
            <Notice tone="warning" icon="database" testId="storage-warning">
              {storage.detail}
            </Notice>
          ) : null}
          <div class="p-home__status-row" data-testid="home-status-gps">
            <Icon name="pin" size="1.25rem" />
            Localisation
            <strong>
              <StatusDot tone={location.kind === 'simulated' && location.state === 'connected' ? 'simulated' : linkTone(location.state)} />{' '}
              {LINK_LABEL[location.state]}
            </strong>
          </div>
          <div class="p-home__status-row" data-testid="home-status-obd">
            <Icon name="port" size="1.25rem" />
            OBD-II
            <strong>
              <StatusDot tone={obd.sourceKind === 'simulated' && obd.phase === 'connected' ? 'simulated' : linkTone(obd.status.state)} />{' '}
              {OBD_PHASE_LABEL[obd.phase]}
            </strong>
          </div>
          <div class="p-home__status-row">
            <Icon name="database" size="1.25rem" />
            Stockage
            <strong>{storage.persistent ? 'Local' : 'Volatile'}</strong>
          </div>
          <div class="p-home__status-row">
            <Icon name="globe" size="1.25rem" />
            Internet
            <strong>{online === null ? 'Inconnu' : online ? 'En ligne' : 'Hors ligne'} · non requis</strong>
          </div>
        </div>
      </section>

      <div class="p-home__cards">
        <Card title="Trajet" icon="route" testId="home-trip">
          <TripControl now={now} compact />
        </Card>

        <Card title="Vitesse" icon="speed" testId="home-speed" onClick={() => navigate({ screen: 'dashboard' })}>
          {speed.primary.view.reading && speed.primary.view.state === 'ok' ? (
            <>
              <div class="p-big p-num" data-testid="home-speed-value">
                {formatNumber(speed.primary.view.reading.value)}
                <small>km/h</small>
              </div>
              <div class="p-row">
                <SourceChip label={SPEED_SOURCE_LABEL[speed.primary.source]} active />
                <ProvenanceBadge provenance={speed.primary.view.reading.provenance} />
              </div>
            </>
          ) : (
            <div class="p-stack">
              <div class="p-big p-num">
                <span class="p-big--empty">– –</span>
                <small>km/h</small>
              </div>
              <span class="p-faint" data-testid="home-speed-empty">
                GPS : {speedReason(speed, 'gps')} · Calculateur : {speedReason(speed, 'obd')}
              </span>
            </div>
          )}
        </Card>

        <Card title="Véhicule" icon="car" testId="home-vehicle" onClick={() => navigate({ screen: 'dashboard' })}>
          <div class="p-muted">{OBD_PHASE_LABEL[obd.phase]}</div>
          {coolant.reading && coolant.state !== 'unavailable' ? (
            <div class="p-row">
              <Icon name="thermometer" size="1.25rem" />
              <span class="p-num" style={{ fontSize: 'var(--p-type-subtitle-size)' }}>
                {formatNumber(coolant.reading.value)} °C
              </span>
              <ProvenanceBadge provenance={coolant.reading.provenance} compact />
            </div>
          ) : null}
          <AlertList alerts={alerts} limit={1} />
        </Card>

        <Card title="Accès rapide" icon="navigation" testId="home-shortcuts">
          <div class="p-shortcuts">
            <button type="button" class="p-shortcut" onClick={openNavigation} data-testid="shortcut-navigation">
              <Icon name="navigation" />
              Navigation
            </button>
            <button type="button" class="p-shortcut" onClick={() => navigate({ screen: 'diagnostics' })} data-testid="shortcut-diagnostics">
              <Icon name="pulse" />
              Diagnostic
            </button>
          </div>
          {navMessage ? (
            <span class="p-faint" data-testid="navigation-message">
              {navMessage}
            </span>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
