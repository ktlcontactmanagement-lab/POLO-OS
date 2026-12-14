# Shim : détourage déjà fait en amont (TRELLIS preprocess + masque), rembg inutile.
def remove(*a, **k):
    raise RuntimeError("rembg non utilisé")
def new_session(*a, **k):
    return None
