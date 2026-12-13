import { Icon, type IconName } from '../ui/icons';
import { EXTERNAL_APPS, useMockup, type ExternalApp, type ScreenId } from '../model';

interface Tile {
  key: string;
  icon: IconName;
  name: string;
  sub: string;
  app?: ExternalApp;
  screen?: ScreenId;
  absent?: boolean;
}

const TILES: Tile[] = [
  { key: 'waze', icon: 'nav', name: 'Waze', sub: 'Navigation', app: 'waze' },
  { key: 'phone', icon: 'phone', name: 'Téléphone', sub: 'Application de l’autoradio', app: 'phone' },
  { key: 'music', icon: 'music', name: 'Musique', sub: 'Lecteur au choix', app: 'music' },
  { key: 'proj', icon: 'mirror', name: 'Projection', sub: 'Non détectée', app: 'projection', absent: true },
  { key: 'hu', icon: 'headunit', name: 'Réglages autoradio', sub: 'Système', app: 'headunitSettings' },
  { key: 'trips', icon: 'trips', name: 'Trajets', sub: 'Polo OS', screen: 'trips' },
  { key: 'diag', icon: 'diag', name: 'Diagnostic', sub: 'Polo OS', screen: 'diagnostic' },
  { key: 'settings', icon: 'settings', name: 'Réglages', sub: 'Polo OS', screen: 'settings' },
];

/**
 * Applications : raccourcis choisis (pas un lanceur générique). Les applications externes
 * sont lancées par Android ; Polo OS ne les reproduit pas. Icônes réelles chargées sur l'appareil.
 */
export function Apps() {
  const { launch, go } = useMockup();
  return (
    <div class="apps">
      <div class="apps__head">
        <div>
          <div class="overline">Raccourcis</div>
          <div class="caption">8 emplacements configurables · les applications externes s’ouvrent dans Android</div>
        </div>
        <button class="btn btn--ghost btn--sm">
          <Icon name="settings" size={20} />
          Configurer
        </button>
      </div>
      <div class="apps__grid">
        {TILES.map((t) => (
          <button
            key={t.key}
            class={`tile ${t.absent ? 'tile--absent' : ''} ${t.app ? 'tile--ext' : ''}`}
            onClick={() => (t.app ? launch(t.app) : t.screen && go(t.screen))}
            title={t.app ? EXTERNAL_APPS[t.app].pkg : undefined}
          >
            <span class="tile__icon">
              <Icon name={t.icon} size={28} />
            </span>
            <span class="tile__name">{t.name}</span>
            <span class="tile__sub">{t.sub}</span>
            {t.app && !t.absent && <Icon name="ext" size={16} class="tile__ext" />}
          </button>
        ))}
      </div>
      <button class="link-row apps__split" onClick={() => go('split')}>
        <Icon name="split" size={20} />
        Écran partagé avec Waze
        <span class="caption">mode à valider sur l’autoradio</span>
        <Icon name="chevron" size={18} class="link-row__chev" />
      </button>
    </div>
  );
}
