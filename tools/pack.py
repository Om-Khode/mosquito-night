"""Turns the finished pictures into small files for the page: pics/*.webp and pics/pics.js. Usage: python pack.py"""
import json, sys
from studio_path import OUT, STUDIO
from PIL import Image
from scenes_mosquito import BOTTOM, EACH, HIGH, LEFT, OUT as OLD, RIGHT, STRINGS, TOP, WATER
PICS = OUT.parents[1] / "pics"; PICS.mkdir(exist_ok=True); files, total = {}, 0
def add(name, im, q, alpha=False):
    global total; f = PICS / f"{name}.webp"; (im if alpha else im.convert("RGB")).save(f, "WEBP", quality=q, method=6, alpha_quality=90); files[name] = f.name; total += f.stat().st_size; print(name, im.size, round(f.stat().st_size / 1e3), "KB")
EDGE = dict(candle=(0, 140), chilli=(-24, 168), blanket=(8, 160))   # the chilli is wider than its place in the row, so it takes a bit of its neighbours
def spot(im, w, h, x, y): return round((x - LEFT) / (RIGHT - LEFT) * im.width - w / 2), round((y - TOP) / (BOTTOM - TOP) * im.height - h / 2)
for k in ("moon", "bulbs", "dawn"):
    r = Image.open(OLD / f"roof_{k}.png").convert("RGB"); full = r.width
    for name, x, y in WATER:
        f = OLD / f"full_{name}_{k}.png"
        if f.exists(): p = Image.open(f).convert("RGB"); r.paste(p, spot(r, *p.size, x, y))
        add(f"tipped_{name}_{k}", Image.open(OLD / f"tipped_{name}_{k}.png"), 84)
    add(f"roof_{k}", r, 82)
    if (OUT / f"wet_{k}.png").exists(): add(f"wet_{k}", Image.open(OUT / f"wet_{k}.png"), 78)
old = json.loads((OLD / "sheets.json").read_text()); new = json.loads((OUT / "sheets.json").read_text()); info = {}
for n, i in [*old.items(), *new.items()]:
    if n == "person": continue
    f = (OUT if n in new else OLD) / f"{n}.png"; im = Image.open(f); info[n] = i
    if n.startswith("icons"):
        for k, name in enumerate(i["names"]):
            p = i["px"]; x0, x1 = EDGE.get(name, (0, p)); s = max(p, x1 - x0); one = Image.new("RGBA", (s, s)); one.paste(im.crop((k * p + x0, 0, k * p + x1, p)), ((s - x1 + x0) // 2, (s - p) // 2)); one.resize((p, p), Image.LANCZOS).save(PICS / f"icon-{name}.webp", "WEBP", quality=88, method=6, alpha_quality=90); total += (PICS / f"icon-{name}.webp").stat().st_size
    else: add(n, im, 88, True)
p = info["bugs"]["px"]; Image.open(OLD / "bugs.png").crop((2 * p, 4 * p, 3 * p, 5 * p)).resize((64, 64), Image.LANCZOS).save(PICS / "tab.png")
(PICS / "pics.js").write_text("const PICS = " + json.dumps(dict(info=info, files=files, strings=STRINGS, high=HIGH, each=EACH, full=full)) + ";\n", encoding="utf-8", newline="\n"); print(round(total / 1e6, 1), "MB")
