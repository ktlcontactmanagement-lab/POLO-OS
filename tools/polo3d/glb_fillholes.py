"""Rebouche les petits trous (périmètre < seuil, hors dessous de caisse) par triangulation des contours.

Réutilise les sommets existants : la texture (UV) est conservée. Usage : python -I glb_fillholes.py entree.glb sortie.glb 0.2
Unités : celles du modèle TRELLIS (longueur de la voiture ≈ 1).
"""
import sys, numpy as np, trimesh, mapbox_earcut as earcut
from collections import defaultdict
src, dst, maxlen = sys.argv[1], sys.argv[2], float(sys.argv[3])
scene = trimesh.load(src)
name, g = next(iter(scene.geometry.items()))
F = g.faces
edges = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1)
uniq, counts = np.unique(edges, axis=0, return_counts=True)
bnd = uniq[counts == 1]
adj = defaultdict(list)
for a, b in bnd:
    adj[a].append(b); adj[b].append(a)
seen, loops = set(), []
for start in list(adj):
    if start in seen or len(adj[start]) != 2:
        continue
    loop, prev, cur = [start], None, start
    seen.add(start)
    while True:
        nxt = [n for n in adj[cur] if n != prev]
        if not nxt or len(adj[cur]) != 2:
            loop = None; break
        prev, cur = cur, nxt[0]
        if cur == start:
            break
        if cur in seen:
            loop = None; break
        seen.add(cur); loop.append(cur)
    if loop and len(loop) >= 3:
        loops.append(loop)
V = g.vertices
new = []
stats = []
for lp in loops:
    P = V[lp]
    per = np.linalg.norm(P - np.roll(P, 1, axis=0), axis=1).sum()
    stats.append((len(lp), round(per, 4), tuple(P.mean(0).round(3))))
    if per > maxlen or P.mean(0)[1] < -0.1:
        continue
    c = P.mean(0); u, s, vt = np.linalg.svd(P - c)
    p2 = (P - c) @ vt[:2].T
    tri = earcut.triangulate_float64(p2.astype(np.float64), np.array([len(lp)], dtype=np.uint32))
    if len(tri) == 0:
        continue
    new.append(np.array(lp)[tri.reshape(-1, 3)])
[print(x) for x in sorted(stats, key=lambda x: -x[1]) if x[1] < 0.8]
if new:
    nf = np.concatenate(new)
    print('new faces', len(nf))
    vis = g.visual
    g2 = trimesh.Trimesh(vertices=V, faces=np.concatenate([F, nf]), visual=vis, process=False)
    scene.geometry[name] = g2
scene.export(dst)
