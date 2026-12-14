/**
 * Rendus pré-calculés du modèle 3D de la Polo 9N (ébauche soumise à validation).
 *
 * Chaîne : 4 photos Wikimedia Commons (domaine public) → TRELLIS (MIT, mode multi-images
 * « multidiffusion ») → maillage nettoyé → rendu hors ligne three.js (éclairage cuivre) →
 * vidéo de démarrage + image fixe de l'Accueil. Aucune 3D temps réel dans l'interface.
 * Provenance, paramètres et limites : docs/design/3d/README.md.
 *
 * La dernière image de chaque vidéo de démarrage est identique (fond #090B0F compris)
 * à l'image fixe de l'Accueil : la transition démarrage → Accueil ne « saute » pas.
 */
import bootPhotoWebm from './polo3d/boot-photo.webm?url';
import bootPhotoMp4 from './polo3d/boot-photo.mp4?url';
import bootGraphiteWebm from './polo3d/boot-graphite.webm?url';
import bootGraphiteMp4 from './polo3d/boot-graphite.mp4?url';
import heroPhoto from './polo3d/hero-photo.webp?url';
import heroGraphite from './polo3d/hero-graphite.webp?url';
import bootPoster from './polo3d/boot-poster.jpg?url';
import turnPhotoWebm from './polo3d/turntable-photo.webm?url';
import turnPhotoMp4 from './polo3d/turntable-photo.mp4?url';
import turnClayWebm from './polo3d/turntable-clay.webm?url';
import turnClayMp4 from './polo3d/turntable-clay.mp4?url';
import srcFront from './polo3d/sources/front.jpg?url';
import srcSide from './polo3d/sources/side.jpg?url';
import srcRear from './polo3d/sources/rear.jpg?url';
import srcSideMirror from './polo3d/sources/side-mirror.jpg?url';
import inFront from './polo3d/sources/input-front.jpg?url';
import inSide from './polo3d/sources/input-side.jpg?url';
import inRear from './polo3d/sources/input-rear.jpg?url';
import inSideMirror from './polo3d/sources/input-side-mirror.jpg?url';
import type { Paint } from '../model';

/** Durée de la vidéo de démarrage (2,4 s d'animation + 0,4 s de pose tenue). */
export const BOOT_VIDEO_MS = 2800;

export const POLO3D: Record<Paint, { webm: string; mp4: string; hero: string; label: string }> = {
  photo: { webm: bootPhotoWebm, mp4: bootPhotoMp4, hero: heroPhoto, label: 'Photo (bleu d’origine)' },
  graphite: { webm: bootGraphiteWebm, mp4: bootGraphiteMp4, hero: heroGraphite, label: 'Graphite (teinte neutre)' },
};

export const BOOT_POSTER = bootPoster;

export const TURNTABLES = [
  { id: 'photo', webm: turnPhotoWebm, mp4: turnPhotoMp4, label: 'Texture issue des photos' },
  { id: 'clay', webm: turnClayWebm, mp4: turnClayMp4, label: 'Géométrie seule (argile)' },
];

export const SOURCES = [
  { view: 'Face', photo: srcFront, input: inFront, file: 'Volkswagen Polo front.jpg' },
  { view: 'Côté', photo: srcSide, input: inSide, file: 'Volkswagen Polo side.jpg' },
  { view: 'Arrière', photo: srcRear, input: inRear, file: 'Volkswagen Polo rear.jpg' },
  { view: 'Autre côté', photo: srcSideMirror, input: inSideMirror, file: 'Volkswagen Polo side.jpg, retournée' },
];
