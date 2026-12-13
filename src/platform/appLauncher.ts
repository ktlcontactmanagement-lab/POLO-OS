/**
 * Accès au greffon natif `AppLauncher` (android/.../AppLauncherPlugin.java) :
 * lancement d'applications installées et fiche de l'appareil, pour les preuves de concept
 * (docs/design/POC_PLAN.md). Hors de l'application Android, rien n'est disponible et
 * l'interface l'indique ; aucune valeur n'est inventée.
 */

export interface DeviceFeatures {
  gps: boolean;
  bluetooth: boolean;
  usbHost: boolean;
  telephony: boolean;
  pictureInPicture: boolean;
  freeformWindows: boolean;
}

export interface DeviceInfo {
  manufacturer: string;
  brand: string;
  model: string;
  device: string;
  hardware: string;
  androidRelease: string;
  sdkInt: number;
  displayWidthPx?: number;
  displayHeightPx?: number;
  densityDpi?: number;
  inMultiWindowMode?: boolean;
  webViewPackage?: string;
  webViewVersion?: string;
  features: DeviceFeatures;
}

export interface LaunchableApp {
  label: string;
  packageName: string;
}

export interface InstalledInfo {
  installed: boolean;
  launchable: boolean;
  label?: string;
  versionName?: string;
}

export interface AppLauncher {
  deviceInfo(): Promise<DeviceInfo>;
  listLaunchable(): Promise<LaunchableApp[]>;
  isInstalled(packageName: string): Promise<InstalledInfo>;
  launch(packageName: string): Promise<void>;
}

interface NativePlugin {
  deviceInfo(): Promise<DeviceInfo>;
  listLaunchable(): Promise<{ apps: LaunchableApp[] }>;
  isInstalled(o: { packageName: string }): Promise<InstalledInfo>;
  launch(o: { packageName: string }): Promise<{ launched: boolean }>;
}

/** Paquet public de Waze ; à confirmer sur l'autoradio (P-01). */
export const WAZE_PACKAGE = 'com.waze';

const PACKAGE_RE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/;
export function isValidPackageName(name: string): boolean {
  return PACKAGE_RE.test(name);
}

let cached: Promise<AppLauncher> | null = null;

/** `null` hors de l'application Android. Le module Capacitor n'est chargé qu'à la demande. */
export function getAppLauncher(isNativeAndroid: boolean): Promise<AppLauncher> | null {
  if (!isNativeAndroid) return null;
  cached ??= import('@capacitor/core').then(({ registerPlugin }) => {
    const plugin = registerPlugin<NativePlugin>('AppLauncher');
    const checked = (name: string) => {
      if (!isValidPackageName(name)) throw new Error(`Nom de paquet invalide : ${name}`);
      return name;
    };
    return {
      deviceInfo: () => plugin.deviceInfo(),
      listLaunchable: async () => (await plugin.listLaunchable()).apps,
      isInstalled: (packageName) => plugin.isInstalled({ packageName: checked(packageName) }),
      launch: async (packageName) => {
        await plugin.launch({ packageName: checked(packageName) });
      },
    };
  });
  return cached;
}

/**
 * Chronomètre de retour (P-02) : temps entre le lancement d'une application externe
 * et le retour de Polo OS au premier plan.
 */
export class ReturnTimer {
  private launchedAt: number | null = null;
  private target = '';

  /** Un lancement attend son retour. */
  get pending(): boolean {
    return this.launchedAt !== null;
  }

  markLaunch(packageName: string, now: number): void {
    this.launchedAt = now;
    this.target = packageName;
  }

  /** À appeler quand la page redevient visible ; retourne la mesure une seule fois. */
  onVisible(now: number): { packageName: string; seconds: number } | null {
    if (this.launchedAt === null) return null;
    const seconds = Math.max(0, (now - this.launchedAt) / 1000);
    const result = { packageName: this.target, seconds };
    this.launchedAt = null;
    return result;
  }
}
