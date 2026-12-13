"""Process raw Stone Building (B144) pixel art into 3 grid-aligned 1x1 game layers:
  1. B144_stone_main.png        - Opaque hard-edge body (alpha in {0, 255}, exact 16px tile multiple)
  2. B144_stone_main_shadow.png - Eastward cool indigo-violet sheared southeast cast shadow
  3. B144_stone_main_glow.png   - Warm golden window & porch-lamp emission mask for dusk/night

Zero anti-aliased fringe, zero magenta spill, exact pixel registration across all 3 layers.
"""
import json
import sys
from pathlib import Path
from collections import deque
from PIL import Image
import numpy as np


def remove_magenta_bg(rgba: np.ndarray) -> np.ndarray:
    """Flood-fill exterior magenta background + defringe 1px magenta halo cleanly."""
    h, w, _ = rgba.shape
    r = rgba[:, :, 0].astype(np.int32)
    g = rgba[:, :, 1].astype(np.int32)
    b = rgba[:, :, 2].astype(np.int32)

    # Magenta detector: high R & B, low G (handles JPEG compression near #FF00FF)
    is_mag = (r > 150) & (b > 150) & (g < 110) & ((r - g) > 75) & ((b - g) > 75)

    # Global magenta removal (neither historic granite stone nor foliage contains magenta!)
    # Eliminates both exterior background and interior branch-gap magenta holes cleanly.
    bg = is_mag.copy()

    # Expand 1px into JPEG-compressed pinkish fringe pixels bordering magenta
    padded = np.pad(bg, 1, mode='constant', constant_values=True)
    adj_bg = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    fringe = (~bg) & adj_bg & ((r - g) > 28) & ((b - g) > 24) & (r > 95) & (b > 90)
    bg = bg | fringe

    out = rgba.copy()
    out[bg] = [0, 0, 0, 0]
    out[~bg, 3] = 255

    # Neutralize any remaining subtle purple tint on outer silhouette edge pixels
    padded2 = np.pad(bg, 1, mode='constant', constant_values=True)
    edge = (~bg) & (padded2[:-2, 1:-1] | padded2[2:, 1:-1] | padded2[1:-1, :-2] | padded2[1:-1, 2:])
    ey, ex = np.where(edge)
    for y, x in zip(ey, ex):
        pr, pg, pb = int(out[y, x, 0]), int(out[y, x, 1]), int(out[y, x, 2])
        if pr > pg + 18 and pb > pg + 18:
            # Clamp outline toward deep warm-slate pixel outline
            out[y, x, 0] = max(24, min(64, pg + 6))
            out[y, x, 1] = max(24, min(64, pg + 4))
            out[y, x, 2] = max(32, min(78, pg + 12))
    return out


def crisp_downsample(rgba: np.ndarray, target_w: int, target_h: int) -> np.ndarray:
    """Downsample onto exact 1x1 game pixel grid with strict binary alpha (no feathering)."""
    h, w, _ = rgba.shape
    alpha_mask = (rgba[:, :, 3] > 127).astype(np.float32)

    # Box-average RGB over opaque pixels only so magenta never bleeds into colors
    rgb_premul = rgba[:, :, :3].astype(np.float32) * alpha_mask[:, :, None]
    out = np.zeros((target_h, target_w, 4), dtype=np.uint8)

    sy = h / target_h
    sx = w / target_w
    for ty in range(target_h):
        y0 = int(round(ty * sy))
        y1 = max(y0 + 1, int(round((ty + 1) * sy)))
        for tx in range(target_w):
            x0 = int(round(tx * sx))
            x1 = max(x0 + 1, int(round((tx + 1) * sx)))
            patch_a = alpha_mask[y0:y1, x0:x1]
            cov = float(patch_a.mean())
            if cov >= 0.45:
                denom = float(patch_a.sum())
                rgb = rgb_premul[y0:y1, x0:x1].sum(axis=(0, 1)) / max(1.0, denom)
                out[ty, tx, 0] = int(np.clip(round(rgb[0]), 0, 255))
                out[ty, tx, 1] = int(np.clip(round(rgb[1]), 0, 255))
                out[ty, tx, 2] = int(np.clip(round(rgb[2]), 0, 255))
                out[ty, tx, 3] = 255
    return out


def build_shadow_layer(body: np.ndarray) -> np.ndarray:
    """Create Eastward cool indigo-violet sheared southeast cast shadow from building body."""
    h, w, _ = body.shape
    opaque = body[:, :, 3] == 255
    shadow = np.zeros((h, w, 4), dtype=np.uint8)

    ys, _ = np.where(opaque)
    if len(ys) == 0:
        return shadow
    base_y = int(ys.max())
    wing_base_y = base_y - 12

    # Cast a crisp southeast-sheared afternoon shadow onto the plaza & right side
    for y in range(h):
        for x in range(w):
            if not opaque[y, x]:
                continue
            height_above = max(0, wing_base_y - y)
            sx = x + int(round(height_above * 0.22)) + 6
            sy = min(h - 1, y + int(round(height_above * 0.14)) + 10)
            if 0 <= sx < w and 0 <= sy < h and sy >= wing_base_y - 18:
                shadow[sy, sx] = [26, 36, 76, 112]

    # Crisp grounding AO directly underneath foundation & front staircase
    for y in range(max(0, wing_base_y - 6), h):
        for x in range(w):
            if opaque[y, x]:
                for dy in (1, 2, 3, 4):
                    if y + dy < h and not opaque[y + dy, x]:
                        shadow[y + dy, x] = [22, 30, 64, max(40, 145 - dy * 26)]

    shadow[opaque] = [0, 0, 0, 0]
    return shadow


def build_winter_layer(body: np.ndarray) -> tuple[np.ndarray, int]:
    """Create snow-blanketed winter variant of B144: frosted bushes, snow on roof/eaves/sills/stairs."""
    h, w, _ = body.shape
    out = body.copy()
    opaque = out[:, :, 3] == 255
    r = out[:, :, 0].astype(np.float32)
    g = out[:, :, 1].astype(np.float32)
    b = out[:, :, 2].astype(np.float32)
    luma = 0.299 * r + 0.587 * g + 0.114 * b

    # 1. Cool crisp winter shift across stone masonry & warm grey roofs
    out[opaque, 0] = np.clip(r[opaque] * 0.92 + 12, 0, 255).astype(np.uint8)
    out[opaque, 1] = np.clip(g[opaque] * 0.95 + 16, 0, 255).astype(np.uint8)
    out[opaque, 2] = np.clip(b[opaque] * 1.04 + 24, 0, 255).astype(np.uint8)

    snow_count = 0

    # 2. Frost-dust foundation evergreen bushes & grass border (y > 140)
    y_idx = np.arange(h)[:, None]
    is_green = opaque & (y_idx >= 138) & (g > r + 4) & (g > b + 4)
    out[is_green, 0] = np.clip(r[is_green] * 0.65 + 48, 0, 255).astype(np.uint8)
    out[is_green, 1] = np.clip(g[is_green] * 0.72 + 56, 0, 255).astype(np.uint8)
    out[is_green, 2] = np.clip(b[is_green] * 0.85 + 72, 0, 255).astype(np.uint8)

    # Snow caps on top of every foundation bush & grass strip
    for y in range(140, h - 2):
        for x in range(1, w - 1):
            if is_green[y, x] and not is_green[y - 1, x]:
                out[y, x] = [242, 248, 255, 255]
                snow_count += 1
                if y + 1 < h and is_green[y + 1, x]:
                    out[y + 1, x] = [212, 228, 244, 255]
                    snow_count += 1
                if y + 2 < h and is_green[y + 2, x] and ((x + y) & 1) == 0:
                    out[y + 2, x] = [184, 204, 226, 255]
                    snow_count += 1

    # 3. Heavy crisp winter snow drifts along roof tiles (y in 46..90) and parapet/cornice edges
    for y in range(44, 92):
        for x in range(16, w - 16):
            if not opaque[y, x]:
                continue
            # Keep red flag vibrant red!
            if r[y, x] > 140 and g[y, x] < 60:
                continue
            # Roof ridge & sloped tiles receive layered snow blanket with subtle tile-rib shading
            is_top_edge = (y > 0 and not opaque[y - 1, x]) or (y > 1 and not opaque[y - 2, x])
            if is_top_edge:
                out[y, x] = [245, 250, 255, 255]
                snow_count += 1
            elif y <= 84 and luma[y, x] > 88 and ((x < 146) or (x > 238) or (y < 62)):
                # Blend sunlit roof tiles smoothly into crisp snow-packed roof
                t = 0.76 if ((x + y * 2) % 5) != 0 else 0.52
                out[y, x, 0] = int(out[y, x, 0] * (1 - t) + 236 * t)
                out[y, x, 1] = int(out[y, x, 1] * (1 - t) + 244 * t)
                out[y, x, 2] = int(out[y, x, 2] * (1 - t) + 252 * t)
                snow_count += 1

    # 4. Crisp snow dusting along stone stair treads, cheek wall tops & window sills (y in 156..196)
    for y in range(152, h - 2):
        for x in range(142, 242):
            if opaque[y, x] and luma[y, x] > 118 and (r[y, x] - b[y, x] < 38):
                # Bright horizontal granite step treads & landing -> snow-dusted!
                t = 0.65 if (y % 4) < 2 else 0.35
                out[y, x, 0] = int(out[y, x, 0] * (1 - t) + 238 * t)
                out[y, x, 1] = int(out[y, x, 1] * (1 - t) + 246 * t)
                out[y, x, 2] = int(out[y, x, 2] * (1 - t) + 254 * t)
                snow_count += 1

    return out, snow_count


def build_glow_layer(body: np.ndarray) -> np.ndarray:
    """Render clean backlit warm-gradient window panes (zero noisy specks) + soft Eastward spill."""
    h, w, _ = body.shape
    glow = np.zeros((h, w, 4), dtype=np.uint8)
    opaque = body[:, :, 3] == 255
    r = body[:, :, 0].astype(np.int32)
    g = body[:, :, 1].astype(np.int32)
    b = body[:, :, 2].astype(np.int32)
    luma = 0.299 * r + 0.587 * g + 0.114 * b

    y_idx = np.arange(h)[:, None]
    x_idx = np.arange(w)[None, :]

    # 1. Porch globe lamps flanking the center staircase
    lamp_mask = opaque & (luma > 212) & (r > 205) & (g > 195) & (y_idx > int(h * 0.65)) & (x_idx > int(w * 0.34)) & (x_idx < int(w * 0.66))

    # 2. Exact measured symmetrical window rectangles on the 384x208 canvas
    wing_cols = [
        (38, 45), (60, 67), (82, 89), (104, 111), (126, 133),
        (251, 258), (273, 280), (295, 302), (317, 324), (339, 346),
    ]
    center_cols = [(168, 175), (188, 195), (208, 215)]

    windows = []
    for idx, (x0, x1) in enumerate(wing_cols):
        windows.append((x0, 100, x1, 117, False, idx))
        windows.append((x0, 134, x1, 151, False, idx + 10))
    for idx, (x0, x1) in enumerate(center_cols):
        windows.append((x0, 91, x1, 120, True, idx + 20))
        windows.append((x0, 136, x1, 143, True, idx + 23))

    dark_rooms = {1, 6, 13, 18}
    for (x0, y0, x1, y1, is_center, wid) in windows:
        if not is_center and wid in dark_rooms:
            continue
        is_gold = (wid % 3) != 0 or is_center
        mid_x = (x0 + x1) // 2
        mid_y = (y0 + y1) // 2
        span_y = max(1, y1 - y0)

        # Clean vertical backlit amber-gold gradient inside each glass pane, leaving crisp 1px dark mullions!
        for py in range(y0, y1 + 1):
            t = (py - y0) / span_y  # 0=top pale cream-gold, 1=bottom rich amber
            pr = 255
            pg = int((244 if is_gold else 222) - t * 38)
            pb = int((176 if is_gold else 132) - t * 52)
            pa = 232 if is_center else 218
            for px in range(x0, x1 + 1):
                if not opaque[py, px]:
                    continue
                # Draw clean wooden mullion crossbars inside glass (zero random speckling!)
                if px == mid_x or (not is_center and py == mid_y) or (is_center and (py == y0 + 10 or py == y0 + 20)):
                    glow[py, px] = [148, 92, 46, 115]
                else:
                    glow[py, px] = [pr, pg, pb, pa]

        # Soft 3px warm golden bloom spilling onto stone frame & windowsill
        for py in range(max(0, y0 - 2), min(h, y1 + 5)):
            for px in range(max(0, x0 - 2), min(w, x1 + 3)):
                if x0 <= px <= x1 and y0 <= py <= y1:
                    continue
                dx = max(0, x0 - px, px - x1)
                dy = max(0, y0 - py, py - y1)
                dist = (dx * dx + dy * dy) ** 0.5
                if dist <= 3.6:
                    # Stronger warm bounce downward onto stone sill
                    down_boost = 1.35 if py > y1 else 0.75
                    a = int(min(130, 115 * down_boost * (1 - dist / 4.0)))
                    if a > glow[py, px, 3]:
                        glow[py, px] = [255, 194, 96, a]

    # 3. Bright core + soft Eastward golden halo on porch globe lamps
    glow[lamp_mask] = [255, 250, 212, 255]
    ly, lx = np.where(lamp_mask)
    for y, x in zip(ly, lx):
        for dy in range(-8, 9):
            for dx in range(-8, 9):
                d2 = dx * dx + dy * dy
                if 0 < d2 <= 64 and 0 <= y + dy < h and 0 <= x + dx < w:
                    a = int(195 * (1 - (d2 ** 0.5) / 8.5))
                    if a > glow[y + dy, x + dx, 3]:
                        glow[y + dy, x + dx] = [255, 214, 120, a]

    return glow


def main():
    raw_path = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)

    img = Image.open(raw_path).convert('RGBA')
    rgba = np.array(img)
    cut = remove_magenta_bg(rgba)

    # Crop tightly to opaque building silhouette
    ys, xs = np.where(cut[:, :, 3] == 255)
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    cropped = cut[y0:y1, x0:x1]
    ch, cw = cropped.shape[:2]

    # Target exact 16px tile multiples preserving aspect ratio (width = 22 tiles = 352 game px ~= 44m main core!)
    target_w = 352
    raw_h = int(round(target_w * (ch / cw)))
    # Pad canvas to next 16px multiple (extra 16px bottom/right breathing room for cast shadow)
    canvas_w = target_w + 32  # 384 px = 24 tiles
    canvas_h = ((raw_h + 15) // 16) * 16 + 16  # multiple of 16

    body_small = crisp_downsample(cropped, target_w, raw_h)
    body_canvas = np.zeros((canvas_h, canvas_w, 4), dtype=np.uint8)
    # Place building flush on 16px left offset and aligned to bottom-16px baseline
    ox = 16
    oy = canvas_h - 16 - raw_h
    body_canvas[oy:oy + raw_h, ox:ox + target_w] = body_small

    winter_canvas, winter_snow_px = build_winter_layer(body_canvas)
    shadow_canvas = build_shadow_layer(body_canvas)
    glow_canvas = build_glow_layer(body_canvas)

    Image.fromarray(body_canvas, 'RGBA').save(out_dir / 'B144_stone_main.png')
    Image.fromarray(winter_canvas, 'RGBA').save(out_dir / 'B144_stone_main_winter.png')
    Image.fromarray(shadow_canvas, 'RGBA').save(out_dir / 'B144_stone_main_shadow.png')
    Image.fromarray(glow_canvas, 'RGBA').save(out_dir / 'B144_stone_main_glow.png')

    meta = {
        'id': 'B144',
        'name': '石头楼群·主楼',
        'canvas_px': [canvas_w, canvas_h],
        'building_px': [target_w, raw_h],
        'tile_size_px': 16,
        'grid_tiles': [canvas_w // 16, canvas_h // 16],
        'origin_offset_px': [ox, oy],
        'baseline_y_px': canvas_h - 16,
        'glow_pixels': int((glow_canvas[:, :, 3] > 0).sum()),
        'winter_snow_pixels': int(winter_snow_px),
        'opaque_pixels': int((body_canvas[:, :, 3] == 255).sum()),
    }
    (out_dir / 'B144_stone_main.meta.json').write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding='utf-8')
    print(json.dumps(meta, ensure_ascii=False))


if __name__ == '__main__':
    main()
