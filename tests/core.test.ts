import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../src/core/events';
import { createId, isUuid } from '../src/core/ids';
import { Logger } from '../src/core/logger';
import { DEFAULT_SETTINGS, SETTINGS_KEY, SettingsService, normalizeSettings } from '../src/core/settings';
import { Store } from '../src/core/store';
import { MemoryKeyValueStore } from '../src/modules/storage/keyValue';

describe('Store', () => {
  it('notifie les abonnés avec l’état précédent et ignore les affectations identiques', () => {
    const store = new Store({ a: 1 });
    const listener = vi.fn();
    store.subscribe(listener);
    store.patch({ a: 2 });
    expect(listener).toHaveBeenCalledWith({ a: 2 }, { a: 1 });
    const same = store.get();
    store.set(same);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('EventBus', () => {
  it('isole une erreur d’abonné', () => {
    const errors: unknown[] = [];
    const bus = new EventBus<{ ping: number }>((e) => errors.push(e));
    const ok = vi.fn();
    bus.on('ping', () => {
      throw new Error('boom');
    });
    bus.on('ping', ok);
    bus.emit('ping', 1);
    expect(ok).toHaveBeenCalledWith(1);
    expect(errors).toHaveLength(1);
  });

  it('permet de se désabonner', () => {
    const bus = new EventBus<{ ping: number }>();
    const fn = vi.fn();
    const off = bus.on('ping', fn);
    off();
    bus.emit('ping', 1);
    expect(fn).not.toHaveBeenCalled();
    expect(bus.listenerCount('ping')).toBe(0);
  });
});

describe('Logger', () => {
  it('conserve au plus `capacity` entrées', () => {
    const logger = new Logger(3);
    for (let i = 0; i < 5; i++) logger.log('info', 't', `m${i}`);
    expect(logger.entries.get().map((e) => e.message)).toEqual(['m2', 'm3', 'm4']);
  });
});

describe('Identifiants', () => {
  it('génère des UUID v4 uniques', () => {
    const ids = new Set(Array.from({ length: 200 }, () => createId()));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(isUuid(id)).toBe(true);
    expect(isUuid('pas-un-uuid')).toBe(false);
  });
});

describe('Réglages', () => {
  it('fournit les valeurs par défaut sans stockage', () => {
    const service = new SettingsService(new MemoryKeyValueStore());
    expect(service.get()).toEqual(DEFAULT_SETTINGS);
  });

  it('corrige les champs invalides sans perdre les valides', () => {
    const { settings, corrected } = normalizeSettings({
      appearance: { theme: 'neon', uiScale: 1.1 },
      sources: { obd: 'simulated', obdBaudRate: 1234 },
      inconnu: { x: 1 },
    });
    expect(settings.appearance.theme).toBe('dark');
    expect(settings.appearance.uiScale).toBe(1.1);
    expect(settings.sources.obd).toBe('simulated');
    expect(settings.sources.obdBaudRate).toBe(38400);
    expect(corrected).toEqual(['appearance.theme', 'sources.obdBaudRate']);
  });

  it('persiste et relit les réglages (redémarrage)', () => {
    const kv = new MemoryKeyValueStore();
    new SettingsService(kv).update({ trips: { recording: 'auto' }, appearance: { theme: 'light' } });
    const reloaded = new SettingsService(kv);
    expect(reloaded.get().trips.recording).toBe('auto');
    expect(reloaded.get().appearance.theme).toBe('light');
    expect(reloaded.get().trips.storeTrackPoints).toBe(true);
  });

  it('refuse une valeur invalide et ne persiste rien', () => {
    const kv = new MemoryKeyValueStore();
    const service = new SettingsService(kv);
    expect(() => service.update({ alerts: { coolantHighC: 500 } })).toThrow(/invalide/);
    expect(kv.get(SETTINGS_KEY)).toBeNull();
    expect(service.get().alerts.coolantHighC).toBe(DEFAULT_SETTINGS.alerts.coolantHighC);
  });

  it('résiste à un JSON corrompu', () => {
    const kv = new MemoryKeyValueStore();
    kv.set(SETTINGS_KEY, '{pas du json');
    const onCorrected = vi.fn();
    const service = new SettingsService(kv, onCorrected);
    expect(service.get()).toEqual(DEFAULT_SETTINGS);
    expect(onCorrected).toHaveBeenCalled();
  });
});
