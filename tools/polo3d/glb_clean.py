"""Retire les fragments flottants : garde les composantes connexes dont l'aire dépasse 2 % de la plus grande.

Usage : python -I glb_clean.py entree.glb sortie.glb
"""
import sys, numpy as np, trimesh
src, dst = sys.argv[1], sys.argv[2]
scene = trimesh.load(src)
geoms = list(scene.geometry.items())
print('geoms', [(k, len(g.vertices), len(g.faces), type(g.visual).__name__) for k, g in geoms])
for k, g in geoms:
    labels = trimesh.graph.connected_component_labels(g.face_adjacency, node_count=len(g.faces))
    areas = np.bincount(labels, weights=g.area_faces)
    keep = areas >= areas.max() * 0.02
    print(k, 'components', len(areas), 'kept', int(keep.sum()), 'areas top', np.sort(areas)[::-1][:6].round(4))
    g.update_faces(keep[labels])
    g.remove_unreferenced_vertices()
print('bounds', scene.bounds.round(3).tolist())
scene.export(dst)
