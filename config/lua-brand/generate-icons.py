#!/usr/bin/env python3
"""Generate every Lua icon asset from lua-logo-source.png.

The source is a **finished tile**: a black squircle carrying the white cat, with transparent
corners. The tile ships as authored; the only thing derived is the **silhouette** — the
menu-bar template and the small in-app mark are monochrome by contract, and the mark
separates from the tile by *brightness*: the cat is near-white and the ground near-black.
Hero placements get the tile itself, in colour (logo-color.png).

Re-applicable: run after any upstream merge that clobbers resources/, or after swapping the
source art. Requires Pillow; the .icns step shells out to iconutil (macOS only — skip with
--no-icns elsewhere). The inline vector mark also needs OpenCV and is skipped without it.

  python3 config/lua-brand/generate-icons.py [--no-icns]
"""

from __future__ import annotations

import base64
import subprocess
import sys
import tempfile
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

BRAND_DIR = Path(__file__).resolve().parent
REPO = BRAND_DIR.parent.parent
SOURCE = BRAND_DIR / "lua-logo-source.png"

# Proportions measured off the upstream icon so the two read as one family.
TILE = 1024
MARGIN = 0.10  # empty ring around the tile, as a fraction of the canvas
# Why 112: the art is bimodal — under 1% of opaque pixels sit between V 64 and V 190 — so the
# cut lands in the empty middle. Pupils and brow lines fall below it and read as cut-outs.
MARK_VALUE = 112  # of 255
SOLID_ALPHA = 128  # of 255; what counts as tile rather than stray edge pixels
SMOOTH = 1.5  # px of blur before the final threshold, to round the contours

# Components that draw the mark inline, in a colour they choose, so they need real paths.
MARK_PATH_MODULES = (
    REPO / "src" / "renderer" / "src" / "components" / "lua-mark-path.ts",
    REPO / "mobile" / "src" / "components" / "lua-mark-path.ts",
)
MARK_PATH_WIDTH = 512
MARK_PATH_TOLERANCE = 0.6  # px a traced edge may stray from the bitmap
MARK_PATH_MIN_AREA = 6  # px²; smaller islands are bitmap noise, invisible at icon sizes


def source_tile() -> Image.Image:
    """The authored icon, trimmed to its solid bounds so the margin below is exact."""
    art = Image.open(SOURCE).convert("RGBA")
    # Why not getbbox(): faint stray pixels reach the canvas edge and would shrink the tile.
    solid = art.split()[3].point(lambda v: 255 if v >= SOLID_ALPHA else 0)
    return art.crop(solid.getbbox())


def mark_alpha() -> Image.Image:
    """Alpha mask of the cat mark, cut out of the finished tile by brightness."""
    art = source_tile()
    value = art.convert("RGB").convert("HSV").split()[2]
    bright = value.point(lambda v: 255 if v >= MARK_VALUE else 0)
    mask = ImageChops.multiply(bright, art.split()[3].point(lambda v: 255 if v >= SOLID_ALPHA else 0))
    mask = mask.filter(ImageFilter.GaussianBlur(SMOOTH)).point(lambda v: 255 if v >= 128 else 0)
    return mask.crop(mask.getbbox())


def fit(image: Image.Image, target: int) -> Image.Image:
    scale = target / max(image.size)
    return image.resize(
        (max(round(image.width * scale), 1), max(round(image.height * scale), 1)), Image.LANCZOS
    )


def compose(badge: str | None = None) -> Image.Image:
    """The shipped canvas: the authored tile, inset so macOS has its breathing room."""
    canvas = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    side = round(TILE * (1 - 2 * MARGIN))
    tile = fit(source_tile(), side)
    canvas.alpha_composite(tile, ((TILE - tile.width) // 2, (TILE - tile.height) // 2))
    if badge:
        draw_badge(canvas, badge, (TILE - side) // 2, side)
    return canvas


def full_bleed_tile(size: int) -> Image.Image:
    """The tile in full colour, squared off so the UI rounds and borders it itself."""
    tile = fit(source_tile(), size)
    # Why sampled: the art's own corners are transparent, and its ground is not pure black.
    ground = tile.getpixel((tile.width // 8, tile.height // 8))[:3]
    canvas = Image.new("RGBA", (size, size), (*ground, 255))
    canvas.alpha_composite(tile, ((size - tile.width) // 2, (size - tile.height) // 2))
    return canvas.convert("RGB")


def draw_badge(canvas: Image.Image, letter: str, origin: int, side: int) -> None:
    """Corner disc marking a non-shipping build, mirroring upstream's dev badge."""
    d = round(side * 0.30)
    box = (origin + side - d, origin + side - d, origin + side, origin + side)
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    draw.ellipse(box, fill=(247, 128, 40, 255))
    font = None
    for candidate in ("/System/Library/Fonts/Helvetica.ttc", "/Library/Fonts/Arial.ttf"):
        if Path(candidate).exists():
            font = ImageFont.truetype(candidate, round(d * 0.62))
            break
    center = ((box[0] + box[2]) // 2, (box[1] + box[3]) // 2)
    draw.text(center, letter, font=font, fill=(255, 255, 255, 255), anchor="mm")
    canvas.alpha_composite(layer)


def template_tray(alpha: Image.Image, size: int) -> Image.Image:
    """macOS Template image: black mark, shape carried entirely by alpha."""
    small = fit(alpha, round(size * 0.92))
    fitted = Image.new("L", (size, size), 0)
    fitted.paste(small, ((size - small.width) // 2, (size - small.height) // 2))
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(Image.new("RGBA", (size, size), (0, 0, 0, 255)), mask=fitted)
    return out


def write_logo_svg(alpha: Image.Image, dests: list[Path]) -> None:
    """The in-app mark: white on transparent, since every consumer supplies its own tile.

    Embedded as a raster because the source art is a flat render with no paths to trace;
    at the 48px the UI draws it, a 512px bitmap is indistinguishable from a vector.
    """
    mark = fit(alpha, 512)
    white = Image.new("RGBA", mark.size, (255, 255, 255, 255))
    white.putalpha(mark)
    buf = BytesIO()
    white.save(buf, format="PNG", optimize=True)
    href = base64.b64encode(buf.getvalue()).decode()
    svg = (
        '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n'
        "<!-- Lua mark. Generated by config/lua-brand/generate-icons.py; do not hand-edit. -->\n"
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
        f'width="{mark.width}" height="{mark.height}" viewBox="0 0 {mark.width} {mark.height}">\n'
        f'  <image width="{mark.width}" height="{mark.height}" xlink:href="data:image/png;base64,{href}"/>\n'
        "</svg>\n"
    )
    for dest in dests:
        dest.write_text(svg)


def write_mark_path_modules(alpha: Image.Image, dests: tuple[Path, ...]) -> bool:
    """The mark as one evenodd path, for the components that tint it themselves."""
    try:
        import cv2
        import numpy
    except ImportError:
        return False
    mask = numpy.array(fit(alpha, MARK_PATH_WIDTH).point(lambda v: 255 if v >= 128 else 0))
    height, width = mask.shape
    # Why RETR_CCOMP: holes (eyes, brows) come back as contours too, and evenodd cuts them out.
    contours, _ = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    subpaths = []
    for contour in sorted(contours, key=cv2.contourArea, reverse=True):
        if cv2.contourArea(contour) < MARK_PATH_MIN_AREA:
            continue
        points = cv2.approxPolyDP(contour, MARK_PATH_TOLERANCE, True).reshape(-1, 2).tolist()
        if len(points) < 3:
            continue
        steps = [f"l{x - px} {y - py}" for (px, py), (x, y) in zip(points, points[1:])]
        subpaths.append(f"M{points[0][0]} {points[0][1]}" + "".join(steps) + "z")
    module = (
        "// Lua mark. Generated by config/lua-brand/generate-icons.py; do not hand-edit.\n"
        f"export const LUA_MARK_WIDTH = {width}\n"
        f"export const LUA_MARK_HEIGHT = {height}\n"
        f"export const LUA_MARK_VIEW_BOX = '0 0 {width} {height}'\n"
        f"export const LUA_MARK_PATH =\n  '{''.join(subpaths)}'\n"
    )
    for dest in dests:
        dest.write_text(module)
    return True


def write_icns(base: Image.Image, dest: Path) -> None:
    with tempfile.TemporaryDirectory() as tmp:
        iconset = Path(tmp) / "icon.iconset"
        iconset.mkdir()
        for pts in (16, 32, 128, 256, 512):
            base.resize((pts, pts), Image.LANCZOS).save(iconset / f"icon_{pts}x{pts}.png")
            base.resize((pts * 2, pts * 2), Image.LANCZOS).save(
                iconset / f"icon_{pts}x{pts}@2x.png"
            )
        subprocess.run(["iconutil", "-c", "icns", str(iconset), "-o", str(dest)], check=True)


def main() -> None:
    make_icns = "--no-icns" not in sys.argv
    shipped = compose()
    dev = compose(badge="D")

    build = REPO / "resources" / "build"
    shipped.save(build / "icon.png")
    # Why the crop: macOS wants the tile inset with a margin, Windows wants it to fill its
    # canvas — the repo asserts a >=0.92 fill fraction on the committed .ico.
    side = round(TILE * (1 - 2 * MARGIN))
    origin = (TILE - side) // 2
    shipped.crop((origin, origin, origin + side, origin + side)).save(
        build / "icon.ico",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    if make_icns:
        write_icns(shipped, build / "icon.icns")

    res = REPO / "resources"
    shipped.resize((256, 256), Image.LANCZOS).save(res / "icon.png")
    dev.resize((256, 256), Image.LANCZOS).save(res / "icon-dev.png")

    # Alternate dock icons keep upstream filenames so app-icon.ts needs no edit.
    shipped.save(res / "app-icons" / "orca-watercolor.png")
    shipped.save(res / "app-icons" / "orca-blue.png")

    # Hero placements show the authored colours; logo.svg below stays the tintable silhouette.
    full_bleed_tile(256).save(res / "logo-color.png", optimize=True)

    alpha = mark_alpha()
    # Why both: the second is the Icon Composer project's asset, so a run of
    # resources/icon-source/generate.sh cannot resurrect the previous mark.
    write_logo_svg(
        alpha,
        [res / "logo.svg", res / "icon-source" / "icon.icon" / "Assets" / "logo.svg"],
    )
    tray = res / "tray"
    template_tray(alpha, 22).save(tray / "orca-menu-barTemplate.png")
    template_tray(alpha, 44).save(tray / "orca-menu-barTemplate@2x.png")

    if not write_mark_path_modules(alpha, MARK_PATH_MODULES):
        print("skipped the inline mark paths: OpenCV (cv2) is not installed")

    print("lua icons written to resources/")


if __name__ == "__main__":
    main()
