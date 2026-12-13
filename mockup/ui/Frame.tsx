import type { ComponentChildren } from 'preact';
import { Icon, type IconName } from './icons';
import { sample, useMockup, type ExternalApp, type ScreenId } from '../model';

const TITLES: Record<ScreenId, string> = {
  home: 'Accueil',
  drive: 'Conduite',
  vehicle: 'Véhicule',
  diagnostic: 'Diagnostic',
  trips: 'Trajets',
  apps: 'Applications',
  split: 'Écran partagé',
  settings: 'Réglages',
};

export function StatusBar({ screen }: { screen: ScreenId }) {
  const { scenario } = useMockup();
  const sim = scenario === 'sim';
  return (
    <header class="status">
      <span class="status__title">{screen === 'home' ? 'Polo OS' : TITLES[screen]}</span>
      {sim && (
        <span class="status__center">
          <span class="sim-pill" title="Toutes les valeurs affichées proviennent du simulateur">
            Simulation
          </span>
        </span>
      )}
      <span class="status__right">
        <span class={`conn ${sim ? 'conn--sim' : ''}`} title={sim ? 'GPS simulé' : 'GPS : position fixée'}>
          <Icon name="gps" size={18} />
        </span>
        <span class={`conn ${sim ? 'conn--sim' : 'conn--off'}`} title={sim ? 'OBD simulé' : 'OBD : aucun adaptateur'}>
          <Icon name="obd" size={18} />
        </span>
        {screen !== 'home' && <span class="status__time num">{sample.time}</span>}
      </span>
    </header>
  );
}

interface DockEntry {
  id: string;
  label: string;
  icon: IconName;
  screen?: ScreenId;
  app?: ExternalApp;
}

const DOCK: DockEntry[][] = [
  [
    { id: 'home', label: 'Accueil', icon: 'home', screen: 'home' },
    { id: 'drive', label: 'Conduite', icon: 'drive', screen: 'drive' },
    { id: 'vehicle', label: 'Véhicule', icon: 'car', screen: 'vehicle' },
  ],
  [
    { id: 'waze', label: 'Waze', icon: 'nav', app: 'waze' },
    { id: 'phone', label: 'Téléphone', icon: 'phone', app: 'phone' },
    { id: 'music', label: 'Musique', icon: 'music', app: 'music' },
  ],
  [{ id: 'apps', label: 'Applis', icon: 'apps', screen: 'apps' }],
];

export function Dock({ screen }: { screen: ScreenId }) {
  const { go, launch } = useMockup();
  return (
    <nav class="dock" aria-label="Navigation principale">
      {DOCK.map((group, gi) => (
        <>
          {gi > 0 && <span class="dock__sep" aria-hidden="true" />}
          {group.map((e) => {
            const active = e.screen === screen;
            return (
              <button
                key={e.id}
                class={`dock__item ${e.app ? 'dock__item--ext' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => (e.app ? launch(e.app) : e.screen && go(e.screen))}
              >
                <Icon name={e.icon} size={26} />
                <span class="dock__label">
                  {e.label}
                  {e.app && <Icon name="ext" size={12} class="dock__ext" />}
                </span>
              </button>
            );
          })}
        </>
      ))}
    </nav>
  );
}

export function Frame({
  screen,
  chrome = true,
  children,
  toast,
}: {
  screen: ScreenId;
  chrome?: boolean;
  children: ComponentChildren;
  toast?: string | null;
}) {
  return (
    <div class={`frame frame--${screen}`}>
      {chrome && <StatusBar screen={screen} />}
      <main class={chrome ? 'content' : 'content content--full'}>{children}</main>
      {chrome && <Dock screen={screen} />}
      {toast && (
        <div class="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
