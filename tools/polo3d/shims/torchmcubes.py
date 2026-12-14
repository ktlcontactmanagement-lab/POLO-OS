# Shim CPU : remplace torchmcubes (extension CUDA à compiler) par PyMCubes.
import mcubes
import numpy as np
import torch


def marching_cubes(vol, thresh):
    v, f = mcubes.marching_cubes(vol.detach().cpu().numpy(), thresh)
    v = v[:, ::-1].copy()  # torchmcubes renvoie l'ordre (k, j, i)
    return torch.from_numpy(v.astype(np.float32)), torch.from_numpy(f.astype(np.int64))
