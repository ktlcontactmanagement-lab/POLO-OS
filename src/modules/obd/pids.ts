/**
 * Paramètres OBD-II mode 01 (SAE J1979 / ISO 15031-5) utilisés par Polo OS.
 * Seuls les paramètres que le calculateur déclare pris en charge (PID 00/20/40…) sont interrogés.
 * Rien ne garantit qu'un calculateur de 2003 les prenne tous en charge : c'est vérifié à la connexion.
 */

export type VehicleSignal =
  | 'engineLoad'
  | 'coolantTemp'
  | 'shortFuelTrim1'
  | 'longFuelTrim1'
  | 'intakeMap'
  | 'rpm'
  | 'speedObd'
  | 'timingAdvance'
  | 'intakeAirTemp'
  | 'maf'
  | 'throttle'
  | 'runTime'
  | 'fuelLevel'
  | 'baroPressure'
  | 'moduleVoltage'
  | 'ambientTemp';

export interface PidDefinition {
  pid: number;
  signal: VehicleSignal;
  label: string;
  unit: string;
  bytes: number;
  decimals: number;
  /** Priorité d'interrogation : 1 = chaque cycle, 5 = un cycle sur cinq, etc. */
  every: number;
  decode(data: readonly number[]): number;
}

const A = (d: readonly number[]) => d[0] ?? 0;
const B = (d: readonly number[]) => d[1] ?? 0;

export const PIDS: readonly PidDefinition[] = [
  { pid: 0x04, signal: 'engineLoad', label: 'Charge moteur calculée', unit: '%', bytes: 1, decimals: 0, every: 2, decode: (d) => (A(d) * 100) / 255 },
  { pid: 0x05, signal: 'coolantTemp', label: 'Température liquide de refroidissement', unit: '°C', bytes: 1, decimals: 0, every: 10, decode: (d) => A(d) - 40 },
  { pid: 0x06, signal: 'shortFuelTrim1', label: 'Correction carburant court terme (banc 1)', unit: '%', bytes: 1, decimals: 1, every: 10, decode: (d) => ((A(d) - 128) * 100) / 128 },
  { pid: 0x07, signal: 'longFuelTrim1', label: 'Correction carburant long terme (banc 1)', unit: '%', bytes: 1, decimals: 1, every: 20, decode: (d) => ((A(d) - 128) * 100) / 128 },
  { pid: 0x0b, signal: 'intakeMap', label: 'Pression collecteur d’admission', unit: 'kPa', bytes: 1, decimals: 0, every: 3, decode: (d) => A(d) },
  { pid: 0x0c, signal: 'rpm', label: 'Régime moteur', unit: 'tr/min', bytes: 2, decimals: 0, every: 1, decode: (d) => (256 * A(d) + B(d)) / 4 },
  { pid: 0x0d, signal: 'speedObd', label: 'Vitesse véhicule (calculateur)', unit: 'km/h', bytes: 1, decimals: 0, every: 1, decode: (d) => A(d) },
  { pid: 0x0e, signal: 'timingAdvance', label: 'Avance à l’allumage', unit: '°', bytes: 1, decimals: 1, every: 5, decode: (d) => A(d) / 2 - 64 },
  { pid: 0x0f, signal: 'intakeAirTemp', label: 'Température air d’admission', unit: '°C', bytes: 1, decimals: 0, every: 10, decode: (d) => A(d) - 40 },
  { pid: 0x10, signal: 'maf', label: 'Débit d’air (MAF)', unit: 'g/s', bytes: 2, decimals: 1, every: 3, decode: (d) => (256 * A(d) + B(d)) / 100 },
  { pid: 0x11, signal: 'throttle', label: 'Position papillon', unit: '%', bytes: 1, decimals: 0, every: 2, decode: (d) => (A(d) * 100) / 255 },
  { pid: 0x1f, signal: 'runTime', label: 'Temps depuis le démarrage', unit: 's', bytes: 2, decimals: 0, every: 10, decode: (d) => 256 * A(d) + B(d) },
  { pid: 0x2f, signal: 'fuelLevel', label: 'Niveau de carburant', unit: '%', bytes: 1, decimals: 0, every: 20, decode: (d) => (A(d) * 100) / 255 },
  { pid: 0x33, signal: 'baroPressure', label: 'Pression atmosphérique', unit: 'kPa', bytes: 1, decimals: 0, every: 30, decode: (d) => A(d) },
  { pid: 0x42, signal: 'moduleVoltage', label: 'Tension calculateur', unit: 'V', bytes: 2, decimals: 2, every: 10, decode: (d) => (256 * A(d) + B(d)) / 1000 },
  { pid: 0x46, signal: 'ambientTemp', label: 'Température extérieure', unit: '°C', bytes: 1, decimals: 0, every: 30, decode: (d) => A(d) - 40 },
];

export const PID_BY_NUMBER: ReadonlyMap<number, PidDefinition> = new Map(PIDS.map((p) => [p.pid, p]));
export const PID_BY_SIGNAL: ReadonlyMap<VehicleSignal, PidDefinition> = new Map(PIDS.map((p) => [p.signal, p]));

/**
 * Décode un masque de PID pris en charge (réponse aux PID 00, 20, 40…).
 * `base` est le PID interrogé ; le bit de poids fort du premier octet correspond à base+1.
 */
export function decodeSupportedPids(base: number, data: readonly number[]): number[] {
  const supported: number[] = [];
  for (let byte = 0; byte < 4; byte++) {
    const v = data[byte] ?? 0;
    for (let bit = 0; bit < 8; bit++) {
      if (v & (0x80 >> bit)) supported.push(base + byte * 8 + bit + 1);
    }
  }
  return supported;
}

/** Encode l'inverse (utilisé par le simulateur). */
export function encodeSupportedPids(base: number, pids: readonly number[]): number[] {
  const out = [0, 0, 0, 0];
  for (const pid of pids) {
    const offset = pid - base - 1;
    if (offset < 0 || offset >= 32) continue;
    out[offset >> 3]! |= 0x80 >> (offset & 7);
  }
  return out;
}

/** PID 01 : état des moniteurs depuis l'effacement des codes. */
export interface MonitorStatus {
  milOn: boolean;
  dtcCount: number;
}

export function decodeMonitorStatus(data: readonly number[]): MonitorStatus {
  const a = A(data);
  return { milOn: (a & 0x80) !== 0, dtcCount: a & 0x7f };
}

/** PID 1C : norme OBD à laquelle le véhicule déclare se conformer. */
export const OBD_STANDARDS: Readonly<Record<number, string>> = {
  1: 'OBD-II (CARB)',
  2: 'OBD (EPA)',
  3: 'OBD et OBD-II',
  4: 'OBD-I',
  5: 'Non conforme OBD',
  6: 'EOBD (Europe)',
  7: 'EOBD et OBD-II',
  8: 'EOBD et OBD',
  9: 'EOBD, OBD et OBD-II',
  10: 'JOBD (Japon)',
  11: 'JOBD et OBD-II',
  12: 'JOBD et EOBD',
  13: 'JOBD, EOBD et OBD-II',
};

/** Protocoles ELM327 (réponse à ATDPN). */
export const ELM_PROTOCOLS: Readonly<Record<string, string>> = {
  '0': 'Automatique',
  '1': 'SAE J1850 PWM',
  '2': 'SAE J1850 VPW',
  '3': 'ISO 9141-2 (ligne K)',
  '4': 'ISO 14230-4 KWP2000, init 5 bauds (ligne K)',
  '5': 'ISO 14230-4 KWP2000, init rapide (ligne K)',
  '6': 'ISO 15765-4 CAN 11 bits 500 kbit/s',
  '7': 'ISO 15765-4 CAN 29 bits 500 kbit/s',
  '8': 'ISO 15765-4 CAN 11 bits 250 kbit/s',
  '9': 'ISO 15765-4 CAN 29 bits 250 kbit/s',
  A: 'SAE J1939 CAN',
  B: 'CAN utilisateur 1',
  C: 'CAN utilisateur 2',
};

export function isCanProtocol(protocol: string | null): boolean {
  return protocol !== null && ['6', '7', '8', '9', 'A', 'B', 'C'].includes(protocol);
}
