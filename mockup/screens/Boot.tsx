import { useEffect, useRef, useState } from 'preact/hooks';
import { Horizon } from '../ui/parts';
import { BOOT_POSTER, BOOT_VIDEO_MS, POLO3D } from '../car/polo3d';
import { useMockup } from '../model';

/**
 * Démarrage « Copper » V2 : cinématique pré-rendue de la Polo 9N (modèle 3D issu de photos),
 * 3,6 s au total, en surimpression sur l'Accueil.
 *
 *   0,0–2,8 s  vidéo pré-rendue (aucune 3D temps réel) :
 *              0,0–0,7 s  noir, un contre-jour cuivre dessine le toit et la silhouette
 *              0,4–1,9 s  la lumière principale monte, la caméra tourne vers le 3/4 avant
 *              1,9–2,8 s  pose finale tenue = image de l'Accueil (même cadrage, même fond)
 *   0,3–0,9 s  la ligne d'horizon cuivre s'étire depuis le centre (CSS)
 *   2,0–3,1 s  logo POLO OS (fondu + resserrement de l'interlettrage)
 *   2,7–3,3 s  la Polo rejoint sa place sur l'Accueil (élément partagé)
 *   3,2–3,6 s  le voile se retire : l'Accueil est déjà là, utilisable
 *
 * `at` (ms) fige l'animation à un instant donné (storyboard, captures) : la vidéo est
 * positionnée sur cet instant. Un appui interrompt. `prefers-reduced-motion` : image fixe.
 */
export const BOOT_TOTAL_MS = 3600;

export function Boot({ at, onDone }: { at?: number; onDone?: () => void }) {
  const { paint } = useMockup();
  const media = POLO3D[paint];
  const video = useRef<HTMLVideoElement>(null);
  const [reduced] = useState(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const frozen = at !== undefined;

  useEffect(() => {
    if (frozen) return;
    const t = setTimeout(() => onDone?.(), reduced ? 700 : BOOT_TOTAL_MS);
    return () => clearTimeout(t);
  }, [frozen, reduced]);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (frozen) {
      const seek = () => {
        el.pause();
        el.currentTime = Math.min(at!, BOOT_VIDEO_MS - 40) / 1000;
      };
      if (el.readyState >= 1) seek();
      else el.addEventListener('loadedmetadata', seek, { once: true });
    } else {
      el.currentTime = 0;
      void el.play().catch(() => undefined);
    }
  }, [frozen, at, paint]);

  return (
    <div
      class={`boot ${frozen ? 'boot--frozen' : ''} ${reduced ? 'boot--reduced' : ''}`}
      style={{ '--at': `${at ?? 0}ms` }}
      onClick={() => !frozen && onDone?.()}
      aria-label="Démarrage de Polo OS — appuyer pour passer"
    >
      <div class="boot__car">
        {reduced ? (
          <img class="boot__media boot__still" src={media.hero} alt="" />
        ) : (
          <video
            key={paint}
            ref={video}
            class="boot__media"
            muted
            playsInline
            preload="auto"
            poster={BOOT_POSTER}
            aria-hidden="true"
            data-testid="boot-video"
          >
            {/* H.264 d'abord (cible du produit, D-08) ; WebM en repli pour les navigateurs sans H.264. */}
            <source src={media.mp4} type="video/mp4" />
            <source src={media.webm} type="video/webm" />
          </video>
        )}
        <div class="boot__horizon-wrap">
          <Horizon class="boot__horizon" />
        </div>
      </div>
      <div class="boot__mark">
        <span class="boot__polo">POLO</span>
        <span class="boot__os">OS</span>
      </div>
    </div>
  );
}
