"""Écrit les travaux de rendu du modèle retenu (démarrage, image d'Accueil, rotations) pour drive.cjs.

Usage : python3 make_jobs.py <modele.glb> <dossier_sortie>   puis   node drive.cjs <dossier_sortie>/jobs/<travail>.json
"""
import json
import os
import sys

model, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
here = os.path.dirname(os.path.abspath(__file__))
c = json.load(open(os.path.join(here, 'final_config.json')))
os.makedirs(os.path.join(out, 'jobs'), exist_ok=True)
jobs = {}
for tag, grade in c['grades'].items():
    jobs[f'boot_{tag}'] = {'modelPath': model, 'outDir': f'{out}/boot_{tag}', 'config': {**c['base'], 'grade': grade},
                           'frames': {'fps': 30, 'total': 2800, 'prefix': 'f'}}
    jobs[f'hero_{tag}'] = {'modelPath': model, 'outDir': f'{out}/hero_{tag}',
                           'config': {**c['base'], 'grade': grade, 'transparent': True, 'anim': None},
                           'stills': [{'name': 'hero.png'}]}
for tag, extra in [('photo', {'grade': c['grades']['photo']}), ('clay', {'clay': True})]:
    cfg = {**c['base'], **extra, 'width': 1200, 'height': 480, 'anim': None,
           'pose': {'az': 138, 'el': 9, 'dist': 12.2, 'ty': 0.62}}
    jobs[f'turn_{tag}'] = {'modelPath': model, 'outDir': f'{out}/turn_{tag}', 'config': cfg,
                           'stills': [{'name': f'f{i:04d}.png', 'pose': {'az': 138 + i * 360 / 150}} for i in range(150)]}
for name, job in jobs.items():
    json.dump(job, open(os.path.join(out, 'jobs', name + '.json'), 'w'), indent=1)
    print(name)
