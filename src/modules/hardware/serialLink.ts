import type { SourceKind, Unsubscribe } from '../../core/types';

/**
 * Lien série bidirectionnel orienté texte (ASCII), commun aux adaptateurs ELM327
 * et aux récepteurs GPS NMEA. Les implémentations concrètes dépendent de la plateforme :
 *  - `WebSerialLink` : Chrome/Edge de bureau (développement sur PC, adaptateur USB) ;
 *  - transports natifs Android (Bluetooth SPP / USB-série) : phase d'intégration matérielle ;
 *  - transports simulés (tests et démonstration).
 */
export interface SerialLink {
  readonly kind: SourceKind;
  readonly label: string;
  readonly isOpen: boolean;
  open(): Promise<void>;
  close(): Promise<void>;
  write(text: string): Promise<void>;
  onData(listener: (chunk: string) => void): Unsubscribe;
  onClose(listener: (reason: string) => void): Unsubscribe;
}

/** Découpe un flux de caractères en lignes ou en trames selon un séparateur. */
export class LineSplitter {
  private buffer = '';
  constructor(private readonly separator: RegExp | string) {}

  push(chunk: string): string[] {
    this.buffer += chunk;
    const parts = this.buffer.split(this.separator);
    this.buffer = parts.pop() ?? '';
    return parts.filter((p) => p.length > 0);
  }

  reset(): void {
    this.buffer = '';
  }
}

/** Petite base commune : gestion des abonnés. */
export abstract class BaseSerialLink implements SerialLink {
  abstract readonly kind: SourceKind;
  abstract readonly label: string;
  abstract readonly isOpen: boolean;
  private readonly dataListeners = new Set<(chunk: string) => void>();
  private readonly closeListeners = new Set<(reason: string) => void>();

  abstract open(): Promise<void>;
  abstract close(): Promise<void>;
  abstract write(text: string): Promise<void>;

  onData(listener: (chunk: string) => void): Unsubscribe {
    this.dataListeners.add(listener);
    return () => this.dataListeners.delete(listener);
  }

  onClose(listener: (reason: string) => void): Unsubscribe {
    this.closeListeners.add(listener);
    return () => this.closeListeners.delete(listener);
  }

  protected emitData(chunk: string): void {
    for (const l of [...this.dataListeners]) l(chunk);
  }

  protected emitClose(reason: string): void {
    for (const l of [...this.closeListeners]) l(reason);
  }
}

// --- Web Serial (types minimaux : l'API n'est pas dans lib.dom de TypeScript) ---

interface WebSerialPort {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  getInfo?(): { usbVendorId?: number; usbProductId?: number };
}

interface WebSerial {
  requestPort(options?: unknown): Promise<WebSerialPort>;
  getPorts(): Promise<WebSerialPort[]>;
}

export function getWebSerial(): WebSerial | null {
  const nav = (globalThis as { navigator?: { serial?: WebSerial } }).navigator;
  return nav?.serial ?? null;
}

export function isWebSerialAvailable(): boolean {
  return getWebSerial() !== null;
}

/**
 * Lien Web Serial. `requestPort()` doit être appelé depuis un geste utilisateur :
 * l'interface propose donc un bouton « Choisir le port série ».
 */
export class WebSerialLink extends BaseSerialLink {
  readonly kind = 'real' as const;
  readonly label: string;
  private port: WebSerialPort | null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private opened = false;
  private readonly encoder = new TextEncoder();
  private readonly decoder = new TextDecoder('ascii');

  constructor(
    port: WebSerialPort | null,
    private readonly baudRate: number,
  ) {
    super();
    this.port = port;
    const info = port?.getInfo?.();
    this.label = info?.usbVendorId
      ? `Port série USB ${info.usbVendorId.toString(16).padStart(4, '0')}:${(info.usbProductId ?? 0).toString(16).padStart(4, '0')}`
      : 'Port série';
  }

  /** Demande à l'utilisateur de choisir un port (geste utilisateur requis). */
  static async request(baudRate: number): Promise<WebSerialLink> {
    const serial = getWebSerial();
    if (!serial) throw new Error('Web Serial indisponible sur cette plateforme');
    const port = await serial.requestPort();
    return new WebSerialLink(port, baudRate);
  }

  get isOpen(): boolean {
    return this.opened;
  }

  async open(): Promise<void> {
    if (!this.port) throw new Error('Aucun port série sélectionné');
    if (this.opened) return;
    await this.port.open({ baudRate: this.baudRate });
    this.opened = true;
    void this.readLoop();
  }

  private async readLoop(): Promise<void> {
    const readable = this.port?.readable;
    if (!readable) return;
    this.reader = readable.getReader();
    try {
      for (;;) {
        const { value, done } = await this.reader.read();
        if (done) break;
        if (value) this.emitData(this.decoder.decode(value, { stream: true }));
      }
    } catch (e) {
      this.emitClose(e instanceof Error ? e.message : 'Lecture série interrompue');
    } finally {
      this.reader?.releaseLock();
      this.reader = null;
    }
  }

  async write(text: string): Promise<void> {
    const writable = this.port?.writable;
    if (!this.opened || !writable) throw new Error('Port série fermé');
    const writer = writable.getWriter();
    try {
      await writer.write(this.encoder.encode(text));
    } finally {
      writer.releaseLock();
    }
  }

  async close(): Promise<void> {
    if (!this.opened) return;
    this.opened = false;
    try {
      await this.reader?.cancel();
    } catch {
      // ignoré : le lecteur peut déjà être libéré
    }
    try {
      await this.port?.close();
    } finally {
      this.emitClose('Port série fermé');
    }
  }
}
