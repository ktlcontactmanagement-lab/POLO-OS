"""Génération du modèle 3D par TRELLIS (Microsoft, licence MIT) via le Space communautaire.

Usage : SIMPLIFY=0.7 python -I trellis_generate.py <dossier> <nom> <multidiffusion|stochastic> <graine> <vues>
Exemple (modèle retenu v1) : SIMPLIFY=0.7 python -I trellis_generate.py gen v1 multidiffusion 7 front,side,rear,side_mirror
Lit <dossier>/<vue>_pre.png, écrit <dossier>/<nom>.glb et <dossier>/<nom>.mp4 (vidéo de contrôle du Space).

Quota : le Space tourne sur ZeroGPU ; l'appel réserve 120 s de GPU. Sans jeton, le quota anonyme
(partagé par adresse IP) est vite épuisé. Le jeton Hugging Face n'est jamais écrit dans le code :
variable HF_TOKEN, ou injection par le proxy de l'environnement (en-tête x-hf-authorization).
"""
import os
import shutil
import sys
import time

from gradio_client import Client, handle_file

SPACE = 'https://trellis-community-trellis.hf.space/'

d, tag, algo, seed, views = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5].split(',')
simplify = float(os.environ.get('SIMPLIFY', '0.95'))
client = Client(SPACE, verbose=False, token=os.environ.get('HF_TOKEN') or None)
client.predict(api_name='/start_session')
first = handle_file(os.path.join(d, views[0] + '_pre.png'))
gallery = [{'image': handle_file(os.path.join(d, v + '_pre.png')), 'caption': None} for v in views]
if len(views) > 1:
    client.predict(api_name='/lambda_1')  # onglet « Multiple Images » : is_multiimage = True
else:
    gallery = []
t = time.time()
# image, galerie, graine, ss_guidance, ss_steps, slat_guidance, slat_steps, algo, simplification, texture
video, glb, _ = client.predict(first, gallery, seed, 7.5, 25, 3.0, 25, algo, simplify, 2048,
                               api_name='/generate_and_extract_glb')
shutil.copy(video['video'] if isinstance(video, dict) else video, os.path.join(d, tag + '.mp4'))
shutil.copy(glb, os.path.join(d, tag + '.glb'))
print('ok', round(time.time() - t), 's')
