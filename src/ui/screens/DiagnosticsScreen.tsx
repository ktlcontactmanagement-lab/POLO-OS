import { useEffect, useState } from 'preact/hooks';
import { errorMessage, type LogLevel } from '../../core/logger';
import { collectEnvironment, describeEnvironment, type ProbeEntry } from '../../modules/diagnostics/probe';
import type { DiagnosticTroubleCode } from '../../modules/obd/dtc';
import { PID_BY_NUMBER } from '../../modules/obd/pids';
import { Icon } from '../components/Icon';
import { Button, Card, EmptyState, KeyValue, LINK_LABEL, Notice, ProvenanceBadge, Segmented, StatusDot, Tabs, linkTone } from '../components/primitives';
import { formatAge, formatClock, formatNumber } from '../format';
import { navigate, useKernel, useNow, useStore } from '../hooks';
import { OBD_PHASE_LABEL } from '../viewModels';

type Tab = 'vehicule' | 'systeme' | 'journal';

export function DiagnosticsScreen({ tab }: { tab?: string | undefined }) {
  const current: Tab = tab === 'systeme' || tab === 'journal' ? tab : 'vehicule';
  return (
    <div>
      <div class="p-screen__header">
        <h1 class="p-screen__title">Diagnostic</h1>
        <Tabs<Tab>
          tabs={[
            { id: 'vehicule', label: 'Véhicule', icon: 'car' },
            { id: 'systeme', label: 'Système', icon: 'info' },
            { id: 'journal', label: 'Journal', icon: 'list' },
          ]}
          value={current}
          onChange={(id) => navigate({ screen: 'diagnostics', param: id })}
        />
      </div>
      {current === 'vehicule' ? <VehicleTab /> : current === 'systeme' ? <SystemTab /> : <LogTab />}
    </div>
  );
}

function DtcRows({ codes, empty }: { codes: DiagnosticTroubleCode[]; empty: string }) {
  if (codes.length === 0) return <div class="p-muted">{empty}</div>;
  return (
    <div>
      {codes.map((c) => (
        <div class="p-dtc" key={c.code} data-testid="dtc-row">
          <span class="p-dtc__code">{c.code}</span>
          <span>
            {c.description ?? <span class="p-muted">Description non disponible{c.scope === 'manufacturer' ? ' (code constructeur)' : ''}</span>}
            <div class="p-faint">{c.system}</div>
          </span>
          <span class="p-badge p-badge--neutral">{c.scope === 'generic' ? 'Générique' : 'Constructeur'}</span>
        </div>
      ))}
    </div>
  );
}

function VehicleTab() {
  const kernel = useKernel();
  const now = useNow(1000);
  const obd = useStore(kernel.obd.state);
  const source = useStore(kernel.sources, (s) => s.obd);
  const baud = useStore(kernel.settings.store, (s) => s.sources.obdBaudRate);
  const [portError, setPortError] = useState<string | null>(null);

  const choosePort = async () => {
    setPortError(null);
    try {
      const link = await kernel.platform.requestSerialPort(baud);
      await kernel.obd.connectWith(link);
    } catch (e) {
      setPortError(errorMessage(e));
    }
  };

  if (source === 'off') {
    return (
      <Card>
        <EmptyState
          icon="port"
          title="OBD-II désactivé"
          body="Choisissez une source dans Réglages > Sources : simulateur pour le développement, ou port série USB (navigateur de bureau) pour un adaptateur ELM327 réel."
          action={
            <Button variant="primary" onClick={() => navigate({ screen: 'settings', param: 'sources' })}>
              Ouvrir les réglages
            </Button>
          }
        />
      </Card>
    );
  }

  const connected = obd.phase === 'connected';
  return (
    <div class="p-two-cols">
      <Card
        title="Liaison OBD-II"
        icon="port"
        testId="obd-link-card"
        action={
          <span class="p-row">
            <StatusDot tone={obd.sourceKind === 'simulated' && connected ? 'simulated' : linkTone(obd.status.state)} />
            <span class="p-muted" data-testid="obd-phase">
              {OBD_PHASE_LABEL[obd.phase]}
            </span>
          </span>
        }
      >
        {obd.sourceKind === 'simulated' ? (
          <Notice tone="simulated" icon="flask">
            Simulateur ELM327 : calculateur fictif sur ligne K. Aucune donnée ne provient du véhicule.
          </Notice>
        ) : null}
        {obd.status.detail && obd.phase !== 'connected' ? <span class="p-faint">{obd.status.detail}</span> : null}
        <div>
          <KeyValue label="Source" value={obd.status.sourceLabel ?? '—'} />
          <KeyValue label="Adaptateur" value={obd.adapter.identity ?? '—'} testId="obd-adapter" />
          <KeyValue label="Protocole détecté" value={obd.vehicle.protocolLabel ?? '—'} testId="obd-protocol" />
          <KeyValue label="Norme déclarée (PID 1C)" value={obd.vehicle.obdStandard ?? '—'} />
          <KeyValue
            label="Tension prise OBD"
            value={
              obd.adapter.voltage ? (
                <span class="p-row" style={{ justifyContent: 'flex-end' }}>
                  <span class="p-num">{formatNumber(obd.adapter.voltage.value, 1)} V</span>
                  <ProvenanceBadge provenance={obd.adapter.voltage.provenance} compact />
                </span>
              ) : (
                '—'
              )
            }
          />
          <KeyValue
            label="Requêtes / sans réponse / erreurs"
            value={<span class="p-num">{`${obd.stats.queries} / ${obd.stats.noData} / ${obd.stats.errors}`}</span>}
          />
        </div>
        {obd.vehicle.supportedPids.length ? (
          <div class="p-stack">
            <span class="p-faint">PID pris en charge par le calculateur ({obd.vehicle.supportedPids.length})</span>
            <div class="p-pids" data-testid="obd-pids">
              {obd.vehicle.supportedPids.map((pid) => (
                <span key={pid} class="p-chip" title={PID_BY_NUMBER.get(pid)?.label ?? 'Non utilisé par Polo OS'}>
                  {pid.toString(16).toUpperCase().padStart(2, '0')}
                </span>
              ))}
            </div>
          </div>
        ) : null}
        {portError ? <Notice tone="critical">{portError}</Notice> : null}
        <div class="p-row">
          {source === 'web-serial' && kernel.platform.canRequestSerialPort ? (
            <Button icon="plug" variant="primary" onClick={choosePort} testId="obd-choose-port">
              Choisir le port série
            </Button>
          ) : null}
          {obd.phase !== 'awaiting-port' && obd.phase !== 'unavailable' ? (
            <Button icon="refresh" onClick={() => void kernel.obd.reconnect()} testId="obd-reconnect">
              Reconnecter
            </Button>
          ) : null}
        </div>
      </Card>

      <Card
        title="Codes défaut"
        icon="alert"
        testId="dtc-card"
        action={
          <Button icon="refresh" onClick={() => void kernel.obd.readDtcs()} disabled={!connected || obd.dtcReadInProgress} testId="dtc-read">
            {obd.dtcReadInProgress ? 'Lecture…' : 'Lire'}
          </Button>
        }
      >
        {obd.vehicle.monitor ? (
          <div class="p-row">
            <StatusDot tone={obd.vehicle.monitor.milOn ? 'critical' : 'positive'} />
            <span>{obd.vehicle.monitor.milOn ? 'Témoin moteur (MIL) allumé' : 'Témoin moteur (MIL) éteint'}</span>
          </div>
        ) : null}
        {obd.dtcs ? (
          <>
            <div class="p-row">
              <span class="p-faint">Lus {formatAge(now - obd.dtcs.readAt)}</span>
              <ProvenanceBadge provenance={obd.dtcs.provenance} compact />
            </div>
            <div class="p-card__title">Confirmés (service 03)</div>
            <DtcRows codes={obd.dtcs.stored} empty="Aucun code confirmé." />
            <div class="p-card__title">En attente (service 07)</div>
            <DtcRows codes={obd.dtcs.pending} empty="Aucun code en attente." />
          </>
        ) : (
          <div class="p-muted">{connected ? 'Lecture en cours…' : 'Disponible une fois le calculateur connecté.'}</div>
        )}
        <Notice icon="info">
          Lecture seule : Polo OS n’efface pas les codes défaut et n’écrit jamais dans les calculateurs. Les codes constructeur (P1xxx) nécessitent la
          documentation VAG.
        </Notice>
      </Card>
    </div>
  );
}

function SystemTab() {
  const kernel = useKernel();
  const now = useNow(1000);
  const boot = useStore(kernel.boot);
  const location = useStore(kernel.location.state);
  const obd = useStore(kernel.obd.state, (s) => s.status);
  const storage = useStore(kernel.storageHealth);
  const recorder = useStore(kernel.recorder.state);
  const [entries, setEntries] = useState<ProbeEntry[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void collectEnvironment(kernel.platform.name).then((env) => !cancelled && setEntries(describeEnvironment(env)));
    return () => {
      cancelled = true;
    };
  }, [kernel]);

  const modules = [
    { label: 'Localisation', state: location.status.state, text: LINK_LABEL[location.status.state], detail: location.status.detail },
    { label: 'OBD-II', state: obd.state, text: LINK_LABEL[obd.state], detail: obd.detail },
    {
      label: 'Stockage',
      state: storage.persistent ? ('connected' as const) : ('degraded' as const),
      text: storage.persistent ? 'Persistant' : 'Volatile',
      detail: storage.detail,
    },
  ];

  return (
    <div class="p-two-cols">
      <div class="p-stack" style={{ gap: 'var(--p-layout-gutter)' }}>
        <Card title="Modules" icon="pulse" testId="modules-card">
          {modules.map((m) => (
            <KeyValue
              key={m.label}
              label={m.label}
              value={
                <span class="p-stack" style={{ gap: 0, alignItems: 'flex-end' }}>
                  <span class="p-row">
                    <StatusDot tone={linkTone(m.state)} /> {m.text}
                  </span>
                  {m.detail ? <span class="p-faint">{m.detail}</span> : null}
                </span>
              }
            />
          ))}
          <KeyValue
            label="Positions rejetées (enregistreur)"
            value={<span class="p-num">{`précision ${recorder.rejected.accuracy} · saut ${recorder.rejected.jump} · doublon ${recorder.rejected.duplicate} · source ${recorder.rejected.source}`}</span>}
          />
          <KeyValue label="Points en attente d’écriture" value={<span class="p-num">{recorder.pendingPoints}</span>} />
          {location.lastFix ? <KeyValue label="Dernière position" value={formatAge(now - location.lastFix.timestamp)} /> : null}
        </Card>
        <Card title="Démarrage de l’application" icon="clock">
          {boot.steps.map((s) => (
            <KeyValue
              key={s.id}
              label={s.label}
              value={
                <span class="p-row">
                  <StatusDot tone={s.status === 'done' ? 'positive' : s.status === 'failed' ? 'critical' : 'neutral'} />
                  {s.status === 'done' ? 'OK' : s.status === 'failed' ? 'Échec' : s.status === 'running' ? 'En cours' : 'En attente'}
                  {s.detail ? <span class="p-faint"> · {s.detail}</span> : null}
                </span>
              }
            />
          ))}
        </Card>
      </div>
      <Card title="Identification de la plateforme" icon="info" testId="probe-card">
        <span class="p-faint">Valeurs lues sur l’appareil ; « Non communiqué » signifie que la plateforme ne l’expose pas.</span>
        {entries === null ? (
          <div class="p-muted">Analyse…</div>
        ) : (
          entries.map((e) => (
            <KeyValue
              key={e.key}
              label={e.label}
              testId={`probe-${e.key}`}
              value={
                <span class="p-stack" style={{ gap: 0, alignItems: 'flex-end' }}>
                  <span class="p-row">
                    {e.status === 'warning' ? <Icon name="alert" size="1rem" class="p-warn-icon" /> : null}
                    {e.value}
                  </span>
                  {e.note ? <span class="p-faint">{e.note}</span> : null}
                </span>
              }
            />
          ))
        )}
        <KeyValue label="Version de Polo OS" value={__APP_VERSION__} />
      </Card>
    </div>
  );
}

function LogTab() {
  const kernel = useKernel();
  const entries = useStore(kernel.logger.entries);
  const [filter, setFilter] = useState<'all' | 'warn' | 'error'>('all');
  const levels: Record<typeof filter, LogLevel[]> = { all: ['debug', 'info', 'warn', 'error'], warn: ['warn', 'error'], error: ['error'] };
  const shown = entries.filter((e) => levels[filter].includes(e.level)).slice().reverse();
  const LABEL: Record<LogLevel, string> = { debug: 'Débogage', info: 'Info', warn: 'Alerte', error: 'Erreur' };
  return (
    <Card
      title={`Journal (${entries.length})`}
      icon="list"
      testId="log-card"
      action={
        <Segmented
          label="Filtrer le journal"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'Tout' },
            { value: 'warn', label: 'Alertes' },
            { value: 'error', label: 'Erreurs' },
          ]}
        />
      }
    >
      <span class="p-faint">Journal en mémoire uniquement, effacé au redémarrage de l’application. Aucune donnée n’est transmise.</span>
      {shown.length === 0 ? (
        <div class="p-muted">Aucune entrée.</div>
      ) : (
        <div class="p-log">
          {shown.map((e) => (
            <div class="p-log__entry" key={e.id}>
              <span class="p-num p-faint">{`${formatClock(e.timestamp)}:${String(new Date(e.timestamp).getSeconds()).padStart(2, '0')}`}</span>
              <span class={`p-log__level--${e.level}`}>{LABEL[e.level]}</span>
              <span class="p-faint">{e.module}</span>
              <span>
                {e.message}
                {e.data !== undefined ? <span class="p-faint"> {typeof e.data === 'string' ? e.data : JSON.stringify(e.data)}</span> : null}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
