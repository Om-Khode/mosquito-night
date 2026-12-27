"""Downloads the extra CC0 models and surfaces for the roof (polyhaven.com) into the shared studio folder. Safe to run again."""
import json, sys, urllib.request
from studio_path import STUDIO
A = STUDIO / "assets"; UA = {"User-Agent": "play-test-script/1.0"}
MODELS = "vintage_flashlight power_box_01 small_plastic_torch".split(); TEXTURES = "blue_metal_plate floral_jacquard terry_cloth knitted_fleece caban".split()
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
def save(u, p):
    if not p.exists(): p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(get(u))
    return p.stat().st_size
for n in MODELS: f = json.loads(get(f"https://api.polyhaven.com/files/{n}"))["gltf"]["1k"]["gltf"]; d = A / "models" / n; print(n, save(f["url"], d / f"{n}.gltf") + sum(save(v["url"], d / k) for k, v in f["include"].items()))
for n in TEXTURES:
    f = json.loads(get(f"https://api.polyhaven.com/files/{n}")); found = [k for k in f if k in ("Diffuse", "nor_gl", "Rough") or k.startswith("col")]; print(n, found)
    for k, o in (("Diffuse", "diff"), ("col_1", "diff"), ("col_01", "diff"), ("nor_gl", "nor"), ("Rough", "rough")):
        if k in f: save(f[k]["2k"]["jpg"]["url"], A / "textures" / n / f"{o}.jpg")
