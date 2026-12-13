import { useEffect, useState } from 'preact/hooks';
import { errorMessage } from '../../core/logger';
import {
  getAppLauncher,
  ReturnTimer,
  WAZE_PACKAGE,
  type DeviceInfo,
  type InstalledInfo,
  type LaunchableApp,
} from '../../platform/appLauncher';
import { Button, Card, KeyValue, Notice } from '../components/primitives';
import { useKernel } from '../hooks';

/**
 * Réglages › Tests autoradio : outils des preuves de concept (docs/design/POC_PLAN.md).
 * Additif : aucune donnée enregistrée hors de cet appareil, aucune action sur le véhicule.
 */

const timer = new ReturnTimer();
const LAUNCH_MARK = 'poloos.poc.lastLaunch';

interface ReturnReport {
  packageName: string;
  seconds?: number;
  restarted: boolean;
}

function yesNo(v: boolean | undefined): string {
  return v === undefined ? 'non communiqué' : v ? 'oui' : 'non';
}

/** Après un redémarrage de Polo OS, la marque de lancement persiste mais pas le chronomètre. */
function readRestartMark(): ReturnReport | null {
  try {
    const raw = localStorage.getItem(LAUNCH_MARK);
    if (!raw) return null;
    localStorage.removeItem(LAUNCH_MARK);
    const mark = JSON.parse(raw) as { packageName?: unknown };
    return typeof mark.packageName === 'string' ? { packageName: mark.packageName, restarted: true } : null;
  } catch {
    return null;
  }
}

export function HeadUnitTestsSection() {
  const kernel = useKernel();
  const launcher = getAppLauncher(kernel.platform.isNativeAndroid);
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [waze, setWaze] = useState<InstalledInfo | null>(null);
  const [apps, setApps] = useState<LaunchableApp[] | null>(null);
  const [report, setReport] = useState<ReturnReport | null>(() => (timer.pending ? null : readRestartMark()));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!launcher) return;
    let alive = true;
    launcher
      .then(async (l) => {
        const [d, w] = await Promise.all([l.deviceInfo(), l.isInstalled(WAZE_PACKAGE)]);
        if (alive) {
          setDevice(d);
          setWaze(w);
        }
      })
      .catch((e) => alive && setError(errorMessage(e)));
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      const r = timer.onVisible(Date.now());
      if (r) {
        localStorage.removeItem(LAUNCH_MARK);
        setReport({ ...r, restarted: false });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const launch = async (packageName: string) => {
    if (!launcher) return;
    setError(null);
    try {
      timer.markLaunch(packageName, Date.now());
      localStorage.setItem(LAUNCH_MARK, JSON.stringify({ packageName }));
      await (await launcher).launch(packageName);
    } catch (e) {
      timer.onVisible(Date.now());
      localStorage.removeItem(LAUNCH_MARK);
      setError(errorMessage(e));
    }
  };

  const loadApps = async () => {
    if (!launcher) return;
    setError(null);
    try {
      setApps(await (await launcher).listLaunchable());
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const screenInfo = typeof window !== 'undefined' ? `${window.screen.width} × ${window.screen.height} (×${window.devicePixelRatio})` : '—';

  return (
    <div class="p-stack" style={{ gap: 'var(--p-layout-gutter)' }} data-testid="headunit-tests">
      <Notice icon="flask">
        Outils de preuve de concept (docs/design/POC_PLAN.md). Rien n’est envoyé ni enregistré hors de cet appareil ; aucune
        action sur le véhicule.
      </Notice>
      {!launcher ? (
        <Notice tone="warning" icon="info" testId="headunit-tests-unavailable">
          Lancement d’applications et fiche de l’appareil disponibles uniquement dans l’application Android.
        </Notice>
      ) : null}
      {error ? (
        <Notice tone="critical" icon="alert" testId="headunit-tests-error">
          {error}
        </Notice>
      ) : null}

      <Card title="Appareil" icon="info">
        {device ? (
          <>
            <KeyValue label="Fabricant / modèle" value={`${device.manufacturer} ${device.model} (${device.brand}, ${device.device})`} />
            <KeyValue label="Android" value={`${device.androidRelease} (API ${device.sdkInt})`} />
            <KeyValue
              label="Écran physique"
              value={device.displayWidthPx ? `${device.displayWidthPx} × ${device.displayHeightPx} px, ${device.densityDpi} dpi` : 'non communiqué'}
            />
            <KeyValue label="WebView" value={device.webViewVersion ? `${device.webViewPackage} ${device.webViewVersion}` : 'non communiqué'} />
            <KeyValue label="GPS déclaré" value={yesNo(device.features.gps)} />
            <KeyValue label="Bluetooth / USB hôte" value={`${yesNo(device.features.bluetooth)} / ${yesNo(device.features.usbHost)}`} />
            <KeyValue label="Image dans l’image / fenêtres libres" value={`${yesNo(device.features.pictureInPicture)} / ${yesNo(device.features.freeformWindows)}`} />
            <KeyValue label="Polo OS en multi-fenêtre" value={yesNo(device.inMultiWindowMode)} />
          </>
        ) : null}
        <KeyValue label="Zone d’affichage de la WebView" value={screenInfo} />
        <KeyValue label="Agent utilisateur" value={<span class="p-faint">{navigator.userAgent}</span>} />
      </Card>

      <Card title="Waze (P-01, P-02)" icon="navigation">
        <KeyValue
          label={`Paquet ${WAZE_PACKAGE}`}
          value={!launcher ? 'non vérifiable ici' : waze ? (waze.installed ? `installé${waze.versionName ? `, version ${waze.versionName}` : ''}` : 'non installé') : 'vérification…'}
          testId="poc-waze-status"
        />
        {report ? (
          <KeyValue
            label="Dernier retour"
            value={
              report.restarted
                ? `Polo OS a été redémarré pendant que ${report.packageName} était ouvert`
                : `${report.seconds?.toFixed(1)} s après l’ouverture de ${report.packageName}, sans redémarrage`
            }
            testId="poc-return"
          />
        ) : null}
        <div class="p-row" style={{ marginTop: 'var(--p-space-sm)' }}>
          <Button variant="primary" icon="navigation" disabled={!waze?.launchable} onClick={() => void launch(WAZE_PACKAGE)} testId="poc-launch-waze">
            Lancer Waze
          </Button>
        </div>
      </Card>

      <Card
        title="Applications installées (P-03)"
        icon="list"
        action={
          <Button disabled={!launcher} onClick={() => void loadApps()} testId="poc-list-apps">
            {apps ? 'Actualiser' : 'Lister'}
          </Button>
        }
      >
        {apps === null ? (
          <p class="p-muted">Repérer l’application téléphone, la musique et la projection, et noter leur nom de paquet.</p>
        ) : apps.length === 0 ? (
          <p class="p-muted">Aucune application lançable visible.</p>
        ) : (
          <div class="p-list" data-testid="poc-apps">
            {apps.map((a) => (
              <div key={a.packageName} class="p-list__item">
                <div>
                  <div class="p-list__title">{a.label}</div>
                  <div class="p-list__subtitle">{a.packageName}</div>
                </div>
                <span />
                <Button onClick={() => void launch(a.packageName)}>Ouvrir</Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
