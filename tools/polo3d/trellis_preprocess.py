"""Détourage des 4 vues par le pipeline TRELLIS lui-même (Space Hugging Face, sans GPU).

Usage : python -I trellis_preprocess.py <dossier_photos> <dossier_sortie>
Entrées : front.jpg, side.jpg, rear.jpg, side_mirror.jpg. Sorties : <vue>_pre.png (518 × 518, fond noir).
Les débris éventuels se retirent ensuite en gardant la plus grande composante (voir README).
"""
import os
import shutil
import sys

from gradio_client import Client, handle_file

SPACE = 'https://trellis-community-trellis.hf.space/'

src, out = sys.argv[1], sys.argv[2]
client = Client(SPACE, verbose=False, token=os.environ.get('HF_TOKEN') or None)
client.predict(api_name='/start_session')
for name in ['front', 'side', 'rear', 'side_mirror']:
    r = client.predict(handle_file(os.path.join(src, name + '.jpg')), api_name='/preprocess_image')
    shutil.copy(r['path'] if isinstance(r, dict) else r, os.path.join(out, name + '_pre.png'))
    print(name, 'ok')
