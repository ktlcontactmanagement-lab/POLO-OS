import { Store } from './store';
import type { KeyValueStore } from '../modules/storage/keyValue';

/**
 * Réglages de Polo OS. Version de schéma explicite : toute évolution passe par une
 * migration non destructive (les champs inconnus sont ignorés, les manquants reçoivent
 * leur valeur par défaut).
 */
export type ThemeSetting = 'dark' | 'light' | 'auto';
export type BootAnimation = 'full' | 'short' | 'off';
export type LocationSourceSetting = 'device' | 'simulated' | 'off';
export type ObdSourceSetting = 'off' | 'simulated' | 'web-serial';
/** Numéros de protocole ELM327 autorisés : auto, ISO 9141-2, KWP 5 bauds, KWP rapide. */
export type ObdProtocolSetting = 'auto' | '3' | '4' | '5';
export type TripRecordingMode = 'auto' | 'manual' | 'off';
export type SpeedSourcePreference = 'gps' | 'obd';

export interface Settings {
  schemaVersion: 1;
  appearance: {
    theme: ThemeSetting;
    /** Facteur d'échelle de l'interface (densité réelle de l'écran inconnue). */
    uiScale: number;
    bootAnimation: BootAnimation;
    reduceMotion: boolean;
  };
  sources: {
    location: LocationSourceSetting;
    obd: ObdSourceSetting;
    obdProtocol: ObdProtocolSetting;
    obdBaudRate: number;
    obdPollIntervalMs: number;
  };
  trips: {
    recording: TripRecordingMode;
    /** Si faux : seules la durée et la distance sont conservées, aucune coordonnée. */
    storeTrackPoints: boolean;
    autoStartSpeedKmh: number;
    autoStopAfterMin: number;
  };
  dashboard: {
    preferredSpeedSource: SpeedSourcePreference;
  };
  alerts: {
    coolantHighC: number;
    voltageLowV: number;
    voltageHighV: number;
  };
}

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 1,
  appearance: { theme: 'dark', uiScale: 1, bootAnimation: 'full', reduceMotion: false },
  sources: {
    location: 'device',
    obd: 'off',
    obdProtocol: 'auto',
    obdBaudRate: 38400,
    obdPollIntervalMs: 250,
  },
  trips: { recording: 'manual', storeTrackPoints: true, autoStartSpeedKmh: 8, autoStopAfterMin: 5 },
  dashboard: { preferredSpeedSource: 'gps' },
  alerts: { coolantHighC: 112, voltageLowV: 11.8, voltageHighV: 15.0 },
};

export const UI_SCALES = [0.9, 1, 1.1, 1.25] as const;
export const SETTINGS_KEY = 'polo-os.settings.v1';

type Validator<T> = (value: unknown) => value is T;
const oneOf =
  <T extends string>(...values: readonly T[]): Validator<T> =>
  (v): v is T =>
    typeof v === 'string' && (values as readonly string[]).includes(v);
const numberIn =
  (min: number, max: number): Validator<number> =>
  (v): v is number =>
    typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const bool: Validator<boolean> = (v): v is boolean => typeof v === 'boolean';

const SCHEMA: { [G in keyof Omit<Settings, 'schemaVersion'>]: { [K in keyof Settings[G]]: Validator<Settings[G][K]> } } = {
  appearance: {
    theme: oneOf<ThemeSetting>('dark', 'light', 'auto'),
    uiScale: numberIn(0.75, 1.5),
    bootAnimation: oneOf<BootAnimation>('full', 'short', 'off'),
    reduceMotion: bool,
  },
  sources: {
    location: oneOf<LocationSourceSetting>('device', 'simulated', 'off'),
    obd: oneOf<ObdSourceSetting>('off', 'simulated', 'web-serial'),
    obdProtocol: oneOf<ObdProtocolSetting>('auto', '3', '4', '5'),
    obdBaudRate: (v): v is number => v === 9600 || v === 38400 || v === 115200 || v === 500000,
    obdPollIntervalMs: numberIn(100, 5000),
  },
  trips: {
    recording: oneOf<TripRecordingMode>('auto', 'manual', 'off'),
    storeTrackPoints: bool,
    autoStartSpeedKmh: numberIn(3, 30),
    autoStopAfterMin: numberIn(1, 60),
  },
  dashboard: { preferredSpeedSource: oneOf<SpeedSourcePreference>('gps', 'obd') },
  alerts: {
    coolantHighC: numberIn(90, 130),
    voltageLowV: numberIn(10, 13),
    voltageHighV: numberIn(14, 16.5),
  },
};

/**
 * Normalise une valeur inconnue (lue depuis le stockage ou un import) en réglages valides.
 * Retourne aussi la liste des champs corrigés, journalisée par l'appelant.
 */
export function normalizeSettings(raw: unknown): { settings: Settings; corrected: string[] } {
  const corrected: string[] = [];
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const result = structuredCloneSafe(DEFAULT_SETTINGS) as unknown as Record<string, Record<string, unknown>>;
  for (const group of Object.keys(SCHEMA) as (keyof typeof SCHEMA)[]) {
    const rawGroup = source[group];
    const validators = SCHEMA[group] as Record<string, Validator<unknown>>;
    for (const key of Object.keys(validators)) {
      const value = rawGroup && typeof rawGroup === 'object' ? (rawGroup as Record<string, unknown>)[key] : undefined;
      if (value === undefined) continue;
      if (validators[key]!(value)) {
        result[group]![key] = value;
      } else {
        corrected.push(`${group}.${key}`);
      }
    }
  }
  return { settings: result as unknown as Settings, corrected };
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export type SettingsPatch = { [G in keyof Omit<Settings, 'schemaVersion'>]?: Partial<Settings[G]> };

/**
 * Service de réglages : persistance immédiate, validation à chaque écriture.
 */
export class SettingsService {
  readonly store: Store<Settings>;

  constructor(
    private readonly kv: KeyValueStore,
    onCorrected?: (fields: string[]) => void,
  ) {
    let raw: unknown = undefined;
    const text = kv.get(SETTINGS_KEY);
    if (text) {
      try {
        raw = JSON.parse(text);
      } catch {
        onCorrected?.(['<json invalide>']);
      }
    }
    const { settings, corrected } = normalizeSettings(raw);
    if (corrected.length) onCorrected?.(corrected);
    this.store = new Store(settings);
  }

  get(): Settings {
    return this.store.get();
  }

  update(patch: SettingsPatch): Settings {
    const current = this.store.get();
    const merged: Record<string, unknown> = { ...current };
    for (const group of Object.keys(patch) as (keyof SettingsPatch)[]) {
      merged[group] = { ...current[group], ...patch[group] };
    }
    const { settings, corrected } = normalizeSettings(merged);
    if (corrected.length) {
      throw new Error(`Réglage invalide : ${corrected.join(', ')}`);
    }
    this.kv.set(SETTINGS_KEY, JSON.stringify(settings));
    this.store.set(settings);
    return settings;
  }

  resetToDefaults(): Settings {
    const settings = structuredCloneSafe(DEFAULT_SETTINGS);
    this.kv.set(SETTINGS_KEY, JSON.stringify(settings));
    this.store.set(settings);
    return settings;
  }
}
