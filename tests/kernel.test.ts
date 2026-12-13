import { afterEach, describe, expect, it, vi } from 'vitest';
import { PoloKernel } from '../src/core/kernel';
import { MemoryKeyValueStore } from '../src/modules/storage/keyValue';
import { SimulatedRouteSource } from '../src/modules/location/sources';
import { SimulatedElm327Link } from '../src/modules/obd/simulatedElm327';
import { MemoryTripRepository } from '../src/modules/trips/repository';
import type { Platform } from '../src/platform/platform';

function fakePlatform(overrides: Partial<Platform> = {}): Platform {
  return {
    name: 'Test',
    isNativeAndroid: false,
    createLocationSource: (s) => (s === 'simulated' ? new SimulatedRouteSource(1000) : null),
    createObdLink: (s) => (s === 'simulated' ? new SimulatedElm327Link({ latencyMs: 0, busInitMs: 0 }) : null),
    canRequestSerialPort: false,
    requestSerialPort: () => Promise.reject(new Error('non')),
    saveFile: async (n) => n,
    canOpenNavigation: false,
    openNavigation: async () => false,
    ...overrides,
  };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Noyau Polo OS', () => {
  it('démarre toutes les étapes avec les réglages par défaut (aucune source simulée)', async () => {
    const kernel = new PoloKernel({ platform: fakePlatform(), kv: new MemoryKeyValueStore(), openRepository: async () => new MemoryTripRepository() });
    await kernel.start();
    const steps = kernel.boot.get().steps;
    expect(kernel.boot.get().done).toBe(true);
    expect(steps.find((s) => s.id === 'storage')!.status).toBe('done');
    // Réglage par défaut « device » : indisponible sur la plateforme de test, signalé tel quel.
    expect(kernel.location.state.get().status.state).toBe('unavailable');
    expect(kernel.obd.state.get().phase).toBe('off');
    expect(kernel.sources.get()).toEqual({ location: 'device', obd: 'off', demo: false });
    await kernel.shutdown();
  });

  it('se replie sur un stockage volatile signalé si IndexedDB échoue', async () => {
    const kernel = new PoloKernel({
      platform: fakePlatform(),
      kv: new MemoryKeyValueStore(),
      openRepository: () => Promise.reject(new Error('quota')),
    });
    await kernel.start();
    expect(kernel.boot.get().steps.find((s) => s.id === 'storage')!.status).toBe('failed');
    expect(kernel.storageHealth.get().persistent).toBe(false);
    expect(kernel.logger.entries.get().some((e) => e.level === 'error')).toBe(true);
    await kernel.shutdown();
  });

  it('mode démonstration : sources simulées sans modifier les réglages', async () => {
    const kv = new MemoryKeyValueStore();
    const kernel = new PoloKernel({ platform: fakePlatform(), kv, openRepository: async () => new MemoryTripRepository(), demo: true });
    await kernel.start();
    expect(kernel.sources.get()).toEqual({ location: 'simulated', obd: 'simulated', demo: true });
    expect(kernel.settings.get().sources.location).toBe('device');
    await vi.waitFor(() => expect(kernel.obd.state.get().phase).toBe('connected'), { timeout: 3000 });
    await kernel.shutdown();
  });

  it('enregistre un trajet simulé de bout en bout et le persiste', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const repo = new MemoryTripRepository();
    const kernel = new PoloKernel({ platform: fakePlatform(), kv: new MemoryKeyValueStore(), openRepository: async () => repo });
    kernel.settings.update({ sources: { location: 'simulated' }, trips: { recording: 'auto' } });
    await kernel.start();
    // Le cycle simulé démarre à l'arrêt puis accélère : le trajet démarre automatiquement.
    for (let i = 0; i < 90; i++) await vi.advanceTimersByTimeAsync(1000);
    await kernel.recorder.idle();
    const active = kernel.recorder.active;
    expect(active).not.toBeNull();
    expect(active!.provenance).toBe('simulated');
    expect(active!.distance.measuredM).toBeGreaterThan(300);
    expect(kernel.vehicle.snapshot.get().speedGps?.provenance).toBe('simulated');
    await kernel.recorder.stop();
    const trips = await repo.listTrips();
    expect(trips).toHaveLength(1);
    expect((await repo.getPoints(trips[0]!.id)).length).toBeGreaterThan(30);
    await kernel.shutdown();
  });

  it('applique un changement de source à chaud', async () => {
    const kernel = new PoloKernel({ platform: fakePlatform(), kv: new MemoryKeyValueStore(), openRepository: async () => new MemoryTripRepository() });
    await kernel.start();
    kernel.settings.update({ sources: { obd: 'simulated' } });
    await vi.waitFor(() => expect(kernel.obd.state.get().phase).toBe('connected'), { timeout: 3000 });
    await vi.waitFor(() => expect(kernel.vehicle.snapshot.get().rpm).toBeDefined(), { timeout: 3000 });
    kernel.settings.update({ sources: { obd: 'off' } });
    expect(kernel.obd.state.get().phase).toBe('off');
    expect(kernel.vehicle.snapshot.get().rpm).toBeUndefined();
    await kernel.shutdown();
  });
});
