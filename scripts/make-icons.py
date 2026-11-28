"""Builds the web app icons in public/ from assets/icon-artwork.jpg (the oil-pastel portrait).

Run: python3 scripts/make-icons.py   (needs Pillow)
"""
from pathlib import Path

from PIL import Image, ImageEnhance

root = Path(__file__).resolve().parent.parent
art = Image.open(root / "assets" / "icon-artwork.jpg").convert("RGB")
# A little more colour and contrast so it still reads at home-screen size.
art = ImageEnhance.Contrast(ImageEnhance.Color(art).enhance(1.12)).enhance(1.06)

for size, name in [(180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png"), (48, "favicon.png")]:
    art.resize((size, size), Image.LANCZOS).save(root / "public" / name, optimize=True)
    print("wrote public/" + name)
