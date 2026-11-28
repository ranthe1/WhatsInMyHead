"""Builds the web app icons in public/ from assets/icon-logo.png.

The logo is the hair and beard from the oil-pastel portrait: blue on beige,
centred, full-bleed square (iOS rounds the corners itself).
assets/logo-round.png is the same mark as a round badge.

Run: python3 scripts/make-icons.py   (needs Pillow)
"""
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent.parent
logo = Image.open(root / "assets" / "icon-logo.png").convert("RGB")

for size, name in [(180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png"), (48, "favicon.png")]:
    logo.resize((size, size), Image.LANCZOS).save(root / "public" / name, optimize=True)
    print("wrote public/" + name)
