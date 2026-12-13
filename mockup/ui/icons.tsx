/**
 * Pictogrammes originaux, trait 1,75 px sur grille 24. Aucun logo d'application tierce :
 * l'application réelle chargera les icônes installées via PackageManager.
 */
import type { JSX } from 'preact';

const paths: Record<string, JSX.Element> = {
  home: (
    <>
      <path d="M4 11.5 12 5l8 6.5" />
      <path d="M6.5 10v9h11v-9" />
    </>
  ),
  drive: (
    <>
      <path d="M4.2 16.5a8 8 0 1 1 15.6 0" />
      <path d="m12 14 4.2-4.2" />
      <circle cx="12" cy="14" r="1.3" />
    </>
  ),
  car: (
    <>
      <path d="M3 16v-3.2l2.3-4.4A2 2 0 0 1 7 7.4h8.3a2 2 0 0 1 1.6.8l3 4.1h.6a1 1 0 0 1 1 1V16" />
      <path d="M8.8 16h6.4" />
      <circle cx="6.8" cy="16.2" r="1.9" />
      <circle cx="17.2" cy="16.2" r="1.9" />
    </>
  ),
  nav: <path d="M12 3.5 19 20l-7-3.6L5 20z" />,
  phone: <path d="M6.6 4h2.9l1.5 4-2 1.3a10 10 0 0 0 5.7 5.7l1.3-2 4 1.5v2.9a2 2 0 0 1-2.2 2A15.6 15.6 0 0 1 4.6 6.2 2 2 0 0 1 6.6 4z" />,
  music: (
    <>
      <path d="M9 17.5V6.2l10-2v11.3" />
      <circle cx="6.6" cy="17.6" r="2.4" />
      <circle cx="16.6" cy="15.6" r="2.4" />
    </>
  ),
  apps: (
    <>
      <rect x="4.5" y="4.5" width="6" height="6" rx="1.6" />
      <rect x="13.5" y="4.5" width="6" height="6" rx="1.6" />
      <rect x="4.5" y="13.5" width="6" height="6" rx="1.6" />
      <rect x="13.5" y="13.5" width="6" height="6" rx="1.6" />
    </>
  ),
  diag: <path d="M3 12.5h4l2.2-5.5 4.2 10 2.2-4.5H21" />,
  trips: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h7.6a3.4 3.4 0 0 0 0-6.8H8.4a3.4 3.4 0 0 1 0-6.8H16" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7.5h9.5M18.5 7.5H20M4 16.5h3.5M12.5 16.5H20" />
      <circle cx="16" cy="7.5" r="2.3" />
      <circle cx="10" cy="16.5" r="2.3" />
    </>
  ),
  bt: <path d="m7 7.6 10 8.8-5 4.1V3.5l5 4.1-10 8.8" />,
  gps: (
    <>
      <circle cx="12" cy="12" r="6.2" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
      <circle cx="12" cy="12" r="1.4" />
    </>
  ),
  obd: (
    <>
      <path d="M8.5 4v4M15.5 4v4" />
      <path d="M6 8h12v3a6 6 0 0 1-12 0z" />
      <path d="M12 17v3.5" />
    </>
  ),
  ext: <path d="M8 16 16 8M10 8h6v6" />,
  chevron: <path d="m10 6 6 6-6 6" />,
  warn: (
    <>
      <path d="M12 4.2 21 19.5H3z" />
      <path d="M12 10v4.4M12 17v.2" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  export: <path d="M12 4v11M7.5 8.5 12 4l4.5 4.5M5 14.5V19h14v-4.5" />,
  battery: (
    <>
      <rect x="3.5" y="7.5" width="15" height="9" rx="2" />
      <path d="M21 10.5v3" />
    </>
  ),
  engine: <path d="M3.5 10.5h2v-2h3V6.5h6v2h2.2l2 3h1.8v5h-1.8l-2 2.2H9.3l-2-2.2H5.5v-1.5h-2z" />,
  thermo: (
    <>
      <path d="M10 14.4V5.2a2 2 0 1 1 4 0v9.2a4 4 0 1 1-4 0z" />
      <path d="M12 9v6.5" />
    </>
  ),
  split: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <path d="M14.5 5v14" />
    </>
  ),
  replay: (
    <>
      <path d="M5 12a7 7 0 1 0 2.1-5" />
      <path d="M5 4.5V8h3.5" />
    </>
  ),
  headunit: (
    <>
      <rect x="3.5" y="6" width="17" height="12" rx="2" />
      <path d="M7 10h6M7 13.5h4" />
      <circle cx="16.5" cy="12" r="1.8" />
    </>
  ),
  mirror: (
    <>
      <rect x="3.5" y="5.5" width="17" height="11" rx="2" />
      <path d="M9 20h6M12 16.5V20" />
    </>
  ),
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 24, class: cls }: { name: IconName; size?: number; class?: string }) {
  return (
    <svg
      class={cls}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
