/**
 * Types transverses de Polo OS.
 *
 * Règle fondamentale : toute donnée affichée ou stockée porte sa provenance.
 * Une valeur simulée ne doit jamais pouvoir être confondue avec une valeur mesurée.
 */

/** Origine d'une valeur. */
export type Provenance =
  /** Valeur lue sur un capteur ou un calculateur réel. */
  | 'measured'
  /** Valeur produite par un simulateur de développement. */
  | 'simulated'
  /** Valeur calculée à partir de mesures incomplètes (ex. distance sur une coupure GPS). */
  | 'estimated';

/** Nature d'une source de données. */
export type SourceKind = 'real' | 'simulated';

export function provenanceOf(kind: SourceKind): Extract<Provenance, 'measured' | 'simulated'> {
  return kind === 'simulated' ? 'simulated' : 'measured';
}

/** Identifiants des familles de sources. Stables : utilisés dans les exports. */
export type DataSourceId =
  | 'obd' // calculateur moteur via OBD-II
  | 'adapter' // mesure faite par l'adaptateur lui-même (ex. tension ATRV)
  | 'gps' // récepteur de position
  | 'computed'; // valeur dérivée par Polo OS

/** Une valeur horodatée et qualifiée. */
export interface Reading<T = number> {
  value: T;
  unit: string;
  /** Horodatage de la mesure (epoch ms). */
  timestamp: number;
  source: DataSourceId;
  provenance: Provenance;
}

/**
 * État d'un lien vers un périphérique ou une source.
 * `unavailable` : la plateforme ne le permet pas (ex. Web Serial absent).
 * `disabled` : désactivé dans les réglages.
 */
export type LinkState =
  | 'disabled'
  | 'unavailable'
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'degraded'
  | 'disconnected'
  | 'error';

export interface LinkStatus {
  state: LinkState;
  /** Message court destiné à l'utilisateur (français). */
  detail?: string;
  /** Nature de la source active, si connue. */
  kind?: SourceKind;
  /** Libellé de la source active (ex. « Simulateur ELM327 »). */
  sourceLabel?: string;
  since: number;
}

export type Unsubscribe = () => void;
