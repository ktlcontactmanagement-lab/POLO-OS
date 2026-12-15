import { POLO3D, SOURCES, TURNTABLES } from '../car/polo3d';
import { SectionTitle } from '../ui/parts';

/**
 * Page de planche « Modèle 3D » (validation uniquement, pas un écran du produit) :
 * photos sources, entrées réellement données au générateur, modèle brut en rotation,
 * intégration et limites connues. Les vidéos sont des rendus hors ligne.
 */
export function Model3D() {
  return (
    <div class="m3d">
      <section>
        <SectionTitle over="1 · Photos sources" title="Wikimedia Commons, domaine public" />
        <p class="m3d__lead">
          Une seule et même Polo 9N phase 1, 3 portes, photographiée le 4 février 2007 par Rudolf Stricker et versée
          dans le <strong>domaine public</strong>. Aucune vue de son côté droit n’existe : la 4ᵉ vue est le profil
          gauche retourné (le 9N est quasi symétrique ; la trappe à carburant n’est pas représentée).
        </p>
        <div class="m3d__grid">
          {SOURCES.map((s) => (
            <figure key={s.view} class="m3d__src">
              <img src={s.photo} alt={`Photo source : ${s.view}`} loading="lazy" />
              <img class="m3d__input" src={s.input} alt={`Entrée détourée : ${s.view}`} loading="lazy" />
              <figcaption>
                <span class="overline">{s.view}</span>
                <span class="m3d__file">{s.file}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle over="2 · Modèle généré" title="TRELLIS (Microsoft, licence MIT)" />
        <p class="m3d__lead">
          Les 4 vues détourées ont été données ensemble au générateur open source TRELLIS (mode multi-images,
          algorithme « multidiffusion »). Résultat : un maillage texturé de 65 000 faces, rendu ci-dessous hors ligne
          sous l’éclairage du produit. Le premier essai (algorithme « stochastic ») avait fusionné les vues en
          plusieurs voitures : écarté.
        </p>
        <div class="m3d__turns">
          {TURNTABLES.map((t) => (
            <figure key={t.id} class="m3d__turn">
              <video muted playsInline loop autoPlay preload="auto" aria-label={t.label}>
                <source src={t.mp4} type="video/mp4" />
                <source src={t.webm} type="video/webm" />
              </video>
              <figcaption class="overline">{t.label}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section class="m3d__cols">
        <div>
          <SectionTitle over="3 · Intégration" title="Pré-rendu, pas de 3D en direct" />
          <ul class="m3d__list">
            <li>Aucune 3D temps réel dans l’interface : tout est pré-rendu (three.js, navigateur sans écran).</li>
            <li>Démarrage : vidéo de 2,8 s (WebM + MP4, environ 0,3 Mo), logo et ligne d’horizon en CSS.</li>
            <li>Accueil : image fixe identique à la dernière image de la vidéo, fond compris : aucun saut.</li>
            <li>
              Deux teintes à comparer (sélecteur en haut) : {POLO3D.photo.label} et {POLO3D.graphite.label}.
            </li>
          </ul>
        </div>
        <div>
          <SectionTitle over="4 · Limites connues" title="Ce que l’ébauche ne règle pas" />
          <ul class="m3d__list">
            <li>Carrosserie 3 portes, comme ta Polo ; mais détails et proportions d’une autre voiture : v2 à partir de tes photos.</li>
            <li>Couleur : celle de la voiture photographiée ; ta Polo est noire (rendu noir prévu en v2).</li>
            <li>
              Creux dans la géométrie au-dessus du phare avant gauche (défaut de détourage de ma part) : invisible au
              cadrage retenu, corrigé à la prochaine génération.
            </li>
            <li>Reflets d’arbres et de ciel figés dans la texture (vitres, toit) : hérités des photos.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
