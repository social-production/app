#!/usr/bin/env python3
"""The app icon in every size (owner, 24 Dec 2026: the pale green, with a bigger logo).

One drawing for the website, the desktop app, Android and iPhone: the white logo in the middle of the
green. Needs Pillow. After changing it, give the website's files a new version (`.v5`), as phones and
browsers keep an icon by its address, and update manifest.webmanifest, sw.js, app.html and README.md.
    python3 scripts/icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
GREEN = "#5DD691"
# The logo's width in the icon as people see it.
LOGO = 0.66
# Masks may cut to a circle: a little smaller, so the outer gears stay inside it.
MASKED = 0.6
RES = ROOT / "native/gen/android/app/src/main/res"
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}

source = Image.open(ROOT / "ui/src/lib/assets/brand/app-icon-no-background-full-white.png").convert("RGBA")
source = source.crop(source.getbbox())


def drawn(size: int, logo: float, background: str | None = GREEN) -> Image.Image:
    icon = Image.new("RGBA", (size, size), background or (0, 0, 0, 0))
    width = round(size * logo)
    height = round(width * source.height / source.width)
    white = source.resize((width, height), Image.LANCZOS)
    icon.alpha_composite(white, ((size - width) // 2, (size - height) // 2))
    return icon


def cut(icon: Image.Image, corner: float) -> Image.Image:
    """Rounded corners; 0.5 is a circle. Drawn large and shrunk, so the edge is smooth."""
    size = icon.width
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), size * 4 * corner, fill=255)
    icon.putalpha(mask.resize((size, size), Image.LANCZOS))
    return icon


def save(icon: Image.Image, path: str | Path, **options) -> None:
    icon.save(ROOT / path, optimize=True, **options)


# The website. Browsers and iPhones round these themselves; the tab's icon is shown as it is.
for size in (192, 512):
    save(drawn(size, LOGO), f"ui/static/icon-{size}.v5.png")
    save(drawn(size, MASKED), f"ui/static/icon-maskable-{size}.v5.png")
save(drawn(180, LOGO), "ui/static/apple-touch-icon.png")
save(cut(drawn(64, 0.76), 0.2), "ui/static/favicon.png")

# The desktop app (Tauri also makes the iPhone's from icon.png).
save(cut(drawn(512, LOGO), 0.2), "native/icons/icon.png")
sizes = [16, 24, 32, 48, 64, 128, 256]
images = [cut(drawn(s, 0.8 if s < 48 else LOGO), 0.2) for s in sizes]
images[-1].save(ROOT / "native/icons/icon.ico", sizes=[(s, s) for s in sizes], append_images=images[:-1])

# Android: the logo alone over the colour in ic_launcher_background.xml (the phone shows the middle
# 72 of its 108 and cuts it to the maker's shape), and whole icons for what can't do that.
for name, scale in DENSITIES.items():
    folder = RES / f"mipmap-{name}"
    save(drawn(round(108 * scale), LOGO * 72 / 108, None), folder / "ic_launcher_foreground.png")
    save(cut(drawn(round(48 * scale), LOGO), 0.2), folder / "ic_launcher.png")
    save(cut(drawn(round(48 * scale), MASKED), 0.5), folder / "ic_launcher_round.png")
    # Beside the clock and on notices (owner, 28 Dec 2026: the logo itself, not a simpler drawing).
    save(drawn(round(24 * scale), 22 / 24, None), RES / f"drawable-{name}/ic_stat_notify.png")
save(cut(drawn(192, LOGO), 0.2), RES / "drawable-nodpi/notify_large.png")
save(drawn(96, 22 / 24, None), "ui/static/badge-96.v2.png")
