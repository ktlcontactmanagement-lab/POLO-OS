import { BaseSerialLink } from '../hardware/serialLink';
import { simulatedEngine } from '../simulation/driveCycle';
import { dtcToBytes } from './dtc';
import { ELM_PROTOCOLS, PID_BY_NUMBER, encodeSupportedPids } from './pids';

/**
 * Émulateur d'adaptateur ELM327 relié à un calculateur moteur FICTIF sur ligne K.
 * Il sert au développement de l'interface et aux tests ; ses réponses suivent le format
 * ELM327 (écho, « SEARCHING... », prompt « > ») pour exercer le vrai client.
 * Toutes les données issues de ce lien sont marquées « simulées » (kind = 'simulated').
 */
export interface SimulatedEcuScenario {
  /** Protocole « négocié » en mode automatique (défaut : 5 = KWP2000 init rapide). */
  protocol: string;
  /** PID du service 01 pris en charge par le calculateur simulé. */
  supportedPids: number[];
  storedDtcs: string[];
  pendingDtcs: string[];
  milOn: boolean;
  ignitionOn: boolean;
  /** Latence de réponse par commande (ms). */
  latencyMs: number;
  /** Durée de l'initialisation ligne K au premier PID (ms). */
  busInitMs: number;
  /** Si défini : la liaison se coupe après ce délai (ms) — test de déconnexion. */
  dropAfterMs?: number;
  /** Valeur du PID 1C (6 = EOBD). */
  obdStandard: number;
}

export const DEFAULT_SIM_SCENARIO: SimulatedEcuScenario = {
  protocol: '5',
  // Ensemble plausible pour un calculateur essence EOBD de cette époque ; à remplacer par la
  // liste réellement lue sur la voiture (écran Diagnostic) une fois l'adaptateur branché.
  supportedPids: [0x01, 0x03, 0x04, 0x05, 0x06, 0x07, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f, 0x11, 0x13, 0x14, 0x15, 0x1c],
  storedDtcs: [],
  pendingDtcs: [],
  milOn: false,
  ignitionOn: true,
  latencyMs: 25,
  busInitMs: 400,
  obdStandard: 6,
};

export class SimulatedElm327Link extends BaseSerialLink {
  readonly kind = 'simulated' as const;
  readonly label = 'Simulateur ELM327';
  private opened = false;
  private pending = '';
  private echo = true;
  private linefeeds = true;
  private spaces = true;
  private protocolSetting = '0';
  private busReady = false;
  private engineStart = 0;
  private dropTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();
  readonly scenario: SimulatedEcuScenario;

  constructor(
    scenario: Partial<SimulatedEcuScenario> = {},
    private readonly now: () => number = Date.now,
  ) {
    super();
    this.scenario = { ...DEFAULT_SIM_SCENARIO, ...scenario };
  }

  get isOpen(): boolean {
    return this.opened;
  }

  async open(): Promise<void> {
    this.opened = true;
    this.engineStart = this.now();
    if (this.scenario.dropAfterMs !== undefined) {
      this.dropTimer = setTimeout(() => this.simulateDrop('Liaison perdue (simulation)'), this.scenario.dropAfterMs);
    }
  }

  async close(): Promise<void> {
    if (!this.opened) return;
    this.opened = false;
    this.clearTimers();
    this.emitClose('Fermé');
  }

  /** Coupe brutalement la liaison (test de déconnexion). */
  simulateDrop(reason = 'Liaison perdue (simulation)'): void {
    if (!this.opened) return;
    this.opened = false;
    this.clearTimers();
    this.emitClose(reason);
  }

  setIgnition(on: boolean): void {
    this.scenario.ignitionOn = on;
    if (!on) this.busReady = false;
    else this.engineStart = this.now();
  }

  async write(text: string): Promise<void> {
    if (!this.opened) throw new Error('Port fermé');
    this.pending += text;
    let idx: number;
    while ((idx = this.pending.indexOf('\r')) >= 0) {
      const cmd = this.pending.slice(0, idx).trim().toUpperCase().replace(/\s+/g, '');
      this.pending = this.pending.slice(idx + 1);
      this.respond(cmd);
    }
  }

  private clearTimers(): void {
    if (this.dropTimer) clearTimeout(this.dropTimer);
    this.dropTimer = null;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
  }

  private respond(cmd: string): void {
    const { lines, delay } = this.handle(cmd);
    const eol = this.linefeeds ? '\r\n' : '\r';
    const echo = this.echo ? `${cmd}${eol}` : '';
    const body = lines.map((l) => this.format(l)).join(eol);
    const t = setTimeout(() => {
      this.timers.delete(t);
      if (this.opened) this.emitData(`${echo}${body}${eol}${eol}>`);
    }, delay);
    this.timers.add(t);
  }

  private format(line: string): string {
    if (!/^[0-9A-F]+$/.test(line) || line.length % 2 !== 0) return line;
    return this.spaces ? (line.match(/../g) ?? []).join(' ') : line;
  }

  private handle(cmd: string): { lines: string[]; delay: number } {
    const d = this.scenario.latencyMs;
    if (cmd.startsWith('AT')) return { lines: this.handleAt(cmd.slice(2)), delay: cmd === 'ATZ' ? d * 4 : d };
    if (!/^[0-9A-F]+$/.test(cmd)) return { lines: ['?'], delay: d };
    if (!this.scenario.ignitionOn) {
      return { lines: this.busReady ? ['NO DATA'] : ['SEARCHING...', 'UNABLE TO CONNECT'], delay: d * 4 };
    }
    let delay = d;
    const prefix: string[] = [];
    if (!this.busReady) {
      this.busReady = true;
      delay += this.scenario.busInitMs;
      if (this.protocolSetting === '0') prefix.push('SEARCHING...');
    }
    return { lines: [...prefix, ...this.handleObd(cmd)], delay };
  }

  private handleAt(at: string): string[] {
    if (at === 'Z' || at === 'WS' || at === 'D') {
      this.echo = true;
      this.linefeeds = true;
      this.spaces = true;
      this.busReady = false;
      return ['', 'ELM327 v1.5 SIM'];
    }
    if (at === 'I') return ['ELM327 v1.5 SIM'];
    if (at === '@1') return ['POLO OS SIMULATEUR'];
    if (/^E[01]$/.test(at)) return (this.echo = at === 'E1'), ['OK'];
    if (/^L[01]$/.test(at)) return (this.linefeeds = at === 'L1'), ['OK'];
    if (/^S[01]$/.test(at)) return (this.spaces = at === 'S1'), ['OK'];
    if (/^SP[0-9A-C]$/.test(at)) {
      this.protocolSetting = at.slice(2);
      this.busReady = false;
      return ['OK'];
    }
    if (at === 'DPN') return [this.protocolSetting === '0' ? `A${this.scenario.protocol}` : this.protocolSetting];
    if (at === 'DP') return [ELM_PROTOCOLS[this.activeProtocol()] ?? 'AUTO'];
    if (at === 'RV') {
      const v = this.scenario.ignitionOn ? simulatedEngine(this.elapsedS()).batteryV : 12.4;
      return [`${v.toFixed(1)}V`];
    }
    if (/^(H[01]|AT[0-2]|ST[0-9A-F]{2}|TP[0-9A-C])$/.test(at)) return ['OK'];
    return ['?'];
  }

  private activeProtocol(): string {
    return this.protocolSetting === '0' ? this.scenario.protocol : this.protocolSetting;
  }

  private elapsedS(): number {
    return Math.max(0, (this.now() - this.engineStart) / 1000);
  }

  private handleObd(cmd: string): string[] {
    const mode = cmd.slice(0, 2);
    if (mode === '01' && cmd.length === 4) {
      const pid = parseInt(cmd.slice(2), 16);
      const data = this.pidData(pid);
      if (!data) return ['NO DATA'];
      return [hex([0x41, pid, ...data])];
    }
    if (mode === '03' || mode === '07') {
      const codes = mode === '03' ? this.scenario.storedDtcs : this.scenario.pendingDtcs;
      const service = mode === '03' ? 0x43 : 0x47;
      const bytes = codes.flatMap((c) => dtcToBytes(c));
      const lines: string[] = [];
      // Format ligne K : 3 codes par trame, complétés par des zéros.
      for (let i = 0; i < Math.max(1, Math.ceil(bytes.length / 6)); i++) {
        const chunk = bytes.slice(i * 6, i * 6 + 6);
        while (chunk.length < 6) chunk.push(0);
        lines.push(hex([service, ...chunk]));
      }
      return lines;
    }
    return ['NO DATA'];
  }

  private pidData(pid: number): number[] | null {
    const supported = this.scenario.supportedPids;
    if (pid === 0x00 || pid === 0x20 || pid === 0x40) {
      if (pid !== 0x00 && !supported.includes(pid)) return null;
      return encodeSupportedPids(pid, supported);
    }
    if (!supported.includes(pid)) return null;
    const e = simulatedEngine(this.elapsedS());
    const u8 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
    const u16 = (v: number) => {
      const n = Math.max(0, Math.min(65535, Math.round(v)));
      return [n >> 8, n & 0xff];
    };
    switch (pid) {
      case 0x01: {
        const count = this.scenario.storedDtcs.length & 0x7f;
        return [(this.scenario.milOn ? 0x80 : 0) | count, 0x07, 0x65, 0x00];
      }
      case 0x03:
        return [0x02, 0x00];
      case 0x04:
        return [u8((e.loadPct * 255) / 100)];
      case 0x05:
        return [u8(e.coolantC + 40)];
      case 0x06:
        return [u8(128 + 2 * Math.sin(this.elapsedS() / 3))];
      case 0x07:
        return [u8(131)];
      case 0x0b:
        return [u8(e.mapKpa)];
      case 0x0c:
        return u16(e.rpm * 4);
      case 0x0d:
        return [u8(e.speedKmh)];
      case 0x0e:
        return [u8((e.timingAdvanceDeg + 64) * 2)];
      case 0x0f:
        return [u8(e.intakeAirC + 40)];
      case 0x10:
        return u16(e.mafGs * 100);
      case 0x11:
        return [u8((e.throttlePct * 255) / 100)];
      case 0x13:
        return [0x03];
      case 0x14:
      case 0x15:
        return [u8(90 + 60 * Math.sin(this.elapsedS())), 0xff];
      case 0x1c:
        return [this.scenario.obdStandard];
      case 0x1f:
        return u16(e.runtimeS);
      case 0x42:
        return u16(e.batteryV * 1000);
      default: {
        const def = PID_BY_NUMBER.get(pid);
        return def ? new Array<number>(def.bytes).fill(0) : null;
      }
    }
  }
}

function hex(bytes: readonly number[]): string {
  return bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join('');
}
