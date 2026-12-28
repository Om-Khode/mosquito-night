"""Puts a short mark of each file's content behind its name in index.html, so that a browser never mixes old and new files.
Run it after changing any script or the style: python tools/stamp.py"""
import hashlib, re
from pathlib import Path
HOME = Path(__file__).resolve().parent.parent
FILES = "style.css people.js gear.js nights.js rules.js pics/pics.js pace.js draw.js sound.js app.js".split()

def stamp():
    page = (HOME / "index.html").read_text(encoding="utf-8")
    for name in FILES:
        mark = hashlib.sha1((HOME / name).read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:8]
        page, found = re.subn(rf'"{re.escape(name)}(\?v=\w+)?"', f'"{name}?v={mark}"', page); assert found == 1, name
    (HOME / "index.html").write_text(page, encoding="utf-8", newline="\n")

if __name__ == "__main__": stamp()
