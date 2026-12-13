/** Formatage français, lisible en un coup d'œil. */

const numberFormats = new Map<number, Intl.NumberFormat>();
function nf(decimals: number): Intl.NumberFormat {
  let f = numberFormats.get(decimals);
  if (!f) {
    f = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    numberFormats.set(decimals, f);
  }
  return f;
}

export function formatNumber(value: number, decimals = 0): string {
  return nf(decimals).format(value);
}

export function formatClock(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const dateFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
export function formatLongDate(ts: number): string {
  const s = dateFormat.format(new Date(ts));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const shortDate = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export function formatShortDate(ts: number): string {
  return shortDate.format(new Date(ts));
}

export function formatDuration(ms: number): string {
  const totalS = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(totalS / 3600);
  const m = Math.floor((totalS % 3600) / 60);
  const s = totalS % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')}`;
  if (m > 0) return `${m} min ${String(s).padStart(2, '0')}`;
  return `${s} s`;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${formatNumber(Math.round(meters))} m`;
  return `${formatNumber(meters / 1000, meters < 100_000 ? 1 : 0)} km`;
}

export function formatAge(ms: number): string {
  if (ms < 2000) return 'à l’instant';
  if (ms < 60_000) return `il y a ${Math.round(ms / 1000)} s`;
  if (ms < 3600_000) return `il y a ${Math.round(ms / 60_000)} min`;
  return `il y a ${Math.round(ms / 3600_000)} h`;
}

export function formatCoordinate(value: number, axis: 'lat' | 'lon'): string {
  const hemi = axis === 'lat' ? (value >= 0 ? 'N' : 'S') : value >= 0 ? 'E' : 'O';
  return `${formatNumber(Math.abs(value), 5)}° ${hemi}`;
}

export function formatTimeOfDay(ts: number): string {
  return formatClock(ts);
}

export function fileStamp(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}
