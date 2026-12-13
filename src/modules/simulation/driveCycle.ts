/**
 * Cycle de conduite synthétique, déterministe et périodique.
 * Partagé par le GPS simulé et le simulateur ELM327 pour que les deux sources simulées
 * restent cohérentes entre elles. Ces valeurs ne décrivent AUCUN véhicule réel.
 */

/** Images clés [seconde, km/h]. Période : dernière image clé. */
const KEYFRAMES: readonly (readonly [number, number])[] = [
  [0, 0],
  [15, 0],
  [30, 50],
  [60, 52],
  [90, 48],
  [100, 0],
  [115, 0],
  [135, 80],
  [180, 84],
  [225, 78],
  [240, 30],
  [300, 32],
  [312, 0],
  [330, 0],
];

export const DRIVE_CYCLE_PERIOD_S = KEYFRAMES[KEYFRAMES.length - 1]![0];

/** Vitesse simulée (km/h) à l'instant `tSec` depuis le début du cycle. */
export function cycleSpeedKmh(tSec: number): number {
  const t = ((tSec % DRIVE_CYCLE_PERIOD_S) + DRIVE_CYCLE_PERIOD_S) % DRIVE_CYCLE_PERIOD_S;
  for (let i = 1; i < KEYFRAMES.length; i++) {
    const [t1, v1] = KEYFRAMES[i]!;
    const [t0, v0] = KEYFRAMES[i - 1]!;
    if (t <= t1) {
      const f = t1 === t0 ? 1 : (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * f;
    }
  }
  return 0;
}

/** Accélération simulée (km/h par seconde), dérivée numérique du cycle. */
export function cycleAccel(tSec: number): number {
  return cycleSpeedKmh(tSec + 0.5) - cycleSpeedKmh(tSec - 0.5);
}

/** Rapports approximatifs (tr/min par km/h) pour une petite boîte 5 vitesses. */
const GEARS: readonly (readonly [number, number])[] = [
  [15, 130],
  [30, 75],
  [50, 50],
  [70, 38],
  [Infinity, 30],
];

export interface SimulatedEngineState {
  speedKmh: number;
  rpm: number;
  coolantC: number;
  intakeAirC: number;
  loadPct: number;
  throttlePct: number;
  mapKpa: number;
  timingAdvanceDeg: number;
  mafGs: number;
  runtimeS: number;
  batteryV: number;
}

/** État moteur simulé, `engineRunningS` secondes après le démarrage simulé. */
export function simulatedEngine(engineRunningS: number): SimulatedEngineState {
  const speed = Math.max(0, cycleSpeedKmh(engineRunningS));
  const accel = cycleAccel(engineRunningS);
  const ratio = GEARS.find(([limit]) => speed < limit)?.[1] ?? 30;
  const rpm = speed < 2 ? 820 + 15 * Math.sin(engineRunningS) : Math.max(900, speed * ratio);
  const effort = Math.max(0, Math.min(1, accel / 3));
  const loadPct = Math.min(100, 22 + effort * 55 + (speed / 100) * 15);
  const throttlePct = speed < 2 ? 11 : Math.min(100, 14 + effort * 50 + speed / 8);
  return {
    speedKmh: speed,
    rpm,
    coolantC: 90 - 70 * Math.exp(-engineRunningS / 180),
    intakeAirC: 24 + 6 * (1 - Math.exp(-engineRunningS / 600)),
    loadPct,
    throttlePct,
    mapKpa: Math.min(99, 30 + loadPct * 0.65),
    timingAdvanceDeg: 8 + (1 - effort) * 14,
    mafGs: Math.max(1.8, (rpm / 1000) * (loadPct / 100) * 9),
    runtimeS: engineRunningS,
    batteryV: 14.1 + 0.05 * Math.sin(engineRunningS / 7),
  };
}
