/**
 * Données de la maquette. TOUTES les valeurs sont illustratives (aucune mesure réelle) :
 * elles servent à juger la hiérarchie visuelle et les états de données, pas le véhicule.
 *
 * Deux scénarios :
 *  - `sim`  : mode simulation de Polo OS (indicateur global « Simulation » affiché) ;
 *  - `real` : rendu attendu avec des sources réelles, GPS présent et OBD absent
 *             (état le plus probable au premier essai dans le véhicule).
 */
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

export type Scenario = 'sim' | 'real';
/** Teinte du rendu 3D de la Polo : couleur des photos sources, ou graphite neutre (couleur réelle à confirmer). */
export type Paint = 'photo' | 'graphite';
export type ScreenId =
  | 'home'
  | 'drive'
  | 'vehicle'
  | 'diagnostic'
  | 'trips'
  | 'apps'
  | 'split'
  | 'settings';

export type DataState = 'fresh' | 'stale' | 'unavailable' | 'error';

export interface MockupCtx {
  scenario: Scenario;
  paint: Paint;
  go: (screen: ScreenId) => void;
  launch: (app: ExternalApp) => void;
}

export type ExternalApp = 'waze' | 'phone' | 'music' | 'headunitSettings' | 'projection';

export const EXTERNAL_APPS: Record<ExternalApp, { name: string; role: string; pkg: string }> = {
  waze: { name: 'Waze', role: 'Navigation', pkg: 'com.waze (à confirmer sur l’autoradio)' },
  phone: { name: 'Téléphone', role: 'Application Bluetooth de l’autoradio', pkg: 'paquet constructeur à identifier' },
  music: { name: 'Musique', role: 'Lecteur au choix', pkg: 'à configurer' },
  headunitSettings: { name: 'Réglages autoradio', role: 'Système', pkg: 'paquet constructeur à identifier' },
  projection: { name: 'Projection smartphone', role: 'Si présente sur l’autoradio', pkg: 'non détectée' },
};

export const Ctx = createContext<MockupCtx>({
  scenario: 'sim',
  paint: 'photo',
  go: () => undefined,
  launch: () => undefined,
});

export const useMockup = () => useContext(Ctx);

/** Valeurs illustratives communes. */
export const sample = {
  time: '14:27',
  date: 'Samedi 13 décembre',
  speed: 47,
  rpm: '2 150',
  coolant: '88',
  trip: { km: '12,4', min: '18' },
  gpsAccuracy: '±4 m',
};

export interface PidRow {
  label: string;
  pid: string;
  value?: string;
  unit?: string;
  state: DataState;
  age?: string;
  note?: string;
}

export const PIDS: PidRow[] = [
  { label: 'Régime moteur', pid: '01 0C', value: '2 150', unit: 'tr/min', state: 'fresh', age: '0,3 s' },
  { label: 'Vitesse véhicule', pid: '01 0D', value: '47', unit: 'km/h', state: 'fresh', age: '0,3 s' },
  { label: 'Liquide de refroidissement', pid: '01 05', value: '88', unit: '°C', state: 'fresh', age: '1,1 s' },
  { label: 'Charge calculée', pid: '01 04', value: '34', unit: '%', state: 'fresh', age: '0,6 s' },
  { label: 'Température d’admission', pid: '01 0F', value: '21', unit: '°C', state: 'stale', age: '14 s', note: 'ancienne' },
  { label: 'Position papillon', pid: '01 11', value: '18', unit: '%', state: 'fresh', age: '0,6 s' },
  { label: 'Tension du module', pid: '01 42', state: 'unavailable', note: 'Non supporté' },
  { label: 'Pression collecteur', pid: '01 0B', state: 'error', note: 'Réponse invalide' },
];

export interface Trip {
  id: string;
  day: string;
  start: string;
  end: string;
  km: string;
  min: string;
  avg: string;
  max: string;
  simulated?: boolean;
}

export const TRIPS: Trip[] = [
  { id: 't1', day: 'Aujourd’hui', start: '08:12', end: '08:39', km: '18,6', min: '27', avg: '41', max: '92' },
  { id: 't2', day: 'Hier', start: '18:04', end: '18:31', km: '17,9', min: '27', avg: '40', max: '88' },
  { id: 't3', day: 'Hier', start: '12:20', end: '12:28', km: '3,2', min: '8', avg: '24', max: '50' },
  { id: 't4', day: 'Jeudi 11', start: '09:02', end: '09:20', km: '9,8', min: '18', avg: '33', max: '71', simulated: true },
  { id: 't5', day: 'Mercredi 10', start: '17:45', end: '18:16', km: '21,4', min: '31', avg: '41', max: '96' },
];

/** Tracé illustratif (coordonnées écran du panneau carte 600 × 260). */
export const TRACE: Array<[number, number]> = [
  [56, 222], [96, 220], [128, 214], [148, 198], [154, 172], [150, 146], [164, 124], [196, 112],
  [236, 110], [270, 116], [302, 126], [330, 122], [348, 104], [350, 80], [362, 60], [392, 48],
  [436, 46], [474, 52], [500, 68], [512, 92], [534, 108], [562, 104], [578, 92],
];
