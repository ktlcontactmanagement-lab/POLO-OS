import { color, type } from '../tokens';
import { Icon } from '../ui/icons';
import { Metric } from '../ui/parts';

function lum(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

const SWATCHES: Array<[keyof typeof color, string]> = [
  ['background', 'Fond'],
  ['surface', 'Surface'],
  ['surfaceElevated', 'Surface élevée'],
  ['border', 'Bordure'],
  ['copper', 'Cuivre'],
  ['copperLight', 'Cuivre clair'],
  ['copperMuted', 'Cuivre sourd'],
  ['textPrimary', 'Texte'],
  ['textSecondary', 'Texte secondaire'],
  ['textTertiary', 'Texte tertiaire'],
  ['success', 'Succès'],
  ['warning', 'Attention'],
  ['error', 'Erreur / critique'],
  ['info', 'Information (bleu)'],
  ['simulated', 'Simulation'],
];

/** Planche de jetons : couleurs (contraste mesuré sur le fond), typographie, états, commandes. */
export function Tokens() {
  return (
    <div class="tokens">
      <section>
        <div class="overline">Couleurs · contraste sur #090B0F</div>
        <div class="tokens__swatches">
          {SWATCHES.map(([k, label]) => {
            const v = color[k];
            const c = contrast(v, color.background);
            return (
              <div key={k} class="swatch">
                <span class="swatch__chip" style={{ background: v }} />
                <span class="swatch__name">{label}</span>
                <span class="swatch__hex num">{v}</span>
                <span class={`swatch__ratio num ${c < 4.5 ? 'swatch__ratio--low' : ''}`}>{c.toFixed(2)} : 1</span>
              </div>
            );
          })}
        </div>
      </section>
      <section class="tokens__row">
        <div class="tokens__type">
          <div class="overline">Typographie · Inter (OFL 1.1)</div>
          {(Object.keys(type) as Array<keyof typeof type>).map((k) => {
            const t = type[k];
            const big = k === 'hero' || k === 'display';
            return (
              <div key={k} class="type-row">
                <span class="type-row__meta num">
                  {k} · {t.size}/{t.weight}
                  {big && ' (aperçu réduit)'}
                </span>
                <span
                  class="num"
                  style={{
                    fontSize: `${big ? Math.min(t.size, 72) : t.size}px`,
                    fontWeight: t.weight,
                    letterSpacing: `${t.tracking}em`,
                    textTransform: k === 'overline' ? 'uppercase' : 'none',
                  }}
                >
                  {k === 'hero' ? '47' : k === 'display' ? '14:27' : k === 'metric' ? '2 150' : k === 'overline' ? 'Liquide de refroidissement' : 'Polo OS · conduite'}
                </span>
              </div>
            );
          })}
        </div>
        <div class="tokens__states">
          <div class="overline">États des données</div>
          <div class="tokens__state-grid">
            <Metric size="sm" label="Réel, frais" value="88" unit="°C" />
            <Metric size="sm" label="Réel, ancien" value="88" unit="°C" state="stale" note="il y a 14 s" />
            <Metric size="sm" label="Indisponible" state="unavailable" note="OBD non connecté" />
            <Metric size="sm" label="Erreur" state="error" note="Réponse invalide" />
          </div>
          <div class="tokens__sim">
            <span class="sim-pill">Simulation</span>
            <span class="caption">Simulé : un seul indicateur global, dans la barre d’état</span>
          </div>
          <div class="overline" style={{ marginTop: '20px' }}>
            Commandes
          </div>
          <div class="tokens__buttons">
            <button class="btn btn--primary">
              <Icon name="nav" size={22} />
              Principal
            </button>
            <button class="btn btn--secondary">Secondaire</button>
            <button class="btn btn--ghost">Discret</button>
          </div>
        </div>
      </section>
    </div>
  );
}
