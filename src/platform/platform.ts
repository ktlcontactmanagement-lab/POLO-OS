import type { LocationSourceSetting, ObdSourceSetting } from '../core/settings';
import { WebSerialLink, isWebSerialAvailable, type SerialLink } from '../modules/hardware/serialLink';
import { BrowserGeolocationSource, SimulatedRouteSource } from '../modules/location/sources';
import type { LocationSource } from '../modules/location/types';
import { SimulatedElm327Link } from '../modules/obd/simulatedElm327';

/**
 * Adaptateur de plateforme : isole tout ce qui dépend de l'environnement d'exécution
 * (navigateur de bureau, WebView Android via Capacitor, futur calculateur Linux).
 */
export interface Platform {
  readonly name: string;
  readonly isNativeAndroid: boolean;
  createLocationSource(setting: Exclude<LocationSourceSetting, 'off'>): LocationSource | null;
  createObdLink(setting: Exclude<ObdSourceSetting, 'off'>): SerialLink | null | 'needs-user-port';
  /** Sélection d'un port série par l'utilisateur (geste requis). */
  requestSerialPort(baudRate: number): Promise<SerialLink>;
  readonly canRequestSerialPort: boolean;
  /** Enregistre un fichier exporté ; retourne une description de l'emplacement. */
  saveFile(fileName: string, mimeType: string, content: string): Promise<string>;
  /** Ouvre l'application de navigation du système. `false` si non pris en charge. */
  openNavigation(): Promise<boolean>;
  readonly canOpenNavigation: boolean;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

export function detectNativeAndroid(): boolean {
  const cap = (globalThis as { Capacitor?: CapacitorGlobal }).Capacitor;
  return !!cap?.isNativePlatform?.() && cap.getPlatform?.() === 'android';
}

export function createPlatform(): Platform {
  const native = detectNativeAndroid();
  const geolocation = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
  return {
    name: native ? 'Android (application Capacitor)' : 'Navigateur web',
    isNativeAndroid: native,
    createLocationSource(setting) {
      if (setting === 'simulated') return new SimulatedRouteSource();
      return geolocation ? new BrowserGeolocationSource(geolocation) : null;
    },
    createObdLink(setting) {
      if (setting === 'simulated') return new SimulatedElm327Link();
      // Web Serial : disponible sur Chrome/Edge de bureau uniquement. Le transport natif
      // Android (Bluetooth SPP / USB-série) sera ajouté pendant l'intégration matérielle.
      return isWebSerialAvailable() ? 'needs-user-port' : null;
    },
    canRequestSerialPort: isWebSerialAvailable(),
    requestSerialPort(baudRate) {
      return WebSerialLink.request(baudRate);
    },
    async saveFile(fileName, mimeType, content) {
      if (native) {
        const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
        const res = await Filesystem.writeFile({
          path: `PoloOS/${fileName}`,
          data: content,
          directory: Directory.Documents,
          encoding: Encoding.UTF8,
          recursive: true,
        });
        return `Documents/PoloOS/${fileName} (${res.uri})`;
      }
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      return `Téléchargement : ${fileName}`;
    },
    canOpenNavigation: native,
    async openNavigation() {
      if (!native) return false;
      // Capacitor transmet les schémas non HTTP au système (Intent ACTION_VIEW).
      // Comportement à vérifier sur l'autoradio (application de navigation installée).
      window.location.href = 'geo:0,0?q=';
      return true;
    },
  };
}
