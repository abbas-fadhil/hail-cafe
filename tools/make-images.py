"""Cut the menu sheets (3 x 2 photos) and convert the room photos: originals/*.png to src/images/*.webp.

    python tools/make-images.py        needs Pillow
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
EDGE = 5  # skip the seam between two photos of a sheet

for name in ["signature", "hot", "iced", "fresh", "sweets"]:
    sheet = Image.open(ROOT / "originals" / f"menu-{name}.png").convert("RGB")
    w, h = sheet.width // 3, sheet.height // 2
    for i in range(6):
        x, y = i % 3 * w, i // 3 * h
        photo = sheet.crop((x + EDGE, y + EDGE, x + w - EDGE, y + h - EDGE))
        photo.save(ROOT / "src" / "images" / f"menu-{name}-{i + 1}.webp", quality=84, method=6)

for name in ["hall", "hall-phone", "courtyard", "bar", "corner"]:
    photo = Image.open(ROOT / "originals" / f"{name}.png").convert("RGB")
    photo.save(ROOT / "src" / "images" / f"{name}.webp", quality=82, method=6)
