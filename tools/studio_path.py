"""The small Blender studio (helpers, models, surfaces) lives with the rough tests. Set STUDIO if it was moved."""
import os, sys
from pathlib import Path
STUDIO = Path(os.environ.get("STUDIO", Path(__file__).resolve().parents[2] / "play-tests" / "studio")); sys.path.insert(0, str(STUDIO))
OUT = Path(__file__).resolve().parent / "out"; OUT.mkdir(exist_ok=True)
