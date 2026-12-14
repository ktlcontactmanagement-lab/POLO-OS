/**
 * Planche de maquette Polo OS « Copper Edition ».
 * ISOLÉE : ni importée par l'application (src/), ni incluse dans l'APK.
 *
 * URL :
 *   #home, #drive, #vehicle, #diagnostic, #trips, #apps, #split, #settings,
 *   #boot, #storyboard, #model3d, #tokens
 *   ?frame              cadre 1024 × 600 seul (captures)
 *   ?scenario=real      sources réelles : GPS présent, OBD absent (défaut : sim)
 *   ?teinte=graphite    rendu 3D de la Polo en graphite neutre (défaut : couleur des photos)
 *   ?at=1700            fige le démarrage à 1,7 s (#boot)
 */
import { render } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import '@fontsource-variable/inter';
import './styles.css';
import { tokensCss } from './tokens';
import { Ctx, EXTERNAL_APPS, type ExternalApp, type Paint, type Scenario, type ScreenId } from './model';
import { Frame } from './ui/Frame';
import { Home } from './screens/Home';
import { Drive } from './screens/Drive';
import { Vehicle } from './screens/Vehicle';
import { Diagnostic } from './screens/Diagnostic';
import { Trips } from './screens/Trips';
import { Apps } from './screens/Apps';
import { Split } from './screens/Split';
import { Settings } from './screens/Settings';
import { Boot } from './screens/Boot';
import { Tokens } from './screens/Tokens';
import { Model3D } from './screens/Model3D';
import { POLO3D } from './car/polo3d';

const style = document.createElement('style');
style.textContent = tokensCss();
document.head.appendChild(style);

type Route = ScreenId | 'boot' | 'storyboard' | 'model3d' | 'tokens';

const ROUTES: Array<{ id: Route; label: string; note: string }> = [
  { id: 'boot', label: 'Démarrage', note: 'ÉBAUCHE V2 — cinématique pré-rendue (vidéo 2,8 s, aucune 3D temps réel) du modèle 3D généré à partir de photos : contre-jour cuivre, montée de la lumière, rotation vers le 3/4 avant ; logo et ligne d’horizon en CSS ; la Polo rejoint sa place sur l’Accueil. 3,6 s au total, un appui interrompt.' },
  { id: 'storyboard', label: 'Storyboard', note: 'Cinq instants figés de la même animation (rendu réel du navigateur, vidéo positionnée sur l’instant, pas de retouche).' },
  { id: 'home', label: 'Accueil', note: 'ÉBAUCHE V2 — la Polo est l’image fixe du modèle 3D (dernière image de la cinématique). Heure et contexte à gauche, ligne d’horizon graduée sous la voiture. Aucun lecteur multimédia factice.' },
  { id: 'drive', label: 'Conduite', note: 'Vitesse dominante (200 px), échelle graduée, provenance et fraîcheur sur une ligne. Waze en bouton principal. Scénario « réel » : OBD absent → « — » et raison, jamais de zéro trompeur.' },
  { id: 'vehicle', label: 'Véhicule', note: 'Vue de dessus pilotée par des états (Ouvert, Fermé, Inconnu, Indisponible, Simulé). L’OBD-II standard ne fournit pas les ouvrants : sans source, la vue est atténuée et l’écran le dit.' },
  { id: 'diagnostic', label: 'Diagnostic', note: 'Tableau mesure · valeur · source · âge. Ligne ancienne atténuée (âge en ambre), non supportée, réponse invalide. Lecture seule affirmée : pas de bouton d’effacement.' },
  { id: 'trips', label: 'Trajets', note: 'Liste et détail. Pas de fond de carte (hors ligne, pas de tuiles tierces) : tracé seul sur grille. Un trajet issu de la simulation reste marqué dans la liste. Export GPX local.' },
  { id: 'apps', label: 'Applications', note: 'Raccourcis choisis, pas un lanceur générique. Applications externes ouvertes par Android (intent), jamais réimplémentées. Pictogrammes neutres ici ; icônes réelles lues sur l’appareil.' },
  { id: 'split', label: 'Écran partagé', note: 'Mode C : Waze dans une fenêtre Android, Polo OS en colonne compacte. Dépend du multi-fenêtre de l’autoradio : à tester avant toute promesse.' },
  { id: 'settings', label: 'Réglages', note: 'Panneau Animations : démarrage complet / court / aucun, réduction des animations, pas de relecture au retour d’une application.' },
  { id: 'model3d', label: 'Modèle 3D', note: 'Ce qui a servi à fabriquer la Polo : 4 photos (domaine public), générateur open source TRELLIS, modèle brut en rotation (texture et géométrie seule), intégration et limites connues.' },
  { id: 'tokens', label: 'Jetons', note: 'Couleurs avec contraste calculé sur le fond, échelle typographique Inter, vocabulaire des états de données, commandes.' },
];

const SCREENS: Record<ScreenId, () => preact.JSX.Element> = {
  home: Home,
  drive: Drive,
  vehicle: Vehicle,
  diagnostic: Diagnostic,
  trips: Trips,
  apps: Apps,
  split: Split,
  settings: Settings,
};

const params = new URLSearchParams(location.search);
const FRAME_ONLY = params.has('frame');
const AT = params.has('at') ? Number(params.get('at')) : undefined;

function readRoute(): Route {
  const h = location.hash.replace('#', '') as Route;
  return ROUTES.some((r) => r.id === h) ? h : 'home';
}

/** Un cadre 1024 × 600 : écran, barre d'état, dock, toast et éventuel démarrage en surimpression. */
function Screen({ route, scenario, paint, bootKey, at }: { route: Route; scenario: Scenario; paint: Paint; bootKey: number; at?: number }) {
  const [toast, setToast] = useState<string | null>(null);
  const [booting, setBooting] = useState(route === 'boot');
  useEffect(() => setBooting(route === 'boot'), [route, bootKey]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  const ctx = useMemo(
    () => ({
      scenario,
      paint,
      go: (s: ScreenId) => {
        location.hash = s;
      },
      launch: (app: ExternalApp) => {
        const a = EXTERNAL_APPS[app];
        setToast(`Maquette : ouvrirait « ${a.name} » via Android — ${a.pkg}.`);
      },
    }),
    [scenario, paint],
  );

  const screen: ScreenId = route === 'boot' ? 'home' : (route as ScreenId);
  const S = SCREENS[screen];
  return (
    <Ctx.Provider value={ctx}>
      <div class="frame-host">
        <Frame screen={screen} chrome={screen !== 'split'} toast={toast}>
          <S />
        </Frame>
        {booting && <Boot key={bootKey} at={at} onDone={() => setBooting(false)} />}
      </div>
    </Ctx.Provider>
  );
}

function FrameView({ route, scenario, paint, bootKey }: { route: Route; scenario: Scenario; paint: Paint; bootKey: number }) {
  if (route === 'tokens') return <Tokens />;
  if (route === 'model3d') return <Model3D />;
  if (route === 'storyboard') return <Storyboard scenario={scenario} paint={paint} />;
  return <Screen route={route} scenario={scenario} paint={paint} bootKey={bootKey} at={AT} />;
}

const STORY = [
  { at: 400, t: '0,4 s', d: 'Noir. Un contre-jour cuivre dessine le toit ; la ligne d’horizon s’étire.' },
  { at: 900, t: '0,9 s', d: 'La lumière principale monte, la caméra tourne vers le 3/4 avant.' },
  { at: 1600, t: '1,6 s', d: 'La Polo est révélée, la rotation ralentit.' },
  { at: 2500, t: '2,5 s', d: 'Pose finale tenue, logo POLO OS.' },
  { at: 3300, t: '3,3 s', d: 'La Polo prend sa place ; l’Accueil est utilisable.' },
];

function Storyboard({ scenario, paint }: { scenario: Scenario; paint: Paint }) {
  return (
    <div class="story">
      {STORY.map((s) => (
        <figure key={s.at} class="story__item">
          <div class="story__frame">
            <div class="story__scale">
              <Screen route="boot" scenario={scenario} paint={paint} bootKey={0} at={s.at} />
            </div>
          </div>
          <figcaption>
            <span class="story__t num">{s.t}</span>
            {s.d}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Board() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [scenario, setScenario] = useState<Scenario>(params.get('scenario') === 'real' ? 'real' : 'sim');
  const [paint, setPaint] = useState<Paint>(params.get('teinte') === 'graphite' ? 'graphite' : 'photo');
  const [bootKey, setBootKey] = useState(0);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const h = () => setRoute(readRoute());
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  useEffect(() => {
    const fit = () => setScale(Math.max(0.35, Math.min(1, (innerWidth - 48) / 1024, (innerHeight - 190) / 600)));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (scenario === 'real') q.set('scenario', 'real');
    else q.delete('scenario');
    if (paint === 'graphite') q.set('teinte', 'graphite');
    else q.delete('teinte');
    const s = q.toString();
    try {
      history.replaceState(null, '', `${location.pathname}${s ? `?${s}` : ''}${location.hash}`);
    } catch {
      // Cadre isolé (hébergement de la planche) : le scénario reste dans l'état de la page.
    }
  }, [scenario, paint]);

  const meta = ROUTES.find((r) => r.id === route)!;
  const wide = route === 'tokens' || route === 'storyboard' || route === 'model3d';

  if (FRAME_ONLY) {
    return (
      <div class={wide ? 'solo solo--wide' : 'solo'}>
        <FrameView route={route} scenario={scenario} paint={paint} bootKey={bootKey} />
      </div>
    );
  }

  return (
    <div class="board">
      <header class="board__bar">
        <div class="board__brand">
          <span class="boot__polo">POLO</span> <span class="boot__os">OS</span>
          <span class="board__tag">Maquette Copper · valeurs illustratives · non intégrée à l’application</span>
        </div>
        <div class="board__scenario" role="radiogroup" aria-label="Scénario de données">
          <button role="radio" aria-checked={scenario === 'sim'} onClick={() => setScenario('sim')}>
            Simulation
          </button>
          <button role="radio" aria-checked={scenario === 'real'} onClick={() => setScenario('real')}>
            Sources réelles (GPS, sans OBD)
          </button>
        </div>
        <div class="board__scenario" role="radiogroup" aria-label="Teinte de la Polo">
          {(Object.keys(POLO3D) as Paint[]).map((p) => (
            <button key={p} role="radio" aria-checked={paint === p} onClick={() => setPaint(p)}>
              {POLO3D[p].label}
            </button>
          ))}
        </div>
      </header>
      <nav class="board__tabs">
        {ROUTES.map((r) => (
          <a key={r.id} href={`#${r.id}`} aria-current={r.id === route ? 'page' : undefined}>
            {r.label}
          </a>
        ))}
      </nav>
      <div class="board__stage">
        {wide ? (
          <FrameView route={route} scenario={scenario} paint={paint} bootKey={bootKey} />
        ) : (
          <div class="board__fit" style={{ width: `${1024 * scale}px`, height: `${600 * scale}px` }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0' }}>
              <FrameView route={route} scenario={scenario} paint={paint} bootKey={bootKey} />
            </div>
          </div>
        )}
        <p class="board__note">
          {meta.note}
          {route === 'boot' && (
            <button class="board__replay" onClick={() => setBootKey((k) => k + 1)}>
              Rejouer
            </button>
          )}
        </p>
      </div>
    </div>
  );
}

render(<Board />, document.getElementById('root')!);
