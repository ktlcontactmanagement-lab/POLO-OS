import { useState } from 'preact/hooks';
import { errorMessage } from '../../core/logger';
import { UI_SCALES, type SettingsPatch } from '../../core/settings';
import { DB_NAME, DB_VERSION } from '../../modules/storage/indexedDb';
import { EXPORT_FORMAT, EXPORT_VERSION } from '../../modules/trips/exchange';
import { TRIP_SCHEMA } from '../../modules/trips/model';
import type { IconName } from '../components/Icon';
import { Icon } from '../components/Icon';
import { Button, Card, ConfirmDialog, KeyValue, Notice, Segmented, SettingRow, Stepper, Toggle } from '../components/primitives';
import { fileStamp } from '../format';
import { navigate, useKernel, useStore } from '../hooks';
import { HeadUnitTestsSection } from './HeadUnitTests';

type Section = 'affichage' | 'sources' | 'trajets' | 'alertes' | 'tests' | 'a-propos';

const SECTIONS: { id: Section; label: string; icon: IconName }[] = [
  { id: 'affichage', label: 'Affichage', icon: 'sliders' },
  { id: 'sources', label: 'Sources', icon: 'port' },
  { id: 'trajets', label: 'Trajets et confidentialité', icon: 'route' },
  { id: 'alertes', label: 'Alertes', icon: 'alert' },
  { id: 'tests', label: 'Tests autoradio', icon: 'flask' },
  { id: 'a-propos', label: 'À propos', icon: 'info' },
];

export function SettingsScreen({ section }: { section?: string | undefined }) {
  const current = (SECTIONS.find((s) => s.id === section)?.id ?? 'affichage') as Section;
  return (
    <div class="p-settings">
      <nav class="p-settings__nav" aria-label="Sections des réglages">
        <h1 class="p-screen__title" style={{ margin: '0 0 var(--p-space-sm) var(--p-space-md)' }}>
          Réglages
        </h1>
        {SECTIONS.map((s) => (
          <button key={s.id} type="button" aria-current={s.id === current} onClick={() => navigate({ screen: 'settings', param: s.id })} data-testid={`settings-nav-${s.id}`}>
            <Icon name={s.icon} size="1.25rem" />
            {s.label}
          </button>
        ))}
      </nav>
      <div data-testid={`settings-section-${current}`}>
        {current === 'affichage' ? <DisplaySection /> : null}
        {current === 'sources' ? <SourcesSection /> : null}
        {current === 'trajets' ? <TripsSection /> : null}
        {current === 'alertes' ? <AlertsSection /> : null}
        {current === 'tests' ? <HeadUnitTestsSection /> : null}
        {current === 'a-propos' ? <AboutSection /> : null}
      </div>
    </div>
  );
}

function useUpdate() {
  const kernel = useKernel();
  const [error, setError] = useState<string | null>(null);
  const update = (patch: SettingsPatch) => {
    try {
      kernel.settings.update(patch);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return { update, error };
}

function DisplaySection() {
  const kernel = useKernel();
  const a = useStore(kernel.settings.store, (s) => s.appearance);
  const { update, error } = useUpdate();
  return (
    <Card title="Affichage" icon="sliders">
      {error ? <Notice tone="critical">{error}</Notice> : null}
      <SettingRow title="Thème" description="Sombre recommandé de nuit. « Auto » suit le réglage du système." testId="setting-theme">
        <Segmented
          label="Thème"
          value={a.theme}
          onChange={(theme) => update({ appearance: { theme } })}
          options={[
            { value: 'dark', label: 'Sombre' },
            { value: 'light', label: 'Clair' },
            { value: 'auto', label: 'Auto' },
          ]}
        />
      </SettingRow>
      <SettingRow title="Taille de l’interface" description="À ajuster selon la densité réelle de l’écran de l’autoradio.">
        <Segmented
          label="Taille de l’interface"
          value={a.uiScale}
          onChange={(uiScale) => update({ appearance: { uiScale } })}
          options={UI_SCALES.map((v) => ({ value: v, label: `${Math.round(v * 100)} %` }))}
        />
      </SettingRow>
      <SettingRow title="Animation de démarrage" description="Ne concerne que l’application ; le logo de démarrage de l’autoradio est géré par son firmware.">
        <Segmented
          label="Animation de démarrage"
          value={a.bootAnimation}
          onChange={(bootAnimation) => update({ appearance: { bootAnimation } })}
          options={[
            { value: 'full', label: 'Complète' },
            { value: 'short', label: 'Courte' },
            { value: 'off', label: 'Aucune' },
          ]}
        />
      </SettingRow>
      <SettingRow title="Réduire les animations" description="Supprime transitions et effets de mouvement.">
        <Toggle label="Réduire les animations" checked={a.reduceMotion} onChange={(reduceMotion) => update({ appearance: { reduceMotion } })} testId="toggle-reduce-motion" />
      </SettingRow>
    </Card>
  );
}

function SourcesSection() {
  const kernel = useKernel();
  const s = useStore(kernel.settings.store, (st) => st.sources);
  const dash = useStore(kernel.settings.store, (st) => st.dashboard);
  const demo = useStore(kernel.sources, (st) => st.demo);
  const { update, error } = useUpdate();
  return (
    <div class="p-stack" style={{ gap: 'var(--p-layout-gutter)' }}>
      {demo ? (
        <Notice tone="simulated" icon="flask">
          Mode démonstration actif (paramètre d’URL « demo ») : les sources sont simulées sans modifier ces réglages.
        </Notice>
      ) : null}
      {error ? <Notice tone="critical">{error}</Notice> : null}
      <Card title="Localisation" icon="pin">
        <SettingRow title="Source de position" description="« Appareil » utilise le service de localisation du système (GPS de l’autoradio s’il existe).">
          <Segmented
            label="Source de position"
            testId="setting-location-source"
            value={s.location}
            onChange={(location) => update({ sources: { location } })}
            options={[
              { value: 'device', label: 'Appareil' },
              { value: 'simulated', label: 'Simulation' },
              { value: 'off', label: 'Désactivée' },
            ]}
          />
        </SettingRow>
        <SettingRow title="Vitesse affichée en priorité" description="Les deux vitesses restent visibles et étiquetées ; elles ne sont jamais fusionnées.">
          <Segmented
            label="Vitesse prioritaire"
            value={dash.preferredSpeedSource}
            onChange={(preferredSpeedSource) => update({ dashboard: { preferredSpeedSource } })}
            options={[
              { value: 'gps', label: 'GPS' },
              { value: 'obd', label: 'Calculateur' },
            ]}
          />
        </SettingRow>
      </Card>
      <Card title="OBD-II" icon="port">
        <SettingRow
          title="Adaptateur"
          description={
            kernel.platform.canRequestSerialPort
              ? 'Port série USB : adaptateur ELM327 branché sur ce PC (Chrome ou Edge).'
              : 'Port série indisponible ici. Le transport Android (USB / Bluetooth) sera ajouté lors de l’intégration matérielle.'
          }
        >
          <Segmented
            label="Source OBD"
            testId="setting-obd-source"
            value={s.obd}
            onChange={(obd) => update({ sources: { obd } })}
            options={[
              { value: 'off', label: 'Désactivé' },
              { value: 'simulated', label: 'Simulateur' },
              { value: 'web-serial', label: 'Port série' },
            ]}
          />
        </SettingRow>
        <SettingRow title="Protocole" description="Automatique d’abord. Si la détection échoue, forcer ISO 9141-2 ou KWP2000 (ligne K).">
          <Segmented
            label="Protocole OBD"
            value={s.obdProtocol}
            onChange={(obdProtocol) => update({ sources: { obdProtocol } })}
            options={[
              { value: 'auto', label: 'Auto' },
              { value: '3', label: '9141-2' },
              { value: '4', label: 'KWP lent' },
              { value: '5', label: 'KWP rapide' },
            ]}
          />
        </SettingRow>
        <SettingRow title="Débit du port série" description="38 400 bauds pour la plupart des ELM327 USB ; 115 200 pour certains adaptateurs.">
          <Segmented
            label="Débit série"
            value={s.obdBaudRate}
            onChange={(obdBaudRate) => update({ sources: { obdBaudRate } })}
            options={[
              { value: 9600, label: '9 600' },
              { value: 38400, label: '38 400' },
              { value: 115200, label: '115 200' },
            ]}
          />
        </SettingRow>
        <SettingRow title="Fréquence d’interrogation" description="La ligne K est lente : un rythme élevé n’apporte pas plus de mesures.">
          <Segmented
            label="Fréquence"
            value={s.obdPollIntervalMs}
            onChange={(obdPollIntervalMs) => update({ sources: { obdPollIntervalMs } })}
            options={[
              { value: 150, label: 'Rapide' },
              { value: 250, label: 'Normale' },
              { value: 1000, label: 'Économe' },
            ]}
          />
        </SettingRow>
      </Card>
    </div>
  );
}

function TripsSection() {
  const kernel = useKernel();
  const t = useStore(kernel.settings.store, (st) => st.trips);
  const { update, error } = useUpdate();
  const [feedback, setFeedback] = useState<{ tone: 'positive' | 'critical'; text: string } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const run = async (fn: () => Promise<string>) => {
    try {
      setFeedback({ tone: 'positive', text: await fn() });
    } catch (e) {
      setFeedback({ tone: 'critical', text: errorMessage(e) });
    }
  };
  return (
    <div class="p-stack" style={{ gap: 'var(--p-layout-gutter)' }}>
      <Card title="Enregistrement" icon="route">
        {error ? <Notice tone="critical">{error}</Notice> : null}
        <SettingRow title="Mode d’enregistrement" description="Automatique : démarre en roulant, s’arrête après une immobilisation prolongée.">
          <Segmented
            label="Mode d’enregistrement"
            testId="setting-trip-mode"
            value={t.recording}
            onChange={(recording) => update({ trips: { recording } })}
            options={[
              { value: 'auto', label: 'Automatique' },
              { value: 'manual', label: 'Manuel' },
              { value: 'off', label: 'Désactivé' },
            ]}
          />
        </SettingRow>
        <SettingRow title="Arrêt automatique après" description="Durée d’immobilisation avant de clore le trajet (mode automatique).">
          <Stepper label="Arrêt automatique" value={t.autoStopAfterMin} step={1} min={1} max={60} unit="min" onChange={(autoStopAfterMin) => update({ trips: { autoStopAfterMin } })} />
        </SettingRow>
        <SettingRow title="Enregistrer le tracé GPS" description="Désactivé : seules la durée et la distance sont conservées, sans aucune coordonnée. S’applique aux prochains trajets.">
          <Toggle label="Enregistrer le tracé GPS" checked={t.storeTrackPoints} onChange={(storeTrackPoints) => update({ trips: { storeTrackPoints } })} testId="toggle-store-points" />
        </SettingRow>
      </Card>
      <Card title="Confidentialité et données" icon="database">
        <Notice icon="info">
          Les trajets sont stockés uniquement sur cet appareil. Polo OS n’envoie aucune donnée de localisation sur Internet et ne dépend d’aucun service en ligne.
        </Notice>
        {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
        <div class="p-row">
          <Button icon="download" onClick={() => run(() => kernel.exportTrips('all', 'json', fileStamp(Date.now())))}>
            Exporter tout (JSON)
          </Button>
          <Button icon="download" onClick={() => run(() => kernel.exportTrips('all', 'gpx', fileStamp(Date.now())))}>
            Exporter tout (GPX)
          </Button>
          <Button icon="trash" variant="danger" onClick={() => setConfirm(true)} testId="settings-delete-history">
            Supprimer l’historique
          </Button>
        </div>
      </Card>
      {confirm ? (
        <ConfirmDialog
          title="Supprimer tout l’historique ?"
          body="Tous les trajets et tracés seront définitivement supprimés de cet appareil. Les réglages sont conservés."
          confirmLabel="Tout supprimer"
          danger
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            void run(async () => {
              await kernel.deleteAllTrips();
              return 'Historique supprimé.';
            });
          }}
        />
      ) : null}
    </div>
  );
}

function AlertsSection() {
  const kernel = useKernel();
  const a = useStore(kernel.settings.store, (st) => st.alerts);
  const { update, error } = useUpdate();
  return (
    <Card title="Seuils d’alerte" icon="alert">
      <Notice icon="info">Alertes informatives fondées sur les données OBD disponibles. Elles ne remplacent pas les témoins du véhicule.</Notice>
      {error ? <Notice tone="critical">{error}</Notice> : null}
      <SettingRow title="Température moteur élevée" description="Liquide de refroidissement (PID 05).">
        <Stepper label="Seuil de température" value={a.coolantHighC} step={1} min={90} max={130} unit="°C" onChange={(coolantHighC) => update({ alerts: { coolantHighC } })} />
      </SettingRow>
      <SettingRow title="Tension basse" description="Mesurée par l’adaptateur à la prise OBD.">
        <Stepper label="Seuil de tension basse" value={a.voltageLowV} step={0.1} min={10} max={13} decimals={1} unit="V" onChange={(voltageLowV) => update({ alerts: { voltageLowV } })} />
      </SettingRow>
      <SettingRow title="Tension élevée" description="Surcharge éventuelle du circuit de charge.">
        <Stepper label="Seuil de tension haute" value={a.voltageHighV} step={0.1} min={14} max={16.5} decimals={1} unit="V" onChange={(voltageHighV) => update({ alerts: { voltageHighV } })} />
      </SettingRow>
    </Card>
  );
}

function AboutSection() {
  const kernel = useKernel();
  const [confirm, setConfirm] = useState(false);
  return (
    <div class="p-stack" style={{ gap: 'var(--p-layout-gutter)' }}>
      <Card title="Polo OS" icon="info">
        <KeyValue label="Version" value={__APP_VERSION__} />
        <KeyValue label="Plateforme" value={kernel.platform.name} />
        <KeyValue label="Véhicule cible" value="Volkswagen Polo 9N, 2003, 1.2 essence" />
        <KeyValue label="Format des trajets" value={TRIP_SCHEMA} />
        <KeyValue label="Format d’export" value={`${EXPORT_FORMAT} v${EXPORT_VERSION} · GPX 1.1`} />
        <KeyValue label="Base locale" value={`${DB_NAME} (v${DB_VERSION})`} />
        <KeyValue label="Identité visuelle" value="Provisoire — en attente de la recherche de références" />
        <KeyValue label="Bibliothèques" value="Preact (MIT), Capacitor (MIT)" />
      </Card>
      <Card title="Réinitialisation" icon="refresh">
        <SettingRow title="Rétablir les réglages par défaut" description="Ne supprime aucun trajet.">
          <Button onClick={() => setConfirm(true)}>Rétablir</Button>
        </SettingRow>
      </Card>
      {confirm ? (
        <ConfirmDialog
          title="Rétablir les réglages par défaut ?"
          body="Affichage, sources, mode d’enregistrement et seuils reviennent à leurs valeurs initiales. L’historique des trajets est conservé."
          confirmLabel="Rétablir"
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            kernel.settings.resetToDefaults();
            setConfirm(false);
          }}
        />
      ) : null}
    </div>
  );
}
