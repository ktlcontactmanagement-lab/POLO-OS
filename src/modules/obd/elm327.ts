import type { SerialLink } from '../hardware/serialLink';
import { describeDtc, hexToBytes, parseDtcResponse, type DiagnosticTroubleCode } from './dtc';
import {
  ELM_PROTOCOLS,
  OBD_STANDARDS,
  decodeMonitorStatus,
  decodeSupportedPids,
  isCanProtocol,
  type MonitorStatus,
} from './pids';

/**
 * Client ELM327 en LECTURE SEULE.
 *
 * Seules les commandes de la liste blanche peuvent être envoyées : configuration de
 * l'adaptateur (AT…) et services OBD de lecture (01, 03, 07, 09). Le service 04
 * (effacement des codes et des moniteurs) et toute commande d'écriture sont refusés
 * avant même d'atteindre l'adaptateur.
 */

const ALLOWED_AT = /^AT(Z|WS|D|I|@1|E[01]|L[01]|S[01]|H[01]|AT[0-2]|SP[0-9A-C]|TP[0-9A-C]|DPN?|RV|ST[0-9A-F]{2})$/;
const ALLOWED_OBD = /^(01[0-9A-F]{2}|03|07|09[0-9A-F]{2})$/;

export class ObdReadOnlyViolation extends Error {
  constructor(command: string) {
    super(`Commande refusée (lecture seule) : ${command}`);
    this.name = 'ObdReadOnlyViolation';
  }
}

export function isCommandAllowed(command: string): boolean {
  const c = command.replace(/\s+/g, '').toUpperCase();
  return ALLOWED_AT.test(c) || ALLOWED_OBD.test(c);
}

export type ObdErrorCode =
  | 'NO_DATA'
  | 'UNABLE_TO_CONNECT'
  | 'BUS_INIT'
  | 'UNKNOWN_COMMAND'
  | 'BUS_ERROR'
  | 'STOPPED'
  | 'TIMEOUT'
  | 'LINK_CLOSED'
  | 'BAD_RESPONSE';

export class ObdError extends Error {
  constructor(
    readonly code: ObdErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ObdError';
  }
}

const ERROR_PATTERNS: readonly [RegExp, ObdErrorCode, string][] = [
  [/^NO ?DATA/, 'NO_DATA', 'Aucune donnée'],
  [/UNABLE ?TO ?CONNECT/, 'UNABLE_TO_CONNECT', 'Le calculateur ne répond pas (contact coupé ?)'],
  [/BUS ?INIT.*ERROR/, 'BUS_INIT', 'Échec d’initialisation de la ligne K'],
  [/^(CAN|BUS|FB|DATA|ACT) ?ERROR|^ERR\d+|^LV RESET|^BUFFER FULL/, 'BUS_ERROR', 'Erreur de communication'],
  [/^STOPPED/, 'STOPPED', 'Requête interrompue'],
  [/^\?$/, 'UNKNOWN_COMMAND', 'Commande non reconnue par l’adaptateur'],
];

/** Découpe et nettoie une réponse brute (sans le prompt « > »). */
export function cleanResponse(raw: string, command: string): string[] {
  const normalizedCommand = command.replace(/\s+/g, '').toUpperCase();
  return raw
    .split(/[\r\n]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .filter((l) => l.replace(/\s+/g, '').toUpperCase() !== normalizedCommand)
    .filter((l) => !/^SEARCHING/i.test(l))
    .filter((l) => !/^BUS ?INIT:? *\.*\s*OK$/i.test(l));
}

/** Lève une `ObdError` si la réponse est un message d'erreur de l'adaptateur. */
export function assertNoError(lines: readonly string[]): void {
  for (const line of lines) {
    const upper = line.toUpperCase();
    for (const [re, code, message] of ERROR_PATTERNS) {
      if (re.test(upper)) throw new ObdError(code, message);
    }
  }
}

/** Extrait les octets de données d'une réponse au service 01 pour un PID donné. */
export function extractPidData(lines: readonly string[], pid: number): number[] | null {
  for (const line of lines) {
    const bytes = hexToBytes(line.replace(/^[0-9A-F]:/i, ''));
    const idx = bytes.findIndex((b, i) => b === 0x41 && bytes[i + 1] === pid);
    if (idx >= 0) return bytes.slice(idx + 2);
  }
  return null;
}

export interface AdapterInfo {
  identity: string | null;
  description: string | null;
}

export interface VehicleLinkInfo {
  protocol: string | null;
  protocolLabel: string | null;
  supportedPids: number[];
}

export class Elm327Client {
  private queue: Promise<unknown> = Promise.resolve();
  private protocol: string | null = null;

  constructor(
    private readonly link: SerialLink,
    private readonly defaultTimeoutMs = 2_500,
  ) {}

  get currentProtocol(): string | null {
    return this.protocol;
  }

  /** Envoie une commande (sérialisée) et retourne les lignes de réponse nettoyées. */
  send(command: string, timeoutMs = this.defaultTimeoutMs): Promise<string[]> {
    const cmd = command.replace(/\s+/g, '').toUpperCase();
    if (!isCommandAllowed(cmd)) return Promise.reject(new ObdReadOnlyViolation(cmd));
    const run = this.queue.then(() => this.exchange(cmd, timeoutMs));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private exchange(command: string, timeoutMs: number): Promise<string[]> {
    return new Promise<string[]>((resolve, reject) => {
      let buffer = '';
      let settled = false;
      const finish = (fn: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        offData();
        offClose();
        fn();
      };
      const offData = this.link.onData((chunk) => {
        buffer += chunk;
        const prompt = buffer.indexOf('>');
        if (prompt >= 0) {
          const raw = buffer.slice(0, prompt);
          finish(() => resolve(cleanResponse(raw, command)));
        }
      });
      const offClose = this.link.onClose((reason) =>
        finish(() => reject(new ObdError('LINK_CLOSED', `Liaison fermée : ${reason}`))),
      );
      const timer = setTimeout(
        () => finish(() => reject(new ObdError('TIMEOUT', `Pas de réponse à ${command} (${timeoutMs} ms)`))),
        timeoutMs,
      );
      this.link.write(`${command}\r`).catch((e: unknown) =>
        finish(() => reject(new ObdError('LINK_CLOSED', `Écriture impossible : ${e instanceof Error ? e.message : String(e)}`))),
      );
    });
  }

  /** Réinitialise et configure l'adaptateur. Ne communique pas encore avec la voiture. */
  async initialize(protocol: 'auto' | '3' | '4' | '5'): Promise<AdapterInfo> {
    const reset = await this.send('ATZ', 5_000);
    const identity = reset.find((l) => /ELM|STN|OBD/i.test(l)) ?? reset[reset.length - 1] ?? null;
    for (const cmd of ['ATE0', 'ATL0', 'ATS0', 'ATH0', 'ATAT1']) {
      const lines = await this.send(cmd);
      assertNoError(lines);
    }
    assertNoError(await this.send(`ATSP${protocol === 'auto' ? '0' : protocol}`));
    let description: string | null = null;
    try {
      const lines = await this.send('AT@1');
      assertNoError(lines);
      description = lines.join(' ') || null;
    } catch {
      description = null; // non pris en charge par de nombreux clones
    }
    this.protocol = null;
    return { identity, description };
  }

  /**
   * Établit la communication avec le calculateur moteur (PID 0100) puis identifie le protocole.
   * Sur ligne K, l'initialisation peut prendre plusieurs secondes.
   */
  async connectVehicle(timeoutMs = 15_000): Promise<VehicleLinkInfo> {
    const lines = await this.send('0100', timeoutMs);
    assertNoError(lines);
    const supported = new Set<number>();
    let found = false;
    for (const line of lines) {
      const data = extractPidData([line], 0x00);
      if (data) {
        found = true;
        decodeSupportedPids(0x00, data).forEach((p) => supported.add(p));
      }
    }
    if (!found) throw new ObdError('BAD_RESPONSE', 'Réponse inattendue au PID 0100');

    const dpn = await this.send('ATDPN');
    assertNoError(dpn);
    const proto = (dpn[0] ?? '').toUpperCase().replace(/^A/, '').trim() || null;
    this.protocol = proto;

    for (const base of [0x20, 0x40]) {
      if (!supported.has(base)) break;
      try {
        const res = await this.send(`01${base.toString(16).toUpperCase().padStart(2, '0')}`);
        assertNoError(res);
        const data = extractPidData(res, base);
        if (data) decodeSupportedPids(base, data).forEach((p) => supported.add(p));
      } catch {
        break;
      }
    }
    return {
      protocol: proto,
      protocolLabel: proto ? (ELM_PROTOCOLS[proto] ?? `Protocole ${proto}`) : null,
      supportedPids: [...supported].sort((a, b) => a - b),
    };
  }

  /** Lit un PID du service 01 et retourne ses octets de données. */
  async readPid(pid: number, timeoutMs?: number): Promise<number[]> {
    const lines = await this.send(`01${pid.toString(16).toUpperCase().padStart(2, '0')}`, timeoutMs);
    assertNoError(lines);
    const data = extractPidData(lines, pid);
    if (!data) throw new ObdError('BAD_RESPONSE', `Réponse inattendue au PID ${pid.toString(16)}`);
    return data;
  }

  async readMonitorStatus(): Promise<MonitorStatus> {
    return decodeMonitorStatus(await this.readPid(0x01));
  }

  async readObdStandard(): Promise<string | null> {
    const data = await this.readPid(0x1c);
    return OBD_STANDARDS[data[0] ?? -1] ?? null;
  }

  /** Tension mesurée par l'adaptateur sur la broche 16 de la prise OBD (pas par le calculateur). */
  async readAdapterVoltage(): Promise<number | null> {
    const lines = await this.send('ATRV');
    assertNoError(lines);
    const v = parseFloat((lines[0] ?? '').replace(/[^0-9.]/g, ''));
    return Number.isFinite(v) ? v : null;
  }

  async readDtcs(kind: 'stored' | 'pending'): Promise<DiagnosticTroubleCode[]> {
    const service = kind === 'stored' ? '03' : '07';
    const lines = await this.send(service, 8_000);
    try {
      assertNoError(lines);
    } catch (e) {
      if (e instanceof ObdError && e.code === 'NO_DATA') return [];
      throw e;
    }
    const serviceByte = kind === 'stored' ? 0x43 : 0x47;
    return parseDtcResponse(lines, serviceByte, isCanProtocol(this.protocol)).map(describeDtc);
  }
}
