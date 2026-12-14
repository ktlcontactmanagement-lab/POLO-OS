# Outils — modèle 3D de la Polo 9N

Chaîne de fabrication de l'ébauche décrite dans `docs/design/3d/README.md`. Ces outils sont hors application : ils ne sont ni importés par `src/` ni empaquetés dans l'APK. Les fichiers téléchargés (photos, modèles) se traitent avec `python -I`, dans des dossiers séparés des scripts.

```sh
# 0. Environnement Python isolé
python3 -m venv .venv3d && .venv3d/bin/pip install gradio_client trimesh numpy mapbox-earcut

# 1. Détourage (Space TRELLIS, sans GPU) : photos/{front,side,rear,side_mirror}.jpg -> gen/<vue>_pre.png
.venv3d/bin/python -I tools/polo3d/trellis_preprocess.py photos gen
#    Débris : ne garder que la plus grande composante (ImageMagick), sans peindre à la main
#    magick gen/front_pre.png -alpha set -fuzz 1.5% -fill none -draw "color 0,0 floodfill" \
#      -alpha extract -threshold 50% -define connected-components:area-threshold=4000 \
#      -define connected-components:mean-color=true -connected-components 8 mask.png

# 2. Génération (ZeroGPU : jeton Hugging Face requis, jamais dans le code — variable HF_TOKEN)
SIMPLIFY=0.7 .venv3d/bin/python -I tools/polo3d/trellis_generate.py gen v1 multidiffusion 7 front,side,rear,side_mirror

# 3. Nettoyage + rebouchage
.venv3d/bin/python -I tools/polo3d/glb_clean.py gen/v1.glb gen/v1_clean.glb
.venv3d/bin/python -I tools/polo3d/glb_fillholes.py gen/v1_clean.glb gen/v1_filled.glb 0.2

# 4. Rendu (three.js dans le Chromium de Playwright, sans écran)
npm install --no-save --prefix tools/polo3d/render three@0.187.0
python3 tools/polo3d/render/make_jobs.py gen/v1_filled.glb out
node tools/polo3d/render/drive.cjs out/jobs/boot_photo.json     # idem boot_graphite, hero_*, turn_*

# 5. Encodage
ffmpeg -framerate 30 -i out/boot_photo/f%04d.png -c:v libx264 -profile:v main -crf 23 -preset slow \
  -pix_fmt yuv420p -movflags +faststart -an boot-photo.mp4
ffmpeg -framerate 30 -i out/boot_photo/f%04d.png -c:v libvpx-vp9 -b:v 0 -crf 34 -pix_fmt yuv420p -an boot-photo.webm
magick out/hero_photo/hero.png -quality 90 -define webp:alpha-quality=100 hero-photo.webp
```

`triposr_cpu.py` et `shims/` servent au repli local sans GPU (TripoSR, licence MIT). Ce repli a été essayé puis écarté pour la Polo.
