#!/usr/bin/env python3
"""Quantize Nano-Banana hero sprites for the West Campus Ring Expansion:
1. teach1_main (480x256 = 30x16 tiles): First Teaching Building (第一教学楼) from Nano-Banana raw
2. west_library (352x224 = 22x14 tiles): West Campus Library (西区图书馆) from Nano-Banana raw
3. computer_bldg (256x192 = 16x12 tiles): Computer Science Building (计算机楼) kitbashed directly from
   teach1_main's authentic Nano-Banana cream stone masonry, flat roof & reflective blue-grey windows!

Every building outputs matching-size 4-layer PNGs + metadata:
  <name>.png, <name>_winter.png, <name>_shadow.png, <name>_glow.png, <name>.meta.json
All chroma-key magenta (#FF00FF) is globally stripped + defringed so magentaCount == 0.
"""
import json
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "assets" / "raw"
OUT_DIR = ROOT / "assets" / "sprites"

SRC_TEACH1 = RAW_DIR / "teach1_raw.jpg"
SRC_LIB = RAW_DIR / "west_library_raw.jpg"


def h2(x: int, y: int, seed: int = 0) -> int:
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return (n ^ (n >> 16)) & 0xFFFFFFFF


def strip_magenta_and_defringe(img: Image.Image) -> Image.Image:
    """Global chroma-key magenta removal + 1px anti-fringe clamping (zero magenta residue)."""
    arr = np.array(img.convert("RGBA"))
    r = arr[:, :, 0].astype(np.int16)
    g = arr[:, :, 1].astype(np.int16)
    b = arr[:, :, 2].astype(np.int16)

    # Pure & JPEG-compressed magenta background pixels
    is_mag = (r > 165) & (b > 165) & (g < 120) & (np.abs(r - b) < 75) & ((r + b) - 2 * g > 140)
    arr[is_mag] = (0, 0, 0, 0)

    # 1px perimeter defringe around transparent pixels
    alpha = arr[:, :, 3] > 128
    h, w = alpha.shape
    padded = np.pad(alpha, 1, mode="constant", constant_values=False)
    near_bg = (~padded[0:h, 1:w+1]) | (~padded[2:h+2, 1:w+1]) | (~padded[1:h+1, 0:w]) | (~padded[1:h+1, 2:w+2])
    border = alpha & near_bg
    br = arr[:, :, 0].astype(np.int16)
    bg = arr[:, :, 1].astype(np.int16)
    bb = arr[:, :, 2].astype(np.int16)
    # Remove strongly purple border halos; neutralize subtle purple spill on crisp outlines
    bad_halo = border & (((br + bb) - 2 * bg) > 95)
    arr[bad_halo] = (0, 0, 0, 0)

    # Final strict clamp on any remaining purple-tinged opaque pixels
    alpha2 = arr[:, :, 3] > 32
    r2 = arr[:, :, 0].astype(np.int16)
    g2 = arr[:, :, 1].astype(np.int16)
    b2 = arr[:, :, 2].astype(np.int16)
    spill = alpha2 & (r2 > 140) & (b2 > 140) & (g2 < 95) & (np.abs(r2 - b2) < 60)
    if np.any(spill):
        # Clamp spill to neutral dark slate outline
        arr[spill, 0] = 66
        arr[spill, 1] = 64
        arr[spill, 2] = 74
    return Image.fromarray(arr, "RGBA")


def crop_and_place_on_grid(img: Image.Image, target_w: int, target_h: int, margin_x: int = 8, margin_bot: int = 8) -> tuple[Image.Image, int]:
    """Tight-crop opaque silhouette, scale cleanly to fit target 16px-aligned canvas with crisp pixel edges."""
    arr = np.array(img)
    ys, xs = np.where(arr[:, :, 3] > 128)
    cropped = img.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    cw, ch = cropped.size
    max_w = target_w - margin_x * 2
    max_h = target_h - margin_bot - 6
    scale = min(max_w / cw, max_h / ch)
    nw = max(16, int(round(cw * scale)))
    nh = max(16, int(round(ch * scale)))

    # Box-downsample cleanly then snap alpha crisply for authentic indie pixel-art edge density
    resized = cropped.resize((nw, nh), Image.Resampling.BOX)
    r_arr = np.array(resized)
    # Hard alpha cutoff eliminates translucent gray fringe
    r_arr[:, :, 3] = np.where(r_arr[:, :, 3] >= 145, 255, 0)
    # Final purple spill guard after box resampling
    r0 = r_arr[:, :, 0].astype(np.int16)
    g0 = r_arr[:, :, 1].astype(np.int16)
    b0 = r_arr[:, :, 2].astype(np.int16)
    rem_mag = (r_arr[:, :, 3] > 32) & (r0 > 140) & (b0 > 140) & (g0 < 95) & (np.abs(r0 - b0) < 60)
    r_arr[rem_mag] = (62, 60, 72, 255)
    clean_resized = Image.fromarray(r_arr, "RGBA")

    out = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    ox = (target_w - nw) // 2
    oy = target_h - margin_bot - nh
    out.paste(clean_resized, (ox, oy), clean_resized)
    baseline_y = oy + nh - 4
    return out, baseline_y


def build_cast_shadow(body: Image.Image, shift_x: int = 14, shift_y: int = 9, baseline_y: int = None) -> Image.Image:
    w, h = body.size
    arr = np.array(body)
    alpha = arr[:, :, 3] > 128
    ys, xs = np.where(alpha)
    if len(xs) == 0:
        return Image.new("RGBA", (w, h), (0, 0, 0, 0))
    if baseline_y is None:
        baseline_y = int(ys.max())
    sh = np.zeros((h, w, 4), dtype=np.uint8)
    for y, x in zip(ys, xs):
        dy = max(0, baseline_y - y)
        sx = int(round(x + shift_x * (0.28 + 0.72 * (dy / max(1, h)))))
        sy = int(round(baseline_y - dy * 0.24 + shift_y * 0.45))
        if 0 <= sx < w and 0 <= sy < h:
            sh[sy, sx] = (24, 34, 72, 112)
    sh_img = Image.fromarray(sh, "RGBA").filter(ImageFilter.GaussianBlur(radius=1.1))
    s_arr = np.array(sh_img)
    s_arr[:, :, 3] = np.where(s_arr[:, :, 3] > 28, np.minimum(112, s_arr[:, :, 3]), 0)
    return Image.fromarray(s_arr, "RGBA")


def build_winter_layer(body: Image.Image, roof_max_y: int) -> tuple[Image.Image, int]:
    """Snow-blanketed winter variant: coats dark flat roofs, top parapets, canopy roofs & hedge crowns."""
    arr = np.array(body).astype(np.float32)
    h, w, _ = arr.shape
    opaque = arr[:, :, 3] > 128
    snow_px = 0

    for y in range(h):
        for x in range(w):
            if not opaque[y, x]:
                continue
            r, g, b = arr[y, x, 0], arr[y, x, 1], arr[y, x, 2]
            luma = 0.299 * r + 0.587 * g + 0.114 * b
            # Crisp cool winter ambient shift across walls
            arr[y, x, 0] = r * 0.89 + luma * 0.09
            arr[y, x, 1] = g * 0.91 + luma * 0.08 + 2
            arr[y, x, 2] = min(255, b * 0.93 + luma * 0.07 + 10)

            on_roof = False
            on_ledge = False
            # Flat dark charcoal/slate roof zone in top portion of sprite
            if y <= roof_max_y:
                # Top-facing flat roof surface & parapet rim (skip very dark vertical shadow lines)
                if luma > 46:
                    on_roof = True
            else:
                # Tops of green foundation hedges
                if g > r + 10 and g > b + 8:
                    if y > 0 and (arr[y - 1, x, 1] <= arr[y - 1, x, 0] + 6 or not opaque[y - 1, x]):
                        on_ledge = True
                    elif y > 1 and (arr[y - 2, x, 1] <= arr[y - 2, x, 0] + 6 or not opaque[y - 2, x]):
                        on_ledge = True
                # Top sunlit lips of entrance canopies / cornice sills
                elif luma > 185 and y > roof_max_y + 12 and y < h - 18:
                    if y > 0 and (0.299 * arr[y - 1, x, 0] + 0.587 * arr[y - 1, x, 1] + 0.114 * arr[y - 1, x, 2]) < 120:
                        on_ledge = True

            if on_roof or on_ledge:
                n = (h2(x >> 1, y >> 1, 131) & 255) / 255.0
                if on_roof:
                    shadow_snow = n < 0.24
                    t = 0.84 if not shadow_snow else 0.70
                    sr, sg, sb = (244, 250, 255) if not shadow_snow else (206, 224, 244)
                else:
                    t = 0.80
                    sr, sg, sb = (238, 247, 255)
                arr[y, x, 0] = arr[y, x, 0] * (1 - t) + sr * t
                arr[y, x, 1] = arr[y, x, 1] * (1 - t) + sg * t
                arr[y, x, 2] = arr[y, x, 2] * (1 - t) + sb * t
                snow_px += 1

    out = np.clip(arr, 0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGBA"), snow_px


def build_window_glow_layer(body: Image.Image, y_min: int, y_max: int, x_pad: int = 12, blue_glass_mode: bool = True, lit_ratio: float = 0.72) -> tuple[Image.Image, int]:
    """Detect cool blue-teal / dark recessed window panes inside facade bands and illuminate with warm Eastward amber glow!"""
    arr = np.array(body)
    h, w, _ = arr.shape
    opaque = arr[:, :, 3] > 128
    glow = np.zeros((h, w, 4), dtype=np.uint8)

    # Identify cool blue-grey / dark-teal glass pixels inside the facade region
    glass_mask = np.zeros((h, w), dtype=bool)
    for y in range(y_min, min(h, y_max)):
        for x in range(x_pad, w - x_pad):
            if not opaque[y, x]:
                continue
            r, g, b = int(arr[y, x, 0]), int(arr[y, x, 1]), int(arr[y, x, 2])
            if blue_glass_mode:
                # Cool slate-blue / teal reflective glass (b >= r + 6 and dark/medium luma, excluding bright cream wall)
                is_cool_glass = (b >= r + 6 and b >= g - 4 and r < 145 and g < 165 and b < 185)
                is_dark_pane = (r < 92 and g < 105 and b < 118 and (b >= r - 2))
                if is_cool_glass or is_dark_pane:
                    glass_mask[y, x] = True
            else:
                if r < 85 and g < 92 and b < 105:
                    glass_mask[y, x] = True

    # Erode isolated 1px mortar specks: require >= 4 glass neighbors in 3x3
    pad = np.pad(glass_mask.astype(np.uint8), 1, mode="constant")
    nbr = (
        pad[0:h, 0:w] + pad[0:h, 1:w+1] + pad[0:h, 2:w+2] +
        pad[1:h+1, 0:w] + pad[1:h+1, 1:w+1] + pad[1:h+1, 2:w+2] +
        pad[2:h+2, 0:w] + pad[2:h+2, 1:w+1] + pad[2:h+2, 2:w+2]
    )
    clean_glass = glass_mask & (nbr >= 5)

    # Selectively light ~lit_ratio of architectural window bays (grouped by 14x16 cells so whole windows light up naturally!)
    for y in range(y_min, min(h, y_max)):
        for x in range(x_pad, w - x_pad):
            if not clean_glass[y, x]:
                continue
            # Keep central atrium/lobby 100% warmly lit!
            in_center = abs(x - w // 2) < w * 0.16
            cell_lit = in_center or ((h2(x // 16, y // 18, 307) % 100) < int(lit_ratio * 100))
            if not cell_lit:
                continue
            t = ((y - y_min) % 18) / 18.0
            glow[y, x] = (255, int(174 + 64 * t), int(72 + 58 * t), 225)

    glow_sharp = Image.fromarray(glow, "RGBA")
    glow_bloom = glow_sharp.filter(ImageFilter.GaussianBlur(radius=2.3))
    ba = np.array(glow_bloom)
    ba[:, :, 3] = (ba[:, :, 3].astype(np.float32) * 0.58).astype(np.uint8)
    glow_final = Image.alpha_composite(Image.fromarray(ba, "RGBA"), glow_sharp)
    glow_px = int((np.array(glow_final)[:, :, 3] > 25).sum())
    return glow_final, glow_px


def save_four_layer(prefix: str, name: str, body: Image.Image, winter: Image.Image, shadow: Image.Image, glow: Image.Image, baseline_y: int, snow_px: int, glow_px: int):
    W, H = body.size
    body.save(OUT_DIR / f"{prefix}.png")
    winter.save(OUT_DIR / f"{prefix}_winter.png")
    shadow.save(OUT_DIR / f"{prefix}_shadow.png")
    glow.save(OUT_DIR / f"{prefix}_glow.png")
    meta = {
        "id": prefix,
        "name": name,
        "canvas_px": [W, H],
        "tile_size_px": 16,
        "grid_tiles": [W // 16, H // 16],
        "baseline_y_px": baseline_y,
        "glow_pixels": glow_px,
        "winter_snow_pixels": snow_px,
        "opaque_pixels": int((np.array(body)[:, :, 3] > 128).sum()),
    }
    (OUT_DIR / f"{prefix}.meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[{prefix}]", meta)


def process_teach1():
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    raw = Image.open(SRC_TEACH1)
    clean = strip_magenta_and_defringe(raw)
    body, baseline_y = crop_and_place_on_grid(clean, 480, 256, margin_x=10, margin_bot=8)
    winter, snow_px = build_winter_layer(body, roof_max_y=76)
    shadow = build_cast_shadow(body, shift_x=14, shift_y=9, baseline_y=baseline_y)
    glow, glow_px = build_window_glow_layer(body, y_min=86, y_max=216, x_pad=18, blue_glass_mode=True, lit_ratio=0.68)
    # Clean out canopy roof shadow band, vertical wing-recess shadow creases & bush bases so ONLY pure windows & doors glow!
    g_arr = np.array(glow)
    g_arr[178:195, 192:288] = (0, 0, 0, 0)
    g_arr[:, 166:180] = (0, 0, 0, 0)
    g_arr[:, 300:314] = (0, 0, 0, 0)
    g_arr[208:, :200] = (0, 0, 0, 0)
    g_arr[208:, 280:] = (0, 0, 0, 0)
    glow = Image.fromarray(g_arr, "RGBA")
    glow_px = int((g_arr[:, :, 3] > 25).sum())
    save_four_layer("teach1_main", "第一教学楼", body, winter, shadow, glow, baseline_y, snow_px, glow_px)
    return body


def process_west_library():
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    raw = Image.open(SRC_LIB)
    clean = strip_magenta_and_defringe(raw)
    body, baseline_y = crop_and_place_on_grid(clean, 352, 224, margin_x=10, margin_bot=8)
    # Cover full wing roofs cleanly (left/right lower roofs extend down to y=78)
    winter, snow_px = build_winter_layer(body, roof_max_y=78)
    shadow = build_cast_shadow(body, shift_x=13, shift_y=8, baseline_y=baseline_y)
    glow, glow_px = build_window_glow_layer(body, y_min=86, y_max=192, x_pad=24, blue_glass_mode=True, lit_ratio=0.76)
    save_four_layer("west_library", "西区图书馆", body, winter, shadow, glow, baseline_y, snow_px, glow_px)


def craft_computer_bldg(teach1_body: Image.Image):
    """Kitbash authentic 4-story Computer Science Building (256x192 = 16x12 tiles) directly from
    teach1_main's intact central pavilion (x=174..306) + intact 2-bay wings (x=12..72 & 408..468)!"""
    W, H = 256, 192
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ox = 2

    def slice_wing(x0, x1):
        # Intact dark slate roof (y=26..76) + 2 clean window stories (y=76..134) + plinth & hedges (y=184..232) = 156px
        top_part = teach1_body.crop((x0, 26, x1, 134))   # 108px tall
        bot_part = teach1_body.crop((x0, 184, x1, 232))  # 48px tall
        wing = Image.new("RGBA", (x1 - x0, 156), (0, 0, 0, 0))
        wing.paste(top_part, (0, 0), top_part)
        wing.paste(bot_part, (0, 108), bot_part)
        return wing

    left_w = slice_wing(12, 72)    # 60 x 156 (2 complete intact classroom bays + left roof parapet!)
    right_w = slice_wing(408, 468) # 60 x 156 (2 complete intact classroom bays + right roof parapet!)

    # Full INTACT center tower (x=174..306 = 132px wide: complete parapet corners, complete HVAC, complete entrance portico!)
    c_top = teach1_body.crop((174, 10, 306, 134))   # 132 x 124
    c_bot = teach1_body.crop((174, 188, 306, 248))  # 132 x 60
    center = Image.new("RGBA", (132, 184), (0, 0, 0, 0))
    center.paste(c_top, (0, 0), c_top)
    center.paste(c_bot, (0, 124), c_bot)

    canvas.paste(left_w, (ox, 20), left_w)
    canvas.paste(right_w, (ox + 60 + 132, 20), right_w)
    canvas.paste(center, (ox + 60, 4), center)

    # Subtle architectural cool-stone tint shift (+4 blue, -3 warm) so Computer Building reads as modern grey-cream vs Teach 1's warm ivory!
    c_arr = np.array(canvas).astype(np.int16)
    mask = c_arr[:, :, 3] > 128
    c_arr[mask, 0] = np.clip(c_arr[mask, 0] - 5, 0, 255)
    c_arr[mask, 1] = np.clip(c_arr[mask, 1] + 1, 0, 255)
    c_arr[mask, 2] = np.clip(c_arr[mask, 2] + 9, 0, 255)
    canvas = Image.fromarray(c_arr.astype(np.uint8), "RGBA")

    baseline_y = 182
    winter, snow_px = build_winter_layer(canvas, roof_max_y=64)
    shadow = build_cast_shadow(canvas, shift_x=12, shift_y=8, baseline_y=baseline_y)
    glow, glow_px = build_window_glow_layer(canvas, y_min=76, y_max=168, x_pad=12, blue_glass_mode=True, lit_ratio=0.72)
    g_arr = np.array(glow)
    g_arr[124:140, 86:170] = (0, 0, 0, 0)
    glow = Image.fromarray(g_arr, "RGBA")
    glow_px = int((g_arr[:, :, 3] > 25).sum())
    save_four_layer("computer_bldg", "计算机楼", canvas, winter, shadow, glow, baseline_y, snow_px, glow_px)


if __name__ == "__main__":
    t1 = process_teach1()
    process_west_library()
    craft_computer_bldg(t1)
