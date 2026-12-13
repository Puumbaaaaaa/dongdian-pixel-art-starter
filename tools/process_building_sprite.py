"""Reusable 4-layer pixel building & garden sprite processor for dongdian-v2.
Converts any magenta-keyed (#FF00FF) raw pixel-art sprite into exact 16px-aligned 1x1 game assets:
  - <name>.png         (crisp hard-edge body, alpha in {0, 255})
  - <name>_winter.png  (snow-blanketed roofs, eaves, steps & frosted shrubs)
  - <name>_shadow.png  (Eastward cool indigo-violet southeast cast shadow)
  - <name>_glow.png    (clean warm backlit window panes for dusk/night, for buildings)
"""
import json
import sys
from collections import deque
from pathlib import Path
from PIL import Image
import numpy as np
from process_b144_sprite import remove_magenta_bg, crisp_downsample, build_shadow_layer


def build_generic_winter(body: np.ndarray, roof_ratio: float = 0.45) -> tuple[np.ndarray, int]:
    """Snow-blanketed winter transform for buildings & pavilions."""
    h, w, _ = body.shape
    out = body.copy()
    opaque = out[:, :, 3] == 255
    r = out[:, :, 0].astype(np.float32)
    g = out[:, :, 1].astype(np.float32)
    b = out[:, :, 2].astype(np.float32)
    luma = 0.299 * r + 0.587 * g + 0.114 * b

    # Cool crisp winter tonal shift
    out[opaque, 0] = np.clip(r[opaque] * 0.92 + 12, 0, 255).astype(np.uint8)
    out[opaque, 1] = np.clip(g[opaque] * 0.95 + 16, 0, 255).astype(np.uint8)
    out[opaque, 2] = np.clip(b[opaque] * 1.04 + 24, 0, 255).astype(np.uint8)

    snow_px = 0
    roof_cut = int(h * roof_ratio)
    y_idx = np.arange(h)[:, None]

    # Frost-dust green bushes/shrubs anywhere on the sprite
    is_green = opaque & (g > r + 5) & (g > b + 5) & (y_idx > int(h * 0.45))
    out[is_green, 0] = np.clip(r[is_green] * 0.68 + 46, 0, 255).astype(np.uint8)
    out[is_green, 1] = np.clip(g[is_green] * 0.74 + 54, 0, 255).astype(np.uint8)
    out[is_green, 2] = np.clip(b[is_green] * 0.86 + 70, 0, 255).astype(np.uint8)
    for y in range(2, h - 2):
        for x in range(1, w - 1):
            if is_green[y, x] and not is_green[y - 1, x]:
                out[y, x] = [242, 248, 255, 255]
                snow_px += 1
                if y + 1 < h and is_green[y + 1, x]:
                    out[y + 1, x] = [214, 228, 244, 255]
                    snow_px += 1

    # Blanket upward-facing roof planes & top edges with layered winter snow
    for y in range(1, roof_cut):
        for x in range(1, w - 1):
            if not opaque[y, x]:
                continue
            # Keep red flags / cinnabar accents vibrant
            if r[y, x] > 145 and g[y, x] < 72 and b[y, x] < 72:
                continue
            top_edge = (not opaque[y - 1, x]) or (y > 1 and not opaque[y - 2, x])
            if top_edge:
                out[y, x] = [245, 250, 255, 255]
                snow_px += 1
            elif luma[y, x] > 74:
                t = 0.68 if ((x + y * 2) % 5) != 0 else 0.44
                out[y, x, 0] = int(out[y, x, 0] * (1 - t) + 236 * t)
                out[y, x, 1] = int(out[y, x, 1] * (1 - t) + 244 * t)
                out[y, x, 2] = int(out[y, x, 2] * (1 - t) + 252 * t)
                snow_px += 1

    # Dust sunlit upper ledge/stair highlights in lower facade
    for y in range(roof_cut, h - 2):
        for x in range(2, w - 2):
            if opaque[y, x] and luma[y, x] > 148 and abs(r[y, x] - b[y, x]) < 32 and (y % 4 == 0):
                t = 0.45
                out[y, x, 0] = int(out[y, x, 0] * (1 - t) + 238 * t)
                out[y, x, 1] = int(out[y, x, 1] * (1 - t) + 246 * t)
                out[y, x, 2] = int(out[y, x, 2] * (1 - t) + 254 * t)
                snow_px += 1

    return out, snow_px


def build_auto_window_glow(body: np.ndarray, mode: str = 'stone') -> np.ndarray:
    """Detect rectangular glass window openings via connected components and render clean warm backlit panes."""
    h, w, _ = body.shape
    glow = np.zeros((h, w, 4), dtype=np.uint8)
    opaque = body[:, :, 3] == 255
    r = body[:, :, 0].astype(np.int32)
    g = body[:, :, 1].astype(np.int32)
    b = body[:, :, 2].astype(np.int32)
    luma = 0.299 * r + 0.587 * g + 0.114 * b

    y_idx = np.arange(h)[:, None]
    x_idx = np.arange(w)[None, :]

    if mode == 'modern_glass':
        # Teach 2: blue-teal glass windows & central blue glass atrium (b > r + 8, moderate-dark luma)
        band = opaque & (y_idx >= int(h * 0.28)) & (y_idx <= int(h * 0.84)) & (x_idx >= int(w * 0.05)) & (x_idx <= int(w * 0.95))
        cand = band & (((b > r + 10) & (luma < 155)) | ((luma >= 32) & (luma <= 82) & (b >= r - 4)))
        min_area, max_area, max_w, max_h = 18, 2200, 96, 80
    else:
        # Heritage stone wing: dark recessed windows inside facade band
        band = opaque & (y_idx >= int(h * 0.40)) & (y_idx <= int(h * 0.80)) & (x_idx >= int(w * 0.07)) & (x_idx <= int(w * 0.93))
        cand = band & (luma >= 26) & (luma <= 84) & (g <= r + 5)
        min_area, max_area, max_w, max_h = 20, 480, 24, 36

    vis = np.zeros((h, w), dtype=bool)
    win_idx = 0
    for sy in range(h):
        for sx in range(w):
            if not cand[sy, sx] or vis[sy, sx]:
                continue
            q = deque([(sy, sx)])
            vis[sy, sx] = True
            pts = []
            mn_x = mx_x = sx
            mn_y = mx_y = sy
            while q:
                cy, cx = q.popleft()
                pts.append((cy, cx))
                if cx < mn_x: mn_x = cx
                if cx > mx_x: mx_x = cx
                if cy < mn_y: mn_y = cy
                if cy > mx_y: mx_y = cy
                for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and not vis[ny, nx] and cand[ny, nx]:
                        vis[ny, nx] = True
                        q.append((ny, nx))
            bw = mx_x - mn_x + 1
            bh = mx_y - mn_y + 1
            area = len(pts)
            if min_area <= area <= max_area and 4 <= bw <= max_w and 5 <= bh <= max_h:
                win_idx += 1
                is_atrium = (area > 450)
                if not is_atrium and (win_idx % 5) == 0:
                    continue
                is_gold = (win_idx % 3) != 0 or is_atrium
                span_y = max(1, bh)
                for py, px in pts:
                    t = (py - mn_y) / span_y
                    # Keep subtle grid mullions for large glass atrium
                    if is_atrium and ((px - mn_x) % 8 == 0 or (py - mn_y) % 8 == 0):
                        glow[py, px] = [148, 108, 62, 110]
                    else:
                        pg = int((242 if is_gold else 218) - t * 36)
                        pb = int((174 if is_gold else 128) - t * 48)
                        glow[py, px] = [255, pg, pb, 224 if not is_atrium else 188]
                # Soft 2px warm sill spill below each window
                for px in range(mn_x, mx_x + 1):
                    for dy in (1, 2):
                        if mx_y + dy < h and glow[mx_y + dy, px, 3] < 96:
                            glow[mx_y + dy, px] = [255, 192, 92, 96]

    return glow


def process_single(raw_path: Path, out_dir: Path, name: str, target_w: int, glow_mode: str = 'stone', roof_ratio: float = 0.45):
    out_dir.mkdir(parents=True, exist_ok=True)
    rgba = np.array(Image.open(raw_path).convert('RGBA'))
    cut = remove_magenta_bg(rgba)
    ys, xs = np.where(cut[:, :, 3] == 255)
    crop = cut[int(ys.min()):int(ys.max()) + 1, int(xs.min()):int(xs.max()) + 1]
    ch, cw = crop.shape[:2]

    raw_h = int(round(target_w * (ch / cw)))
    canvas_w = ((target_w + 15) // 16) * 16 + 32
    canvas_h = ((raw_h + 15) // 16) * 16 + 16
    ox = (canvas_w - target_w) // 2
    oy = canvas_h - 16 - raw_h

    small = crisp_downsample(crop, target_w, raw_h)
    body = np.zeros((canvas_h, canvas_w, 4), dtype=np.uint8)
    body[oy:oy + raw_h, ox:ox + target_w] = small

    winter, winter_snow_px = build_generic_winter(body, roof_ratio=roof_ratio)
    shadow = build_shadow_layer(body)
    Image.fromarray(body, 'RGBA').save(out_dir / f'{name}.png')
    Image.fromarray(winter, 'RGBA').save(out_dir / f'{name}_winter.png')
    Image.fromarray(shadow, 'RGBA').save(out_dir / f'{name}_shadow.png')

    glow_px = 0
    if glow_mode != 'none':
        glow = build_auto_window_glow(body, mode=glow_mode)
        Image.fromarray(glow, 'RGBA').save(out_dir / f'{name}_glow.png')
        glow_px = int((glow[:, :, 3] > 0).sum())

    meta = {
        'name': name,
        'canvas_px': [canvas_w, canvas_h],
        'building_px': [target_w, raw_h],
        'origin_offset_px': [ox, oy],
        'baseline_y_px': canvas_h - 16,
        'glow_pixels': glow_px,
        'winter_snow_pixels': int(winter_snow_px),
    }
    (out_dir / f'{name}.meta.json').write_text(json.dumps(meta, indent=2), encoding='utf-8')
    print(json.dumps(meta))


def process_pair(raw_path: Path, out_dir: Path, left_spec: tuple, right_spec: tuple):
    """Split a 2-prop horizontal sprite sheet on magenta into two crisp sprites (+ winter variants)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    rgba = np.array(Image.open(raw_path).convert('RGBA'))
    cut = remove_magenta_bg(rgba)
    col_has = (cut[:, :, 3] == 255).any(axis=0)
    spans = []
    in_s, s0 = False, 0
    for x, has in enumerate(col_has):
        if has and not in_s:
            s0, in_s = x, True
        elif not has and in_s:
            if x - s0 > 40:
                spans.append((s0, x))
            in_s = False
    if in_s and len(col_has) - s0 > 40:
        spans.append((s0, len(col_has)))

    for (name, target_w, roof_ratio), (x0, x1) in zip([left_spec, right_spec], spans):
        sub = cut[:, x0:x1]
        ys, xs = np.where(sub[:, :, 3] == 255)
        crop = sub[int(ys.min()):int(ys.max()) + 1, int(xs.min()):int(xs.max()) + 1]
        ch, cw = crop.shape[:2]
        target_h = int(round(target_w * (ch / cw)))
        if target_h & 1:
            target_h += 1
        body = crisp_downsample(crop, target_w, target_h)
        winter, snow_px = build_generic_winter(body, roof_ratio=roof_ratio)
        Image.fromarray(body, 'RGBA').save(out_dir / f'{name}.png')
        Image.fromarray(winter, 'RGBA').save(out_dir / f'{name}_winter.png')
        print(json.dumps({'name': name, 'w': target_w, 'h': target_h, 'winter_snow_pixels': snow_px}))


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'single':
        # python process_building_sprite.py single <raw> <out_dir> <name> <target_w> <glow_mode> <roof_ratio>
        process_single(Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4], int(sys.argv[5]), sys.argv[6], float(sys.argv[7]))
    elif cmd == 'pair':
        # python process_building_sprite.py pair <raw> <out_dir> <name1> <w1> <name2> <w2>
        process_pair(Path(sys.argv[2]), Path(sys.argv[3]), (sys.argv[4], int(sys.argv[5]), 0.55), (sys.argv[6], int(sys.argv[7]), 0.35))
