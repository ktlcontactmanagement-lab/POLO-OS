import { Icon } from '../ui/icons';
import { sample, useMockup } from '../model';

/**
 * Mode C (écran partagé). La zone de gauche appartient à Android et à Waze : Polo OS n'y dessine rien.
 * Faisabilité inconnue (multi-fenêtre selon l'autoradio) : maquette d'intention uniquement.
 */
export function Split() {
  const { go, launch, scenario } = useMockup();
  return (
    <div class="split">
      <section class="split__ext">
        <div class="split__ext-inner">
          <Icon name="nav" size={40} />
          <div class="split__ext-title">Waze</div>
          <div class="caption">Fenêtre Android · application externe</div>
          <div class="split__ext-note">Prise en charge du multi-fenêtre à vérifier sur l’autoradio</div>
        </div>
      </section>
      <span class="split__handle" aria-hidden="true" />
      <section class="split__polo">
        <div class="split__top">
          <span class="status__title">Polo OS</span>
          {scenario === 'sim' && <span class="sim-pill sim-pill--sm">Simulation</span>}
          <span class="status__time num">{sample.time}</span>
        </div>
        <div class="split__speed">
          <span class="split__value num">{sample.speed}</span>
          <span class="drive__unit">km/h</span>
        </div>
        <ul class="split__facts">
          <li>
            <span class="overline">Régime</span>
            <span class="num">{scenario === 'sim' ? `${sample.rpm} tr/min` : '—'}</span>
          </li>
          <li>
            <span class="overline">Refroidissement</span>
            <span class="num">{scenario === 'sim' ? `${sample.coolant} °C` : '—'}</span>
          </li>
        </ul>
        <div class="split__actions">
          <button class="btn btn--secondary split__btn" onClick={() => launch('phone')} aria-label="Téléphone">
            <Icon name="phone" size={24} />
          </button>
          <button class="btn btn--secondary split__btn" onClick={() => launch('music')} aria-label="Musique">
            <Icon name="music" size={24} />
          </button>
          <button class="btn btn--secondary split__btn" onClick={() => go('home')} aria-label="Accueil Polo OS">
            <Icon name="home" size={24} />
          </button>
        </div>
      </section>
    </div>
  );
}
