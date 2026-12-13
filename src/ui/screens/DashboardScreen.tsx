import { Card, ProvenanceBadge, SourceChip, ValueTile } from '../components/primitives';
import { AlertList, TripControl, useAlerts } from '../components/shared';
import { formatAge, formatCoordinate, formatNumber } from '../format';
import { useKernel, useNow, useStore } from '../hooks';
import { ENGINE_TILES, OBD_PHASE_LABEL, SPEED_SOURCE_LABEL, signalView, speedView, type SignalView } from '../viewModels';
import { isStale } from '../../modules/vehicle/vehicleData';

function SpeedValue({ view, big }: { view: SignalView; big?: boolean }) {
  const fresh = view.reading && view.state === 'ok';
  return (
    <div class="p-stack" style={{ gap: '0.35rem' }}>
      <div class="p-big p-num">
        {fresh ? formatNumber(view.reading!.value) : <span class="p-big--empty">– –</span>}
        <small>km/h</small>
      </div>
      {fresh ? (
        <ProvenanceBadge provenance={view.reading!.provenance} compact={!big} />
      ) : (
        <span class="p-faint">{view.state === 'unsupported' ? 'Non pris en charge' : (view.reason ?? 'Indisponible')}</span>
      )}
    </div>
  );
}

export function DashboardScreen() {
  const kernel = useKernel();
  const now = useNow(500);
  const snapshot = useStore(kernel.vehicle.snapshot);
  const obd = useStore(kernel.obd.state);
  const lastFix = useStore(kernel.location.state, (s) => s.lastFix);
  const locationStatus = useStore(kernel.location.state, (s) => s.status);
  const preferred = useStore(kernel.settings.store, (s) => s.dashboard.preferredSpeedSource);
  const alerts = useAlerts(now);
  const speed = speedView(snapshot, obd, preferred, now);
  const fixFresh = lastFix && now - lastFix.timestamp < 15_000;

  return (
    <div class="p-dash">
      <Card title="Vitesse" icon="speed" class="p-dash__speed" testId="dash-speed">
        <div class="p-speed">
          <div class="p-stack">
            <SourceChip label={SPEED_SOURCE_LABEL[speed.primary.source]} active />
            <SpeedValue view={speed.primary.view} big />
          </div>
          <div class="p-speed__secondary p-stack">
            <SourceChip label={SPEED_SOURCE_LABEL[speed.secondary.source]} />
            <SpeedValue view={speed.secondary.view} />
          </div>
        </div>
      </Card>

      <Card title="Trajet" icon="route" class="p-dash__trip" testId="dash-trip">
        <TripControl now={now} />
      </Card>

      <Card title="Position" icon="pin" class="p-dash__position" testId="dash-position">
        {lastFix ? (
          <div class="p-stack" style={{ gap: '0.3rem' }}>
            <span class="p-num" style={{ fontSize: 'var(--p-type-subtitle-size)' }}>
              {formatCoordinate(lastFix.lat, 'lat')}
            </span>
            <span class="p-num" style={{ fontSize: 'var(--p-type-subtitle-size)' }}>
              {formatCoordinate(lastFix.lon, 'lon')}
            </span>
            <span class="p-faint">
              {lastFix.accuracyM !== null ? `± ${formatNumber(lastFix.accuracyM)} m · ` : ''}
              {fixFresh ? formatAge(now - lastFix.timestamp) : `Dernière position ${formatAge(now - lastFix.timestamp)}`}
            </span>
            <ProvenanceBadge provenance={lastFix.provenance} />
          </div>
        ) : (
          <div class="p-stack">
            <span class="p-muted" data-testid="position-empty">
              Position indisponible
            </span>
            <span class="p-faint">{locationStatus.detail ?? ''}</span>
          </div>
        )}
      </Card>

      <Card
        title="Moteur"
        icon="gauge"
        class="p-dash__engine"
        testId="dash-engine"
        action={<span class="p-faint">{OBD_PHASE_LABEL[obd.phase]}</span>}
      >
        <div class="p-tiles">
          {ENGINE_TILES.map((t) => {
            const view =
              t.signal === 'adapterVoltage'
                ? (() => {
                    const r = snapshot.adapterVoltage;
                    return r
                      ? { reading: r, state: isStale('adapterVoltage', r, now) ? ('stale' as const) : ('ok' as const) }
                      : signalView('adapterVoltage', snapshot, obd, now);
                  })()
                : signalView(t.signal, snapshot, obd, now);
            return (
              <ValueTile
                key={t.signal}
                label={t.label}
                reading={view.reading}
                decimals={t.decimals}
                state={view.state}
                reason={'reason' in view ? view.reason : undefined}
                now={now}
                icon={t.icon}
                testId={`tile-${t.signal}`}
              />
            );
          })}
        </div>
      </Card>

      <Card title="Alertes techniques" icon="alert" class="p-dash__alerts" testId="dash-alerts">
        <AlertList alerts={alerts} />
        <span class="p-faint">Informations indicatives : elles ne remplacent pas les témoins du combiné d’instruments.</span>
      </Card>
    </div>
  );
}
