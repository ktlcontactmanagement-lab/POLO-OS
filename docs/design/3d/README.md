# Modèle 3D de la Polo 9N — ébauche v1

*Statut : **ébauche v1 ; intégration validée, modèle à refaire** (retour de l'utilisateur du 15/12/2026, §7). Rien de ce dossier n'est intégré à l'application (`src/`) ni à l'APK. Il alimente uniquement la maquette (`mockup/`).*

Demande : remplacer la silhouette vectorielle de la maquette, jugée « pas fidèle », par un modèle 3D obtenu à partir de photos d'une Polo 9N. Les photos devaient couvrir face, côté, arrière et autre côté, et passer par un générateur 3D open source. Le modèle est intégré comme convenu : cinématique de démarrage pré-rendue en 3/4 avant sous éclairage cuivre, puis image fixe sur l'Accueil. Il n'y a aucune 3D temps réel.

## 1. Photos sources

Les quatre vues montrent une seule et même voiture : une Polo 9N phase 1 (2002-2005, doubles phares ronds) en carrosserie 3 portes. Rudolf Stricker l'a photographiée le 4 février 2007 sur un même parking et a versé ses photos dans le **domaine public** (`{{PD-self}}`, Wikimedia Commons).

| Vue | Fichier Commons | Licence |
|---|---|---|
| Face | [Volkswagen Polo front.jpg](https://commons.wikimedia.org/wiki/File:Volkswagen_Polo_front.jpg) | Domaine public |
| Côté (profil gauche, 3/4 arrière) | [Volkswagen Polo side.jpg](https://commons.wikimedia.org/wiki/File:Volkswagen_Polo_side.jpg) | Domaine public |
| Arrière | [Volkswagen Polo rear.jpg](https://commons.wikimedia.org/wiki/File:Volkswagen_Polo_rear.jpg) | Domaine public |
| Autre côté | Même fichier que « Côté », **retourné horizontalement** | Domaine public |

- **Pourquoi ce jeu** : c'est le seul trouvé sur Commons qui montre la même voiture de face, de côté et de l'arrière, et non trois voitures différentes. Les autres candidates (même catégorie Commons) mélangeaient des couleurs, des carrosseries 3 et 5 portes, ou la phase 2 (2005+, autres phares), qui a été écartée.
- **Aucune vue du côté droit** de cette voiture n'existe. Le 9N est quasi symétrique ; le profil retourné ne montre pas la trappe à carburant.
- **3 portes** : c'est aussi la carrosserie de la Polo de l'utilisateur (confirmé le 15/12/2026).
- Les photos réduites (480 px) et les entrées détourées réellement données au générateur sont dans `mockup/car/polo3d/sources/`.

## 2. Générateur : TRELLIS (Microsoft, licence MIT)

| Élément | Valeur |
|---|---|
| Générateur | TRELLIS (Microsoft Research), code et poids sous licence MIT |
| Accès | Space Hugging Face `trellis-community/TRELLIS` (ZeroGPU), via `gradio_client` |
| Mode | Multi-images (les 4 vues ensemble), algorithme **multidiffusion** |
| Paramètres | graine 7 ; structure creuse : guidage 7,5, 25 pas ; latent structuré : guidage 3,0, 25 pas ; simplification 0,7 ; texture 2048 px |
| Détourage | Celui du pipeline TRELLIS (`preprocess_image`) |
| Sortie brute | `polo9n-trellis-v1-brut.glb` — 36 921 sommets, 64 932 faces, texture 2048 px (SHA-256 `cdcd6ced…f7ed4`) |
| Durée | ~1 min de GPU par essai |

### Essais menés (tous gardés pour traçabilité)

| Essai | Résultat | Décision |
|---|---|---|
| TRELLIS multi-images, algorithme « stochastic » | Les 4 vues fusionnées en une croix de plusieurs voitures | Écarté |
| TRELLIS multi-images, « multidiffusion », simplification 0,95 | Une seule voiture cohérente, maillage trop allégé (9 400 faces) | Écarté |
| **TRELLIS multi-images, « multidiffusion », simplification 0,7** | Voiture cohérente sur 360°, 65 000 faces | **Retenu (v1)** |
| TripoSR (licence MIT) en local sur CPU, une vue à la fois | Face reconnaissable, arrière et flancs inventés, surface grumeleuse | Écarté (repli sans GPU) |

Hunyuan3D (Tencent) n'a pas été utilisé : sa licence exclut l'Union européenne.

### Quota GPU

Le quota anonyme du Space est partagé par adresse IP et il était épuisé. La génération a donc utilisé un jeton Hugging Face de l'utilisateur, stocké dans l'environnement d'exécution et injecté par le proxy ; il n'apparaît dans aucun fichier. Avec ce compte gratuit, le quota a été épuisé après 3 générations, soit environ 2,5 min de GPU. La 4ᵉ a été refusée avec un délai d'attente d'environ 24 h.

## 3. Post-traitement

1. **Fragments flottants** retirés : on garde les composantes connexes dont l'aire dépasse 2 % de la plus grande (`tools/polo3d/glb_clean.py`).
2. **Petits trous** rebouchés : contours de périmètre < 0,2 (unités du modèle, longueur ≈ 1), hors dessous de caisse. On triangule en réutilisant les sommets existants, donc la texture est conservée (`glb_fillholes.py`, 152 faces ajoutées). Cela bouche les jours au pied des rétroviseurs.
3. Résultat : `polo9n-trellis-v1.glb` (SHA-256 `8b7bf7bf…8a72f`), mis à l'échelle de la longueur réelle du 9N (3 897 mm) au rendu.

## 4. Rendu et intégration (maquette)

Le banc de rendu `tools/polo3d/render/` utilise three.js 0.187 dans Chromium sans écran. Il est déterministe : chaque image est une fonction du temps.

- **Pose** : 3/4 avant, côté droit de la voiture (azimut 138°, élévation 7,5°, focale serrée de 12° verticaux). Le défaut de l'autre phare (§ 5) est ainsi hors champ.
- **Éclairage** : grande boîte à lumière au-dessus, lumière principale blanc chaud, contre-jour cuivre `#D69A70` qui détache la silhouette, bandeaux cuivre dans l'environnement réfléchi, ombre de contact et occlusion au sol simulée. Le fond est exactement `#090B0F`.
- **Démarrage** (`boot-*.mp4|webm`, 1520 × 606, 30 images/s, 2,8 s, ~0,3 Mo) :
  - 0–0,7 s : noir, un contre-jour cuivre dessine le toit ;
  - 0,4–1,9 s : la lumière monte et la caméra tourne de 26° vers la pose finale ;
  - jusqu'à 2,8 s : pose tenue.

  Le logo et la ligne d'horizon restent en CSS ; la boîte rejoint l'Accueil entre 2,7 et 3,3 s.
- **Accueil** (`hero-*.webp`, fond transparent) : identique à la dernière image de la vidéo. L'écart mesuré est de 0,09 % RMSE après aplatissement sur `#090B0F`, donc aucun saut.
- **Deux teintes à comparer** : « Photo » garde le bleu de la voiture photographiée ; « Graphite » est une teinte neutre qui conserve les feux rouges, les vitrages et les chromes, en attendant la couleur réelle de la Polo.
- **Codecs** : H.264 profil Main est la cible du produit (D-08). Le WebM VP9 ne sert qu'en repli, pour les navigateurs sans H.264 (navigateur de capture de la maquette).
- **Planche** : l'onglet « Modèle 3D » montre les photos, les entrées, le modèle en rotation (texture, et géométrie seule en « argile »), l'intégration et les limites.

## 5. Limites connues de la v1

| Limite | Cause | Correction prévue |
|---|---|---|
| Creux dans la géométrie au-dessus du phare avant **gauche** | Le masque que j'ai peint pour effacer un débris sur la vue de face a mordu sur l'aile | Vue de face déjà re-détourée proprement (composante connexe) ; régénération dès que le quota GPU revient. Hors champ dans le cadrage retenu |
| Reflets d'arbres et de ciel figés dans la texture (vitres, toit) | Hérités des photos | Atténués par l'étalonnage ; un modèle « studio » demanderait des photos sous ciel couvert |
| Couleur = celle de la voiture photographiée | Photos d'une autre Polo | La Polo de l'utilisateur est **noire** : la v2 sera rendue en noir réel, la variante graphite restant en repli |
| Couleur et détails d'une autre Polo | Seul jeu cohérent trouvé (3 portes, comme la Polo de l'utilisateur) | v2 à partir des photos de la Polo de l'utilisateur (§7) |
| Logo VW visible sur la calandre (texture) | Hérité des photos | Marque déposée de Volkswagen AG : acceptable pour un usage personnel non commercial ; à retirer de la texture en cas de diffusion |

## 6. Reproduire

Voir `tools/polo3d/README.md`. Il y a quatre étapes :
1. détourage ;
2. génération : `SIMPLIFY=0.7 … multidiffusion 7 front,side,rear,side_mirror` ;
3. nettoyage et rebouchage ;
4. `make_jobs.py` puis `node drive.cjs`, et enfin encodage `ffmpeg` (commandes dans le README des outils).

## 7. Retour de l'utilisateur et suite (15/12/2026)

- **Intégration validée** : vidéo de démarrage précalculée (3/4 avant, 2,8 s) et image fixe identique sur l'Accueil.
- **Modèle à refaire en profondeur** : la v1 vient de photos d'une autre Polo. L'utilisateur va photographier la sienne.
- **Faits confirmés** : 3 portes (comme le jeu v1), **noire**. La finition du noir (unie, métallisée ou nacrée) reste à lire sur le code peinture.
- **Teinte du rendu** : pas de préférence arrêtée ; les deux rendus v1 ont plu. La v2 sera montrée en noir réel, détaché du fond par la lumière cuivre, à côté de la variante graphite.
- **Protocole de prise de vue** : `PROTOCOLE_PHOTOS.md`.
- **Confidentialité** : les originaux restent chez l'utilisateur. Le dépôt ne reçoit que des copies réduites, détourées (fond supprimé), sans métadonnées EXIF ni GPS, plaque masquée.
- **Quota GPU** : le quota gratuit ZeroGPU couvre environ 3 générations par jour. Les entrées seront donc préparées et vérifiées avant d'être envoyées.
