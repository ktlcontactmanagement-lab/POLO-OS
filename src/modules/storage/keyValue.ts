/**
 * Stockage clé-valeur synchrone pour la configuration (séparée des données de trajets).
 */
export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export class MemoryKeyValueStore implements KeyValueStore {
  private readonly map = new Map<string, string>();
  get(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  set(key: string, value: string): void {
    this.map.set(key, value);
  }
  remove(key: string): void {
    this.map.delete(key);
  }
}

/** Implémentation `localStorage` (navigateur et WebView Android). */
export class LocalStorageKeyValueStore implements KeyValueStore {
  constructor(private readonly storage: Storage) {}
  get(key: string): string | null {
    try {
      return this.storage.getItem(key);
    } catch {
      return null;
    }
  }
  set(key: string, value: string): void {
    this.storage.setItem(key, value);
  }
  remove(key: string): void {
    this.storage.removeItem(key);
  }
}

export function createDefaultKeyValueStore(): KeyValueStore {
  try {
    if (typeof localStorage !== 'undefined') {
      const probe = '__polo_os_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return new LocalStorageKeyValueStore(localStorage);
    }
  } catch {
    // localStorage indisponible (mode privé strict, WebView restreint) : repli mémoire.
  }
  return new MemoryKeyValueStore();
}
