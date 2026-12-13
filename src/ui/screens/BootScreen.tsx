import { useEffect, useRef, useState } from 'preact/hooks';
import { useKernel, useStore } from '../hooks';

/**
 * Séquence de démarrage de l'APPLICATION Polo OS (étape 3 de la chaîne de démarrage).
 * Elle ne contrôle ni la mise sous tension de l'autoradio ni le démarrage d'Android.
 * La progression affichée correspond aux étapes réelles du noyau. Toucher l'écran donne
 * immédiatement accès à l'interface ; les services continuent de démarrer en arrière-plan.
 */
export function BootScreen({ mode, reduceMotion, onDone }: { mode: 'full' | 'short'; reduceMotion: boolean; onDone: () => void }) {
  const kernel = useKernel();
  const boot = useStore(kernel.boot);
  const [leaving, setLeaving] = useState(false);
  const started = useRef(Date.now());
  const minMs = reduceMotion ? 300 : mode === 'full' ? 1800 : 700;

  useEffect(() => {
    if (!boot.done || leaving) return;
    const remaining = Math.max(0, minMs - (Date.now() - started.current));
    const timer = setTimeout(() => setLeaving(true), remaining);
    return () => clearTimeout(timer);
  }, [boot.done, leaving, minMs]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(onDone, reduceMotion ? 0 : 320);
    return () => clearTimeout(timer);
  }, [leaving, onDone, reduceMotion]);

  const finished = boot.steps.filter((s) => s.status === 'done' || s.status === 'failed').length;
  const current = boot.steps.find((s) => s.status === 'running') ?? boot.steps.find((s) => s.status === 'pending');

  return (
    <div
      class={`p-boot${leaving ? ' p-boot--leaving' : ''}`}
      onClick={onDone}
      data-testid="boot-screen"
      role="presentation"
      style={{ '--p-boot-duration': `${minMs}ms` }}
    >
      <div class="p-boot__mark" aria-label="Polo OS">
        <strong>POLO</strong>
        <span>OS</span>
      </div>
      <div class="p-boot__line" aria-hidden="true">
        <div style={{ transform: `scaleX(${finished / boot.steps.length})` }} />
      </div>
      <div class="p-boot__step" aria-live="polite">
        {boot.done ? 'Prêt' : current ? `${current.label}…` : ''}
      </div>
      <div class="p-boot__skip">Toucher pour accéder</div>
    </div>
  );
}
