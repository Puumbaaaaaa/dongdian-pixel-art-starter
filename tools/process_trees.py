"""Slice 4-tree sprite sheet on #FF00FF magenta into 4 crisp 1x1 game sprites + winter snow variants."""
import json
import sys
from pathlib import Path
from PIL import Image
import numpy as np
from process_b144_sprite import remove_magenta_bg, crisp_downsample


def make_winter_tree(rgba: np.ndarray, is_evergreen: bool) -> np.ndarray:
    """Create snow-dusted winter tree variant (preserves exact silhouette, size & anchor)."""
    h, w, _ = rgba.shape
    out = rgba.copy()
    opaque = out[:, :, 3] == 255
    r = out[:, :, 0].astype(np.float32)
    g = out[:, :, 1].astype(np.float32)
    b = out[:, :, 2].astype(np.float32)

    # Shift foliage cooler and frost-dusted
    is_leaf = opaque & (g > r - 4) & (g > b - 6) & (g > 45)
    if is_evergreen:
        out[is_leaf, 0] = np.clip(r[is_leaf] * 0.85 + 14, 0, 255).astype(np.uint8)
        out[is_leaf, 1] = np.clip(g[is_leaf] * 0.92 + 16, 0, 255).astype(np.uint8)
        out[is_leaf, 2] = np.clip(b[is_leaf] * 1.05 + 24, 0, 255).astype(np.uint8)
    else:
        # Frost-covered late-winter silver-ochre branches & snow caps
        luma = 0.299 * r + 0.587 * g + 0.114 * b
        out[is_leaf, 0] = np.clip(luma[is_leaf] * 0.72 + 78, 0, 255).astype(np.uint8)
        out[is_leaf, 1] = np.clip(luma[is_leaf] * 0.76 + 84, 0, 255).astype(np.uint8)
        out[is_leaf, 2] = np.clip(luma[is_leaf] * 0.84 + 94, 0, 255).astype(np.uint8)

    # Add crisp snow caps along upward-facing opaque foliage edges (3px thick)
    for y in range(1, h - 10):
        for x in range(w):
            if is_leaf[y, x] and not opaque[y - 1, x]:
                out[y, x] = [242, 248, 255, 255]
                if y + 1 < h and is_leaf[y + 1, x]:
                    out[y + 1, x] = [214, 228, 244, 255]
                if y + 2 < h and is_leaf[y + 2, x] and ((x + y) & 1) == 0:
                    out[y + 2, x] = [184, 204, 226, 255]
    return out


def main():
    raw_path = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)

    rgba = np.array(Image.open(raw_path).convert('RGBA'))
    cut = remove_magenta_bg(rgba)
    opaque = cut[:, :, 3] == 255
    col_has = opaque.any(axis=0)

    # Find horizontal spans for each of the 4 trees
    spans = []
    in_span = False
    start = 0
    for x, has in enumerate(col_has):
        if has and not in_span:
            start = x
            in_span = True
        elif not has and in_span:
            if x - start > 40:
                spans.append((start, x))
            in_span = False
    if in_span and len(col_has) - start > 40:
        spans.append((start, len(col_has)))

    specs = [
        ('tree_elm', 92, False),
        ('tree_willow', 76, False),
        ('tree_poplar', 86, False),
        ('tree_pine', 88, True),
    ]
    meta = {}
    for (name, target_h, is_evergreen), (x0, x1) in zip(specs, spans):
        sub = cut[:, x0:x1]
        ys, xs = np.where(sub[:, :, 3] == 255)
        crop = sub[int(ys.min()):int(ys.max()) + 1, int(xs.min()):int(xs.max()) + 1]
        ch, cw = crop.shape[:2]
        target_w = max(32, int(round(target_h * (cw / ch))))
        # Make even width for clean bottom-center trunk anchor
        if target_w & 1:
            target_w += 1
        sprite = crisp_downsample(crop, target_w, target_h)
        winter = make_winter_tree(sprite, is_evergreen)

        # Compute trunk foot anchor (median X of bottom 4 rows of opaque pixels)
        bot_ys, bot_xs = np.where(sprite[max(0, target_h - 4):, :, 3] == 255)
        ax = int(round(float(np.median(bot_xs)))) if len(bot_xs) else target_w // 2
        ay = target_h - 2

        Image.fromarray(sprite, 'RGBA').save(out_dir / f'{name}.png')
        Image.fromarray(winter, 'RGBA').save(out_dir / f'{name}_winter.png')
        meta[name] = {'w': target_w, 'h': target_h, 'ax': ax, 'ay': ay}

    (out_dir / 'trees.meta.json').write_text(json.dumps(meta, indent=2), encoding='utf-8')
    print(json.dumps(meta))


if __name__ == '__main__':
    main()
