import { Store } from './store';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  id: number;
  timestamp: number;
  level: LogLevel;
  module: string;
  message: string;
  data?: unknown;
}

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

/**
 * Journal applicatif en mémoire (tampon circulaire), consultable dans Diagnostic > Journal.
 * Aucune donnée n'est envoyée à l'extérieur.
 */
export class Logger {
  readonly entries = new Store<readonly LogEntry[]>([]);
  private nextId = 1;

  constructor(
    private readonly capacity = 500,
    private readonly now: () => number = Date.now,
    private readonly mirrorToConsole = false,
  ) {}

  log(level: LogLevel, module: string, message: string, data?: unknown): void {
    const entry: LogEntry = { id: this.nextId++, timestamp: this.now(), level, module, message };
    if (data !== undefined) entry.data = data;
    this.entries.set((list) => {
      const next = list.length >= this.capacity ? list.slice(list.length - this.capacity + 1) : list.slice();
      next.push(entry);
      return next;
    });
    if (this.mirrorToConsole && LEVEL_ORDER[level] >= LEVEL_ORDER.info) {
      const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.info;
      fn(`[${module}] ${message}`, data ?? '');
    }
  }

  scope(module: string): ScopedLogger {
    return {
      debug: (m, d) => this.log('debug', module, m, d),
      info: (m, d) => this.log('info', module, m, d),
      warn: (m, d) => this.log('warn', module, m, d),
      error: (m, d) => this.log('error', module, m, d),
    };
  }

  clear(): void {
    this.entries.set([]);
  }
}

export interface ScopedLogger {
  debug(message: string, data?: unknown): void;
  info(message: string, data?: unknown): void;
  warn(message: string, data?: unknown): void;
  error(message: string, data?: unknown): void;
}

export const silentLogger: ScopedLogger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}
