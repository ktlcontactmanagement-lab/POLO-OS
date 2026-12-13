import { useEffect, useState } from 'preact/hooks';
import { PoloSide } from '../car/PoloSide';
import { Horizon } from '../ui/parts';

/**
 * Démarrage « Copper » vectoriel (V1), 3,6 s au total, en surimpression sur l'Accueil.
 *
 *   0,0–0,3 s  noir
 *   0,3–0,9 s  une ligne d'horizon cuivre s'étire depuis le centre
 *   0,4–1,6 s  la ligne dessine la silhouette (stroke-dashoffset), vitrage et roues ensuite
 *   1,5–2,2 s  la carrosserie s'éclaire, le tracé s'efface ; reflet balayant 1,7–2,6 s
 *   2,0–2,7 s  logo POLO OS (fondu + resserrement de l'interlettrage)
 *   2,7–3,3 s  la Polo rejoint sa place sur l'Accueil (élément partagé), le logo s'efface
 *   3,2–3,6 s  le voile se retire : l'Accueil est déjà là, utilisable
 *
 * `at` (ms) fige l'animation à un instant donné (storyboard, captures).
 * Un appui l'interrompt. `prefers-reduced-motion` : fondu simple de 0,6 s.
 */
export const BOOT_TOTAL_MS = 3600;

export function Boot({ at, onDone }: { at?: number; onDone?: () => void }) {
  const [reduced] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const frozen = at !== undefined;
  useEffect(() => {
    if (frozen) return;
    const t = setTimeout(() => onDone?.(), reduced ? 700 : BOOT_TOTAL_MS);
    return () => clearTimeout(t);
  }, [frozen, reduced]);

  return (
    <div
      class={`boot ${frozen ? 'boot--frozen' : ''} ${reduced ? 'boot--reduced' : ''}`}
      style={{ '--at': `${at ?? 0}ms` }}
      onClick={() => !frozen && onDone?.()}
      aria-label="Démarrage de Polo OS — appuyer pour passer"
    >
      <div class="boot__glow" />
      <div class="boot__car">
        <div class="boot__horizon-wrap">
          <Horizon class="boot__horizon" />
        </div>
        <PoloSide mode="line" class="boot__line" idPrefix="boot-line" />
        <PoloSide class="boot__render" idPrefix="boot" sweep />
      </div>
      <div class="boot__mark">
        <span class="boot__polo">POLO</span>
        <span class="boot__os">OS</span>
      </div>
    </div>
  );
}
