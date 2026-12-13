import type { ObdPhase, ObdState } from '../modules/obd/obdService';
import { PID_BY_SIGNAL, type VehicleSignal } from '../modules/obd/pids';
import { isStale, type SnapshotSignal, type VehicleSnapshot } from '../modules/vehicle/vehicleData';
import type { Reading } from '../core/types';
import type { SpeedSourcePreference } from '../core/settings';
import type { ValueState } from './components/primitives';

export const OBD_PHASE_LABEL: Record<ObdPhase, string> = {
  off: 'Désactivé',
  unavailable: 'Indisponible sur cette plateforme',
  'awaiting-port': 'Port série à sélectionner',
  connecting: 'Connexion à l’adaptateur…',
  initializing: 'Initialisation de l’adaptateur…',
  searching: 'Connexion au calculateur…',
  connected: 'Connecté au calculateur',
  'vehicle-unreachable': 'Calculateur injoignable',
  disconnected: 'Liaison perdue',
  error: 'Erreur',
};

const OBD_REASON: Record<ObdPhase, string> = {
  off: 'OBD désactivé',
  unavailable: 'OBD indisponible ici',
  'awaiting-port': 'Adaptateur non sélectionné',
  connecting: 'Connexion…',
  initializing: 'Connexion…',
  searching: 'Connexion au calculateur…',
  connected: 'En attente de données',
  'vehicle-unreachable': 'Calculateur injoignable',
  disconnected: 'Liaison OBD perdue',
  error: 'Erreur OBD',
};

export interface SignalView {
  reading: Reading | undefined;
  state: ValueState;
  reason?: string;
}

/** État d'affichage d'un signal : jamais de valeur inventée, toujours une raison. */
export function signalView(signal: SnapshotSignal, snapshot: VehicleSnapshot, obd: ObdState, now: number): SignalView {
  const reading = snapshot[signal];
  const def = PID_BY_SIGNAL.get(signal as VehicleSignal);
  if (def && obd.phase === 'connected' && obd.vehicle.supportedPids.length > 0 && !obd.vehicle.supportedPids.includes(def.pid)) {
    return { reading: undefined, state: 'unsupported' };
  }
  if (reading) return { reading, state: isStale(signal, reading, now) ? 'stale' : 'ok' };
  if (signal === 'speedGps') return { reading: undefined, state: 'unavailable', reason: 'Aucune position' };
  return { reading: undefined, state: 'unavailable', reason: OBD_REASON[obd.phase] };
}

export interface SpeedView {
  primary: { source: 'gps' | 'obd'; view: SignalView };
  secondary: { source: 'gps' | 'obd'; view: SignalView };
}

/**
 * Choix de la vitesse affichée en grand : la source préférée si sa valeur est fraîche,
 * sinon l'autre. Les deux restent étiquetées ; aucune fusion.
 */
export function speedView(snapshot: VehicleSnapshot, obd: ObdState, preferred: SpeedSourcePreference, now: number): SpeedView {
  const gps = signalView('speedGps', snapshot, obd, now);
  const obdSpeed = signalView('speedObd', snapshot, obd, now);
  const views = { gps, obd: obdSpeed };
  const other = preferred === 'gps' ? 'obd' : 'gps';
  const primary = views[preferred].state === 'ok' || views[other].state !== 'ok' ? preferred : other;
  const secondary = primary === 'gps' ? 'obd' : 'gps';
  return { primary: { source: primary, view: views[primary] }, secondary: { source: secondary, view: views[secondary] } };
}

export const SPEED_SOURCE_LABEL = { gps: 'GPS', obd: 'Calculateur' } as const;

/** Tuiles moteur du tableau de bord (ordre de priorité de lecture). */
export const ENGINE_TILES: { signal: SnapshotSignal; label: string; decimals: number; icon?: 'thermometer' | 'battery' | 'gauge' }[] = [
  { signal: 'rpm', label: 'Régime', decimals: 0, icon: 'gauge' },
  { signal: 'coolantTemp', label: 'Température moteur', decimals: 0, icon: 'thermometer' },
  { signal: 'adapterVoltage', label: 'Tension prise OBD', decimals: 1, icon: 'battery' },
  { signal: 'engineLoad', label: 'Charge moteur', decimals: 0 },
  { signal: 'throttle', label: 'Papillon', decimals: 0 },
  { signal: 'intakeAirTemp', label: 'Air d’admission', decimals: 0, icon: 'thermometer' },
  { signal: 'intakeMap', label: 'Pression admission', decimals: 0 },
  { signal: 'timingAdvance', label: 'Avance allumage', decimals: 1 },
];
