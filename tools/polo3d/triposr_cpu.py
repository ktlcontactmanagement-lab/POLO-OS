"""Repli local sans GPU : TripoSR (VAST AI / Stability AI, licence MIT), une vue à la fois.

Résultat jugé insuffisant pour la Polo (arrière et flancs inventés) ; conservé pour mémoire.
Usage : PYTHONPATH=shims python triposr_cpu.py <repo_TripoSR> <poids> <sortie> front,side 256
"""
import sys, os, time
import numpy as np, torch
from PIL import Image
repo, weights, out = sys.argv[1], sys.argv[2], sys.argv[3]
views = sys.argv[4].split(',')
res = int(sys.argv[5]) if len(sys.argv) > 5 else 256
sys.path.insert(0, repo)
from tsr.system import TSR
from tsr.utils import resize_foreground
torch.set_num_threads(4)
t = time.time()
model = TSR.from_pretrained(weights, config_name='config.yaml', weight_name='model.ckpt')
model.renderer.set_chunk_size(8192)
print('load', round(time.time() - t), flush=True)
for v in views:
    t = time.time()
    img = Image.open(os.path.join(out, '..', 'in', 'c_' + v + '.png')).convert('RGBA')
    img = resize_foreground(img, 0.85)
    a = np.array(img).astype(np.float32) / 255.0
    rgb = a[:, :, :3] * a[:, :, 3:4] + (1 - a[:, :, 3:4]) * 0.5
    img = Image.fromarray((rgb * 255.0).astype(np.uint8))
    img.save(os.path.join(out, v + '_input.png'))
    with torch.no_grad():
        codes = model([img], device='cpu')
        meshes = model.extract_mesh(codes, True, resolution=res)
    meshes[0].export(os.path.join(out, v + '.glb'))
    meshes[0].export(os.path.join(out, v + '.obj'))
    print(v, 'verts', len(meshes[0].vertices), 'faces', len(meshes[0].faces), 'sec', round(time.time() - t), flush=True)
