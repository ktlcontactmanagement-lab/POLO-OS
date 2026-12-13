import { PoloSide } from '../car/PoloSide';
import { Icon } from '../ui/icons';
import { Horizon } from '../ui/parts';
import { sample, useMockup } from '../model';

/**
 * Accueil. Composition asymétrique : temps et contexte à gauche, la Polo en « scène » à droite,
 * posée sur la ligne d'horizon graduée. Pas de cartes : filets et espace négatif.
 * Position de la voiture = position finale de l'animation de démarrage (élément partagé).
 */
export function Home() {
  const { scenario, launch, go } = useMockup();
  const sim = scenario === 'sim';
  return (
    <div class="home">
      <div class="home__light" aria-hidden="true" />
      <section class="home__left">
        <div class="home__clock num">{sample.time}</div>
        <div class="home__date">{sample.date}</div>
        <ul class="facts">
          <li>
            <span class="overline">Véhicule</span>
            <span class="facts__v">{sim ? 'Aucune alerte moteur' : 'OBD non connecté'}</span>
          </li>
          <li>
            <span class="overline">Trajet en cours</span>
            <span class="facts__v num">
              {sample.trip.km} km <span class="facts__dot">·</span> {sample.trip.min} min
            </span>
          </li>
          <li>
            <button class="facts__link" onClick={() => go('vehicle')}>
              <span class="overline">Ouvrants</span>
              <span class="facts__v facts__v--muted">{sim ? 'Fermés' : 'État indisponible'}</span>
              <Icon name="chevron" size={18} class="facts__chev" />
            </button>
          </li>
        </ul>
        <button class="btn btn--primary btn--lg home__cta" onClick={() => launch('waze')}>
          <Icon name="nav" size={26} />
          Naviguer avec Waze
        </button>
      </section>
      <section class="home__stage">
        <div class="home__shadow" aria-hidden="true" />
        <PoloSide class="home__car" idPrefix="home" />
        <Horizon class="home__horizon" />
        <div class="home__caption">
          <span class="home__model">Polo</span>
          <span class="home__spec">9N · 1.2 · 2003</span>
        </div>
      </section>
    </div>
  );
}
