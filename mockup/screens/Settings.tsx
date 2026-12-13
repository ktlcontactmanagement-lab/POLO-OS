import { useState } from 'preact/hooks';

const SECTIONS = ['Unités', 'Connexions', 'Affichage', 'Animations', 'Diagnostic', 'Système'];

function Toggle({ on, label }: { on: boolean; label: string }) {
  const [v, setV] = useState(on);
  return (
    <button class="toggle" role="switch" aria-checked={v} aria-label={label} onClick={() => setV(!v)}>
      <span class="toggle__track">
        <span class="toggle__knob" />
      </span>
    </button>
  );
}

/** Réglages : panneau « Animations » présenté (lié au démarrage). */
export function Settings() {
  const [boot, setBoot] = useState('full');
  return (
    <div class="settings">
      <nav class="settings__nav">
        {SECTIONS.map((s) => (
          <button key={s} class="settings__item" aria-current={s === 'Animations' ? 'true' : undefined}>
            {s}
          </button>
        ))}
      </nav>
      <section class="settings__panel">
        <div class="settings__title">Animations</div>
        <div class="setting">
          <div>
            <div class="setting__label">Animation de démarrage</div>
            <div class="caption">Jouée au lancement à froid uniquement, interrompue d’un appui</div>
          </div>
          <div class="segmented" role="radiogroup">
            {[
              ['full', 'Complète', '3,6 s'],
              ['short', 'Courte', '1 s'],
              ['off', 'Aucune', ''],
            ].map(([k, l, d]) => (
              <button key={k} role="radio" aria-checked={boot === k} onClick={() => setBoot(k!)}>
                {l}
                {d && <span class="segmented__sub num">{d}</span>}
              </button>
            ))}
          </div>
        </div>
        <div class="setting">
          <div>
            <div class="setting__label">Réduire les animations</div>
            <div class="caption">Suit aussi le réglage d’accessibilité d’Android</div>
          </div>
          <Toggle on={false} label="Réduire les animations" />
        </div>
        <div class="setting">
          <div>
            <div class="setting__label">Rejouer au retour d’une application</div>
            <div class="caption">Désactivé : revenir de Waze affiche directement l’écran précédent</div>
          </div>
          <Toggle on={false} label="Rejouer au retour d’une application" />
        </div>
        <div class="setting">
          <div>
            <div class="setting__label">Durée des transitions</div>
            <div class="caption">Changement d’écran (fondu et translation courte)</div>
          </div>
          <span class="setting__value num">220 ms</span>
        </div>
      </section>
    </div>
  );
}
