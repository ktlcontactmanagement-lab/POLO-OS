/**
 * Jeu d'icônes Polo OS — dessin original, grille 24, trait 1,75, extrémités arrondies.
 * Toutes les icônes partagent la même construction pour une famille homogène.
 * Remplaçable globalement après la phase de références (docs/design/DESIGN_SYSTEM.md).
 */

const PATHS = {
  home: ['M3.5 10.5 12 3.5l8.5 7', 'M5.5 9v10.5h4.5v-5.5h4v5.5h4.5V9'],
  gauge: ['M4.6 17.5a8.5 8.5 0 1 1 14.8 0', 'M12 13.5 16 9.5', 'M12 13.5h.01'],
  route: ['M8 19h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16', 'M6 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M18 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
  pulse: ['M3 12h4l2.2-5.5L13.5 18l2.3-6H21'],
  sliders: ['M4 7h9', 'M19 7h1', 'M4 17h3', 'M13 17h7', 'M16 9.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z', 'M10 19.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z'],
  navigation: ['M12 3.5 19 20l-7-3.8L5 20z'],
  pin: ['M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z', 'M12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z'],
  port: ['M4 8h16l-2 9H6z', 'M8.5 11.5v2', 'M12 11.5v2', 'M15.5 11.5v2'],
  alert: ['M12 4.5 20.5 19.5h-17z', 'M12 10v4', 'M12 16.8v.1'],
  check: ['M5 12.5 9.5 17 19 7.5'],
  chevronRight: ['M9.5 5.5 16 12l-6.5 6.5'],
  chevronLeft: ['M14.5 5.5 8 12l6.5 6.5'],
  play: ['M8 5.8v12.4L18 12z'],
  stop: ['M7.5 7.5h9v9h-9z'],
  trash: ['M4.5 7h15', 'M10 11v6', 'M14 11v6', 'M6.5 7l1 13h9l1-13', 'M9.5 7V4.5h5V7'],
  download: ['M12 4v11', 'M7.5 10.5 12 15l4.5-4.5', 'M5 20h14'],
  upload: ['M12 15V4', 'M7.5 8.5 12 4l4.5 4.5', 'M5 20h14'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5.5', 'M12 7.8v.1'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3.2 2'],
  thermometer: ['M10 14.2V5.5a2 2 0 1 1 4 0v8.7a4 4 0 1 1-4 0z', 'M12 10.5v6'],
  battery: ['M3.5 8h14.5v8H3.5z', 'M20.5 11v2', 'M6.5 11v2'],
  flask: ['M9 3.5h6', 'M10 3.5v5.5l-5.2 9.2A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.8L14 9V3.5', 'M7.6 15h8.8'],
  refresh: ['M19.5 11a7.5 7.5 0 1 0-2.2 5.6', 'M19.5 4.8V11h-6.2'],
  close: ['M6.5 6.5l11 11', 'M17.5 6.5l-11 11'],
  globe: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M3 12h18', 'M12 3c2.8 3.2 2.8 14.8 0 18', 'M12 3c-2.8 3.2-2.8 14.8 0 18'],
  database: ['M4.5 6.5c0-1.7 3.4-3 7.5-3s7.5 1.3 7.5 3-3.4 3-7.5 3-7.5-1.3-7.5-3z', 'M4.5 6.5v11c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-11', 'M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3'],
  plug: ['M9 3.5v4.5', 'M15 3.5v4.5', 'M7 8h10v3.5a5 5 0 0 1-10 0z', 'M12 16.5v4'],
  list: ['M9 6.5h11', 'M9 12h11', 'M9 17.5h11', 'M4.5 6.5h.01', 'M4.5 12h.01', 'M4.5 17.5h.01'],
  minus: ['M6 12h12'],
  plus: ['M12 6v12', 'M6 12h12'],
  speed: ['M4.6 17.5a8.5 8.5 0 1 1 14.8 0', 'M12 13.5 8.5 9'],
  car: ['M5 16.5V12l2-5h10l2 5v4.5', 'M3.5 12h17', 'M5 16.5h14', 'M7.5 19v-2.5', 'M16.5 19v-2.5'],
} as const;

export type IconName = keyof typeof PATHS;

export interface IconProps {
  name: IconName;
  size?: number | string;
  class?: string;
  title?: string;
}

export function Icon({ name, size = '1.5rem', class: className, title }: IconProps) {
  return (
    <svg
      class={`p-icon${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
    >
      {title ? <title>{title}</title> : null}
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export const ICON_NAMES = Object.keys(PATHS) as IconName[];
