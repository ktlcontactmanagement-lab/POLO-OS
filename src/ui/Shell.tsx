import { Icon, type IconName } from './components/Icon';
import { StatusPill } from './components/primitives';
import { formatClock } from './format';
import { navigate, useKernel, useNow, useRoute, useStore, type Route } from './hooks';
import { DashboardScreen } from './screens/DashboardScreen';
import { DiagnosticsScreen } from './screens/DiagnosticsScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TripDetailScreen, TripsScreen } from './screens/TripsScreen';

const NAV: { screen: Route['screen']; label: string; icon: IconName; match: Route['screen'][] }[] = [
  { screen: 'home', label: 'Accueil', icon: 'home', match: ['home'] },
  { screen: 'dashboard', label: 'Conduite', icon: 'gauge', match: ['dashboard'] },
  { screen: 'trips', label: 'Trajets', icon: 'route', match: ['trips', 'trip'] },
  { screen: 'diagnostics', label: 'Diagnostic', icon: 'pulse', match: ['diagnostics'] },
  { screen: 'settings', label: 'Réglages', icon: 'sliders', match: ['settings'] },
];

function StatusBar() {
  const kernel = useKernel();
  const now = useNow(1000);
  const location = useStore(kernel.location.state, (s) => s.status);
  const obd = useStore(kernel.obd.state, (s) => s.status);
  const demo = useStore(kernel.sources, (s) => s.demo);
  const recording = useStore(kernel.recorder.state, (s) => s.active !== null);
  const anySimulated = demo || location.kind === 'simulated' || obd.kind === 'simulated';
  return (
    <header class="p-statusbar">
      <div class="p-statusbar__brand">
        POLO OS
        {recording ? (
          <span class="p-badge p-badge--critical" data-testid="recording-indicator">
            ● Trajet
          </span>
        ) : null}
      </div>
      <div class="p-statusbar__clock p-num" data-testid="status-clock">
        {formatClock(now)}
      </div>
      <div class="p-statusbar__status">
        {anySimulated ? (
          <span class="p-sim-banner" data-testid="simulation-banner" title="Au moins une source de données est simulée">
            <Icon name="flask" size="1rem" />
            Simulation
          </span>
        ) : null}
        <StatusPill icon="pin" label="GPS" state={location.state} simulated={location.kind === 'simulated'} testId="pill-gps" />
        <StatusPill icon="port" label="OBD" state={obd.state} simulated={obd.kind === 'simulated'} testId="pill-obd" />
      </div>
    </header>
  );
}

function NavRail({ route }: { route: Route }) {
  return (
    <nav class="p-rail" aria-label="Navigation principale">
      {NAV.map((item) => {
        const on = item.match.includes(route.screen);
        return (
          <button
            key={item.screen}
            type="button"
            class={`p-rail__item${on ? ' p-rail__item--on' : ''}`}
            aria-current={on ? 'page' : undefined}
            onClick={() => navigate({ screen: item.screen })}
            data-testid={`nav-${item.screen}`}
          >
            <Icon name={item.icon} size="1.625rem" />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

export function Shell() {
  const route = useRoute();
  let screen;
  switch (route.screen) {
    case 'dashboard':
      screen = <DashboardScreen />;
      break;
    case 'trips':
      screen = <TripsScreen />;
      break;
    case 'trip':
      screen = <TripDetailScreen id={route.param ?? ''} />;
      break;
    case 'diagnostics':
      screen = <DiagnosticsScreen tab={route.param} />;
      break;
    case 'settings':
      screen = <SettingsScreen section={route.param} />;
      break;
    default:
      screen = <HomeScreen />;
  }
  return (
    <div class="p-shell">
      <StatusBar />
      <NavRail route={route} />
      <main class="p-main" id="main">
        <div class="p-screen" key={`${route.screen}/${route.param ?? ''}`} data-testid={`screen-${route.screen}`}>
          {screen}
        </div>
      </main>
    </div>
  );
}
