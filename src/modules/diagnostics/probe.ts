/**
 * Sonde système : collecte ce que la plateforme expose réellement.
 * Sur l'autoradio, cet écran sert d'outil d'identification (version Android, WebView,
 * résolution, mémoire…) sans aucune modification du système.
 * Aucune valeur n'est devinée : une information indisponible est signalée comme telle.
 */

export interface UserAgentInfo {
  androidVersion: string | null;
  deviceModel: string | null;
  chromiumVersion: string | null;
  chromiumMajor: number | null;
  isWebView: boolean;
}

export function parseUserAgent(ua: string): UserAgentInfo {
  const android = /Android ([0-9.]+)/.exec(ua);
  // Format type : "Linux; Android 12; XYZ Build/SKQ1" ou "Android 10; K)".
  const model = /Android [0-9.]+; ([^;)]+?)(?: Build\/[^;)]*)?[;)]/.exec(ua);
  const chrome = /Chrome\/([0-9.]+)/.exec(ua);
  const major = chrome ? parseInt(chrome[1]!.split('.')[0]!, 10) : null;
  const rawModel = model?.[1]?.trim() ?? null;
  return {
    androidVersion: android?.[1] ?? null,
    // « K » est la valeur réduite imposée par les navigateurs récents : pas un vrai modèle.
    deviceModel: rawModel && rawModel !== 'K' && rawModel !== 'wv' ? rawModel : null,
    chromiumVersion: chrome?.[1] ?? null,
    chromiumMajor: major !== null && Number.isFinite(major) ? major : null,
    isWebView: /; wv\)/.test(ua) || /Version\/[0-9.]+ Chrome/.test(ua),
  };
}

/** Version minimale de Chromium/WebView visée par le build (cf. vite.config.ts). */
export const MIN_CHROMIUM_MAJOR = 87;

export interface ProbeEntry {
  key: string;
  label: string;
  value: string;
  status: 'ok' | 'warning' | 'unknown';
  note?: string;
}

export interface ProbeEnvironment {
  userAgent: string;
  platformName: string;
  screen: { width: number; height: number } | null;
  viewport: { width: number; height: number } | null;
  devicePixelRatio: number | null;
  hardwareConcurrency: number | null;
  deviceMemoryGb: number | null;
  language: string | null;
  timeZone: string | null;
  online: boolean | null;
  storage: { usageBytes: number; quotaBytes: number } | null;
  persisted: boolean | null;
  capabilities: { indexedDb: boolean; geolocation: boolean; webSerial: boolean; serviceWorker: boolean };
}

const fmtBytes = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} Go` : `${Math.round(b / 1e6)} Mo`);

export function describeEnvironment(env: ProbeEnvironment): ProbeEntry[] {
  const ua = parseUserAgent(env.userAgent);
  const unknown = 'Non communiqué';
  const entries: ProbeEntry[] = [
    { key: 'platform', label: 'Plateforme', value: env.platformName, status: 'ok' },
    {
      key: 'android',
      label: 'Version Android',
      value: ua.androidVersion ?? 'Non détectée',
      status: ua.androidVersion ? 'ok' : 'unknown',
      note: 'Lue dans l’agent utilisateur ; à recouper avec Paramètres > À propos.',
    },
    { key: 'model', label: 'Modèle déclaré', value: ua.deviceModel ?? unknown, status: ua.deviceModel ? 'ok' : 'unknown' },
    {
      key: 'webview',
      label: ua.isWebView ? 'Version WebView' : 'Version Chromium',
      value: ua.chromiumVersion ?? 'Non détectée',
      status: ua.chromiumMajor === null ? 'unknown' : ua.chromiumMajor >= MIN_CHROMIUM_MAJOR ? 'ok' : 'warning',
      ...(ua.chromiumMajor !== null && ua.chromiumMajor < MIN_CHROMIUM_MAJOR
        ? { note: `Version inférieure au minimum visé (${MIN_CHROMIUM_MAJOR}). Mettre à jour « Android System WebView ».` }
        : {}),
    },
    {
      key: 'screen',
      label: 'Écran (px CSS)',
      value: env.screen ? `${env.screen.width} × ${env.screen.height}` : unknown,
      status: env.screen ? 'ok' : 'unknown',
    },
    {
      key: 'physical',
      label: 'Résolution physique estimée',
      value:
        env.screen && env.devicePixelRatio
          ? `${Math.round(env.screen.width * env.devicePixelRatio)} × ${Math.round(env.screen.height * env.devicePixelRatio)}`
          : unknown,
      status: env.screen && env.devicePixelRatio ? 'ok' : 'unknown',
      note: 'Écran × densité ; à confirmer avec une capture d’écran native.',
    },
    { key: 'viewport', label: 'Zone d’affichage', value: env.viewport ? `${env.viewport.width} × ${env.viewport.height}` : unknown, status: env.viewport ? 'ok' : 'unknown' },
    { key: 'dpr', label: 'Densité (devicePixelRatio)', value: env.devicePixelRatio?.toString() ?? unknown, status: env.devicePixelRatio ? 'ok' : 'unknown' },
    { key: 'cpu', label: 'Cœurs logiques', value: env.hardwareConcurrency?.toString() ?? unknown, status: env.hardwareConcurrency ? 'ok' : 'unknown' },
    {
      key: 'memory',
      label: 'Mémoire (approx.)',
      value: env.deviceMemoryGb !== null ? `≈ ${env.deviceMemoryGb} Go` : unknown,
      status: env.deviceMemoryGb !== null ? 'ok' : 'unknown',
      note: 'Valeur arrondie par le navigateur (0,25 à 8 Go) : indicative seulement.',
    },
    {
      key: 'storage',
      label: 'Stockage utilisé / quota',
      value: env.storage ? `${fmtBytes(env.storage.usageBytes)} / ${fmtBytes(env.storage.quotaBytes)}` : unknown,
      status: env.storage ? 'ok' : 'unknown',
    },
    {
      key: 'persisted',
      label: 'Stockage persistant',
      value: env.persisted === null ? unknown : env.persisted ? 'Accordé' : 'Non accordé',
      status: env.persisted ? 'ok' : env.persisted === false ? 'warning' : 'unknown',
      ...(env.persisted === false ? { note: 'Le navigateur peut purger les données sous forte contrainte d’espace.' } : {}),
    },
    { key: 'lang', label: 'Langue / fuseau', value: `${env.language ?? unknown} · ${env.timeZone ?? unknown}`, status: 'ok' },
    { key: 'online', label: 'Accès Internet', value: env.online === null ? unknown : env.online ? 'En ligne (non requis)' : 'Hors ligne (non requis)', status: 'ok' },
    { key: 'idb', label: 'IndexedDB', value: env.capabilities.indexedDb ? 'Disponible' : 'Absente', status: env.capabilities.indexedDb ? 'ok' : 'warning' },
    { key: 'geo', label: 'API de localisation', value: env.capabilities.geolocation ? 'Disponible' : 'Absente', status: env.capabilities.geolocation ? 'ok' : 'warning' },
    {
      key: 'serial',
      label: 'Web Serial (USB)',
      value: env.capabilities.webSerial ? 'Disponible' : 'Absente',
      status: 'ok',
      note: 'Absente dans le WebView Android : un transport natif sera nécessaire.',
    },
  ];
  return entries;
}

/** Collecte l'environnement courant (navigateur ou WebView). */
export async function collectEnvironment(platformName: string): Promise<ProbeEnvironment> {
  const g = globalThis as typeof globalThis & {
    navigator?: Navigator & { deviceMemory?: number; serial?: unknown };
  };
  const nav = g.navigator;
  let storage: ProbeEnvironment['storage'] = null;
  let persisted: boolean | null = null;
  try {
    if (nav?.storage?.estimate) {
      const est = await nav.storage.estimate();
      if (est.usage !== undefined && est.quota !== undefined) storage = { usageBytes: est.usage, quotaBytes: est.quota };
    }
    if (nav?.storage?.persisted) persisted = await nav.storage.persisted();
  } catch {
    // non disponible
  }
  const scr = typeof screen !== 'undefined' ? screen : null;
  return {
    userAgent: nav?.userAgent ?? '',
    platformName,
    screen: scr ? { width: scr.width, height: scr.height } : null,
    viewport: typeof window !== 'undefined' ? { width: window.innerWidth, height: window.innerHeight } : null,
    devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : null,
    hardwareConcurrency: nav?.hardwareConcurrency ?? null,
    deviceMemoryGb: nav?.deviceMemory ?? null,
    language: nav?.language ?? null,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
    online: nav ? nav.onLine : null,
    storage,
    persisted,
    capabilities: {
      indexedDb: typeof indexedDB !== 'undefined',
      geolocation: !!nav?.geolocation,
      webSerial: !!nav?.serial,
      serviceWorker: !!nav && 'serviceWorker' in nav,
    },
  };
}
