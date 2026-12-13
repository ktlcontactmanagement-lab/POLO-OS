import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Reading } from '../src/core/types';
import { BaseSerialLink } from '../src/modules/hardware/serialLink';
import { bytesToDtc, describeDtc, dtcToBytes, parseDtcResponse } from '../src/modules/obd/dtc';
import {
  Elm327Client,
  ObdError,
  ObdReadOnlyViolation,
  cleanResponse,
  extractPidData,
  isCommandAllowed,
} from '../src/modules/obd/elm327';
import { ObdService } from '../src/modules/obd/obdService';
import { PID_BY_NUMBER, decodeMonitorStatus, decodeSupportedPids, encodeSupportedPids, type VehicleSignal } from '../src/modules/obd/pids';
import { SimulatedElm327Link } from '../src/modules/obd/simulatedElm327';

afterEach(() => {
  vi.useRealTimers();
});

const fastSim = (scenario = {}) => new SimulatedElm327Link({ latencyMs: 0, busInitMs: 0, ...scenario });

describe('Décodage des PID (SAE J1979)', () => {
  const decode = (pid: number, bytes: number[]) => PID_BY_NUMBER.get(pid)!.decode(bytes);
  it('décode les formules usuelles', () => {
    expect(decode(0x0c, [0x1a, 0xf8])).toBe(1726); // (256*26+248)/4
    expect(decode(0x05, [0x7b])).toBe(83);
    expect(decode(0x0d, [0x32])).toBe(50);
    expect(decode(0x04, [0xff])).toBe(100);
    expect(decode(0x0e, [0x80])).toBe(0);
    expect(decode(0x06, [0x80])).toBe(0);
    expect(decode(0x42, [0x36, 0xb0])).toBe(14);
  });

  it('encode/décode les masques de PID pris en charge', () => {
    const pids = [0x01, 0x04, 0x05, 0x0c, 0x0d, 0x1c, 0x20];
    expect(decodeSupportedPids(0x00, encodeSupportedPids(0x00, pids))).toEqual(pids);
    expect(decodeSupportedPids(0x00, [0xbe, 0x1f, 0xa8, 0x13])).toContain(0x01);
  });

  it('décode l’état MIL', () => {
    expect(decodeMonitorStatus([0x83])).toEqual({ milOn: true, dtcCount: 3 });
    expect(decodeMonitorStatus([0x00])).toEqual({ milOn: false, dtcCount: 0 });
  });
});

describe('Codes défaut', () => {
  it('convertit octets ↔ codes', () => {
    expect(bytesToDtc(0x01, 0x33)).toBe('P0133');
    expect(bytesToDtc(0x41, 0x23)).toBe('C0123');
    expect(bytesToDtc(0xc1, 0x00)).toBe('U0100');
    expect(bytesToDtc(0x00, 0x00)).toBeNull();
    for (const code of ['P0301', 'P1A2B', 'B1234', 'U3FFF']) {
      const [a, b] = dtcToBytes(code);
      expect(bytesToDtc(a, b)).toBe(code);
    }
  });

  it('analyse une réponse ligne K (3 codes par trame, remplissage)', () => {
    const codes = parseDtcResponse(['43 01 33 03 01 00 00'], 0x43, false);
    expect(codes).toEqual(['P0133', 'P0301']);
  });

  it('analyse une réponse CAN multi-trames', () => {
    const lines = ['00A', '0: 43 04 01 33 03 01', '1: 04 20 01 71 00 00'];
    expect(parseDtcResponse(lines, 0x43, true)).toEqual(['P0133', 'P0301', 'P0420', 'P0171']);
  });

  it('qualifie les codes sans inventer de description', () => {
    expect(describeDtc('P0301').description).toMatch(/cylindre 1/);
    expect(describeDtc('P1234')).toMatchObject({ scope: 'manufacturer', description: null });
    expect(describeDtc('P0999').description).toBeNull();
    expect(describeDtc('U0100').system).toBe('Réseau');
  });
});

describe('Garde lecture seule', () => {
  it('autorise uniquement les commandes de lecture', () => {
    for (const ok of ['ATZ', 'ATE0', 'ATSP0', 'ATSP5', 'ATDPN', 'ATRV', '0100', '010C', '03', '07', '0902']) {
      expect(isCommandAllowed(ok)).toBe(true);
    }
    for (const bad of ['04', '0400', '08', '2E1234', '3101', 'ATMA', 'ATPP0CSV00', 'ATBRD23', '1003', 'AT WM 81 10 F1 3E']) {
      expect(isCommandAllowed(bad)).toBe(false);
    }
  });

  it('refuse le service 04 (effacement) sans rien écrire sur le lien', async () => {
    const link = fastSim();
    const write = vi.spyOn(link, 'write');
    await link.open();
    const client = new Elm327Client(link);
    await expect(client.send('04')).rejects.toBeInstanceOf(ObdReadOnlyViolation);
    expect(write).not.toHaveBeenCalled();
  });
});

describe('Analyse des réponses ELM327', () => {
  it('retire l’écho, SEARCHING et BUS INIT OK', () => {
    const lines = cleanResponse('0100\r\nSEARCHING...\r\nBUS INIT: ...OK\r\n41 00 BE 3E B8 11\r\n\r\n', '0100');
    expect(lines).toEqual(['41 00 BE 3E B8 11']);
    expect(extractPidData(lines, 0x00)).toEqual([0xbe, 0x3e, 0xb8, 0x11]);
  });
});

describe('Elm327Client ↔ simulateur', () => {
  it('initialise, identifie le protocole et les PID pris en charge', async () => {
    const link = fastSim({ protocol: '5', supportedPids: [0x01, 0x04, 0x05, 0x0c, 0x0d, 0x1c] });
    await link.open();
    const client = new Elm327Client(link);
    const adapter = await client.initialize('auto');
    expect(adapter.identity).toMatch(/ELM327/);
    const info = await client.connectVehicle();
    expect(info.protocol).toBe('5');
    expect(info.protocolLabel).toMatch(/KWP2000/);
    expect(info.supportedPids).toEqual([0x01, 0x04, 0x05, 0x0c, 0x0d, 0x1c]);
    expect(await client.readObdStandard()).toBe('EOBD (Europe)');
    const rpm = PID_BY_NUMBER.get(0x0c)!.decode(await client.readPid(0x0c));
    expect(rpm).toBeGreaterThan(700);
    await expect(client.readPid(0x2f)).rejects.toMatchObject({ code: 'NO_DATA' });
  });

  it('lit les codes confirmés (plusieurs trames) et en attente', async () => {
    const link = fastSim({ storedDtcs: ['P0301', 'P0133', 'P0420', 'P0171'], pendingDtcs: ['P0128'], milOn: true });
    await link.open();
    const client = new Elm327Client(link);
    await client.initialize('auto');
    await client.connectVehicle();
    const stored = await client.readDtcs('stored');
    expect(stored.map((d) => d.code)).toEqual(['P0301', 'P0133', 'P0420', 'P0171']);
    expect((await client.readDtcs('pending')).map((d) => d.code)).toEqual(['P0128']);
    expect(await client.readMonitorStatus()).toEqual({ milOn: true, dtcCount: 4 });
  });

  it('signale un calculateur injoignable (contact coupé)', async () => {
    const link = fastSim({ ignitionOn: false });
    await link.open();
    const client = new Elm327Client(link);
    await client.initialize('auto');
    await expect(client.connectVehicle()).rejects.toMatchObject({ code: 'UNABLE_TO_CONNECT' });
  });

  it('classe une écriture sur port fermé comme perte de liaison', async () => {
    const link = fastSim();
    const client = new Elm327Client(link);
    await expect(client.send('ATZ')).rejects.toMatchObject({ code: 'LINK_CLOSED' });
  });

  it('expire si l’adaptateur ne répond pas', async () => {
    class SilentLink extends BaseSerialLink {
      readonly kind = 'real' as const;
      readonly label = 'muet';
      readonly isOpen = true;
      async open() {}
      async close() {}
      async write() {}
    }
    const client = new Elm327Client(new SilentLink(), 50);
    await expect(client.send('ATZ', 50)).rejects.toMatchObject({ code: 'TIMEOUT' });
    // La file reste utilisable après un échec.
    await expect(client.send('ATI', 20)).rejects.toBeInstanceOf(ObdError);
  });

  it('rejette proprement si la liaison tombe pendant une commande', async () => {
    const link = new SimulatedElm327Link({ latencyMs: 200, busInitMs: 0 });
    await link.open();
    const client = new Elm327Client(link);
    const pending = client.send('ATZ', 5_000);
    await new Promise((r) => setTimeout(r, 20));
    link.simulateDrop('câble débranché');
    await expect(pending).rejects.toMatchObject({ code: 'LINK_CLOSED' });
  });
});

describe('ObdService', () => {
  function makeService(link: () => SimulatedElm327Link) {
    const readings: [VehicleSignal, Reading][] = [];
    const service = new ObdService({
      linkFactory: () => link(),
      onReading: (s, r) => readings.push([s, r]),
      backoffMs: [100, 200],
      vehicleRetryMs: 100,
    });
    return { service, readings };
  }

  it('se connecte et publie des lectures marquées « simulated »', async () => {
    const { service, readings } = makeService(() => fastSim());
    service.configure('simulated', 'auto', 100);
    await vi.waitFor(() => expect(service.state.get().phase).toBe('connected'), { timeout: 2000 });
    await vi.waitFor(() => expect(readings.length).toBeGreaterThan(5), { timeout: 2000 });
    expect(readings.every(([, r]) => r.provenance === 'simulated' && r.source === 'obd')).toBe(true);
    expect(readings.some(([s]) => s === 'rpm')).toBe(true);
    await vi.waitFor(() => expect(service.state.get().dtcs).not.toBeNull(), { timeout: 2000 });
    expect(service.state.get().vehicle.protocol).toBe('5');
    expect(service.state.get().sourceKind).toBe('simulated');
    await service.disconnect();
  });

  it('se reconnecte après une perte de liaison', async () => {
    let created = 0;
    let first: SimulatedElm327Link | null = null;
    const { service } = makeService(() => {
      created++;
      const l = fastSim();
      first ??= l;
      return l;
    });
    service.configure('simulated', 'auto', 100);
    await vi.waitFor(() => expect(service.state.get().phase).toBe('connected'), { timeout: 2000 });
    first!.simulateDrop('test');
    expect(service.state.get().phase).toBe('disconnected');
    await vi.waitFor(() => expect(service.state.get().phase).toBe('connected'), { timeout: 2000 });
    expect(created).toBeGreaterThanOrEqual(2);
    expect(service.state.get().stats.reconnects).toBe(1);
    await service.disconnect();
  });

  it('réessaie quand le calculateur ne répond pas puis se connecte', async () => {
    const link = fastSim({ ignitionOn: false });
    const { service } = makeService(() => link);
    service.configure('simulated', 'auto', 100);
    await vi.waitFor(() => expect(service.state.get().phase).toBe('vehicle-unreachable'), { timeout: 2000 });
    link.setIgnition(true);
    await vi.waitFor(() => expect(service.state.get().phase).toBe('connected'), { timeout: 2000 });
    await service.disconnect();
  });

  it('indique l’attente d’un port ou l’indisponibilité', () => {
    const a = new ObdService({ linkFactory: () => 'needs-user-port', onReading: () => undefined });
    a.configure('web-serial', 'auto', 250);
    expect(a.state.get().phase).toBe('awaiting-port');
    const b = new ObdService({ linkFactory: () => null, onReading: () => undefined });
    b.configure('web-serial', 'auto', 250);
    expect(b.state.get().phase).toBe('unavailable');
    b.configure('off', 'auto', 250);
    expect(b.state.get().phase).toBe('off');
  });
});
