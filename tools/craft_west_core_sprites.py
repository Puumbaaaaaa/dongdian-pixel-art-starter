#!/usr/bin/env python3
"""Craft 4-layer pixel-art sprites for West Core Campus landmarks:
1. stone_wing_west / stone_wing_east (128x240 = 8x15 tiles):
   Authentic SIDE-FACING (vertical north-south) granite flanking wings matching ortho_west_core_grid2m.png
   and original -1111 native-gardens-study.png! Kitbashed directly from B144_stone_main.png's genuine
   Nano-Banana granite ashlar masonry, roof tile palette, windows & foundation bushes — with north-south
   hipped roof ridges, narrow 3-window south gable elevations, and inner courtyard entrances facing the square.
2. stone_wing (192x160 = 12x10 tiles): Compact front-facing variant retained for reuse.
3. teach2_main (448x240 = 28x15 tiles): Bespoke Chef RPG / Eastward pixel-art Second Teaching Building (B114)
   faithful to 114.jpg (U-wings, blue glass curtain wall atrium, twin rooftop towers & arched steel pergola).
4. xin_pavilion (96x112 = 6x7 tiles): Classical Jiangnan hexagonal pavilion (slate-jade upturned eaves, cinnabar pillars, lantern).
5. xin_bridge (112x64 = 7x4 tiles): Classical arched granite garden bridge with carved balustrades & mossy treads.

Every landmark outputs matching-size layers adhering strictly to the 4-layer contract:
  <name>.png, <name>_winter.png, <name>_shadow.png, <name>_glow.png, <name>.meta.json
"""
import json
import math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "sprites"


def h2(x: int, y: int, seed: int = 0) -> int:
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return (n ^ (n >> 16)) & 0xFFFFFFFF


def add_colored_outline(img: Image.Image, outline_rgba=(42, 42, 56, 255)) -> Image.Image:
    """Crisp 1px indie pixel-art colored outline around opaque silhouette."""
    arr = np.array(img)
    alpha = arr[:, :, 3] > 128
    h, w = alpha.shape
    padded = np.pad(alpha, 1, mode="constant", constant_values=False)
    neighbors = (
        padded[0:h, 1:w+1] | padded[2:h+2, 1:w+1] |
        padded[1:h+1, 0:w] | padded[1:h+1, 2:w+2]
    )
    edge = neighbors & (~alpha)
    out = arr.copy()
    out[edge] = outline_rgba
    return Image.fromarray(out, "RGBA")


def build_cast_shadow(body: Image.Image, shift_x: int = 12, shift_y: int = 8, baseline_y: int | None = None) -> Image.Image:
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


def apply_winter_snow(body: Image.Image, roof_mask: np.ndarray, sill_mask: np.ndarray | None = None) -> tuple[Image.Image, int]:
    """Blend crisp sunlit-white / cool ice-blue snow blanket onto roofs, ledges & tops."""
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
            arr[y, x, 0] = r * 0.88 + luma * 0.10
            arr[y, x, 1] = g * 0.90 + luma * 0.09 + 2
            arr[y, x, 2] = min(255, b * 0.92 + luma * 0.08 + 10)

            on_roof = roof_mask[y, x]
            on_sill = sill_mask[y, x] if sill_mask is not None else False
            if on_roof or on_sill:
                n = (h2(x >> 1, y >> 1, 77) & 255) / 255.0
                if on_roof:
                    is_shadow_snow = n < 0.26
                    t = 0.86 if not is_shadow_snow else 0.72
                    sr, sg, sb = (244, 250, 255) if not is_shadow_snow else (206, 224, 244)
                else:
                    t = 0.82
                    sr, sg, sb = (238, 247, 255)
                arr[y, x, 0] = arr[y, x, 0] * (1 - t) + sr * t
                arr[y, x, 1] = arr[y, x, 1] * (1 - t) + sg * t
                arr[y, x, 2] = arr[y, x, 2] * (1 - t) + sb * t
                snow_px += 1

    out = np.clip(arr, 0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGBA"), snow_px


# =========================================================================
# 1. SIDE-FACING VERTICAL STONE WINGS (128x240 = 8x15 tiles, WEST & EAST)
#    Matches ortho_west_core_grid2m.png & native-gardens-study.png U-courtyard!
# =========================================================================
def craft_side_stone_wings():
    """Craft vertical north-south side-facing West & East Stone Wings using B144's real Nano-Banana palette & masonry."""
    b144 = Image.open(OUT_DIR / "B144_stone_main.png").convert("RGBA")
    # Sample authentic 2-story 3-window south gable masonry directly from B144 (x=24..97 = 3 COMPLETE symmetrical windows, ZERO 4th-window sliver!)
    south_wall_crop = b144.crop((24, 88, 97, 193))  # 73 x 105 (3 full intact windows + granite ashlar)
    # Mirror only the clean left tall cypress bush (x=0..15) onto the right base corner!
    bush_patch = south_wall_crop.crop((0, 72, 15, 103)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    south_wall_crop.paste(bush_patch, (73 - 15, 72), bush_patch)

    W, H = 128, 240  # 8 x 15 tiles (16m wide x 30m long!)

    for side in ("west", "east"):
        # side == "west": sits on WEST flank of Central Square -> courtyard inner entrance & steps face EAST (right side)!
        # side == "east": sits on EAST flank of Central Square -> courtyard inner entrance & steps face WEST (left side)!
        arr = np.zeros((H, W, 4), dtype=np.uint8)
        glow_arr = np.zeros((H, W, 4), dtype=np.uint8)
        roof_mask = np.zeros((H, W), dtype=bool)
        sill_mask = np.zeros((H, W), dtype=bool)

        # Horizontal bounds of the vertical wing body (leaving room on inner courtyard side for entrance steps & porch!)
        # West wing: body x=12..100 (88px wide), courtyard entrance porch projecting slightly east at x=100..118!
        # East wing: body x=28..116 (88px wide), courtyard entrance porch projecting slightly west at x=10..28!
        bx0 = 12 if side == "west" else 28
        bx1 = bx0 + 88  # 88px wide building body
        cx = (bx0 + bx1) // 2

        # --- A. LONG NORTH-SOUTH STEPPED HIPPED CERAMIC-TILE ROOF (y=12..140, 128px deep in 3/4 overhead!) ---
        # Real 西石头楼 & 东石头楼 on ortho_west_core_grid2m.png & native-gardens-study.png have a classic
        # two-section north-south pitched hipped roof (north bay + south bay separated by a crisp parapet/transverse ridge)!
        roof_top = 12
        roof_bot = 138
        mid_seam = 74  # subtle transverse firewall/step separating north & south sections (visible in ortho!)

        for y in range(roof_top, roof_bot + 1):
            # Subtle hipped taper at north end (y=12..24) & overhanging eave flare at south end (y=128..138)
            if y < roof_top + 12:
                inset = int(round((roof_top + 12 - y) * 0.72))
            else:
                inset = 0
            x0 = bx0 - 3 + inset
            x1 = bx1 + 3 - inset
            for x in range(x0, x1 + 1):
                dx = x - cx
                adx = abs(dx)
                half_w = max(1, (x1 - x0) // 2)

                # Central north-south main ridge spine (sunlit pale ridge tiles running vertically down center!)
                is_ridge = adx <= 1 and (roof_top + 10 <= y <= roof_bot - 14)
                # Diagonal hip rafters at north & south corners
                dist_top = y - roof_top
                dist_bot = roof_bot - y
                is_north_hip = dist_top < 16 and abs(adx - int((16 - dist_top) * 2.4)) <= 1
                is_south_hip = dist_bot < 16 and abs(adx - int((16 - dist_bot) * 2.4)) <= 1
                is_mid_firewall = (mid_seam - 2 <= y <= mid_seam + 1)

                # Tile rib pattern: vertical roof slope tiles run horizontally left/right away from the N-S ridge!
                is_tile_course = (adx % 5 == 0)
                is_tile_row = (y % 4 == 0)
                hv = h2(x >> 1, y >> 1, 211)

                if is_mid_firewall:
                    # Raised pale granite firewall parapet dividing north & south roof bays (matches ortho!)
                    col = (192, 184, 170, 255) if y == mid_seam - 2 else (146, 140, 130, 255) if y <= mid_seam else (72, 68, 72, 255)
                elif is_ridge or is_north_hip or is_south_hip:
                    col = (182, 170, 152, 255) if dx <= 0 else (138, 128, 116, 255)
                elif y >= roof_bot - 2:
                    # Dark timber eave underside overhang shadow
                    col = (68, 60, 58, 255) if y < roof_bot else (48, 44, 48, 255)
                elif dist_bot < 15 and adx < int((15 - dist_bot) * 2.5):
                    # South-facing sloped hip apron (matches B144's exact warm grey-tan ceramic roof tiles!)
                    tile_v = (x % 4 == 0)
                    col = (156, 144, 126, 255) if not tile_v else (112, 102, 92, 255)
                    if y % 6 == 0:
                        col = (102, 92, 84, 255)
                else:
                    # West-facing slope (dx < 0) catches warm top-left sunlight; East-facing slope (dx > 0) sits in cool shade!
                    sunlit = dx < 0
                    if sunlit:
                        if is_tile_row:
                            col = (118, 108, 96, 255)
                        elif is_tile_course:
                            col = (170, 158, 138, 255)
                        else:
                            col = (152, 140, 122, 255) if (hv & 3) else (140, 128, 112, 255)
                    else:
                        if is_tile_row:
                            col = (84, 78, 74, 255)
                        elif is_tile_course:
                            col = (126, 118, 108, 255)
                        else:
                            col = (108, 100, 94, 255) if (hv & 3) else (98, 90, 86, 255)
                arr[y, x] = col
                if y < roof_bot - 2:
                    roof_mask[y, x] = True

        # --- B. SIDE COURTYARD ELEVATION DETAIL & PROJECTING ENTRANCE PORTICO (facing INWARD toward Central Square!) ---
        # In 3/4 overhead view, the inner flank shows a crisp projecting stone side portico + 3 steps + twin porch lamps
        # plus subtle recessed stone side wall piers along the courtyard edge so the building clearly "faces" the square!
        if side == "west":
            # East-facing courtyard entrance centered along the inner courtyard flank, projecting east at x=bx1..bx1+16
            px0, px1 = bx1 - 1, bx1 + 15
            py0, py1 = 88, 128
            # Small pitched entrance portico roof overhang
            for y in range(py0 - 10, py0 + 2):
                for x in range(px0, px1 + 1):
                    col = (132, 122, 110, 255) if ((y % 3) != 0) else (92, 84, 78, 255)
                    arr[y, x] = col
                    roof_mask[y, x] = True
            # Stone portico side wall + warm recessed courtyard doorway + 3 granite steps descending EAST onto plaza!
            for y in range(py0 + 2, py1 + 1):
                for x in range(px0, px1 - 4):
                    if py0 + 8 <= y <= py1 - 6 and x >= px0 + 3:
                        # Recessed dark timber double doorway facing east
                        arr[y, x] = (92, 64, 46, 255) if ((y % 4) != 0) else (62, 42, 32, 255)
                        glow_arr[y, x] = (255, 198, 98, 190)
                    else:
                        joint = ((y % 5 == 0) or (x % 6 == 0))
                        arr[y, x] = (90, 92, 98, 255) if joint else (124, 124, 126, 255)
                # 3 stepped granite stairs descending eastward onto the square
                for st in range(3):
                    sx = px1 - 4 + st * 2
                    if sx + 1 < W and py0 + 6 <= y <= py1 - 3:
                        arr[y, sx] = (198, 190, 174, 255)
                        arr[y, sx + 1] = (138, 134, 128, 255)
                        sill_mask[y, sx] = True
            # Side courtyard warm porch globes
            for ly in (py0 + 4, py1 - 2):
                lx = px1 - 5
                arr[ly - 1:ly + 2, lx - 1:lx + 2] = (252, 240, 200, 255)
                for dy in range(-9, 10):
                    for dx in range(-9, 10):
                        dist = math.hypot(dx, dy)
                        if dist <= 9 and 0 <= ly + dy < H and 0 <= lx + dx < W:
                            a = int(215 * max(0.0, 1.0 - dist / 9.0) ** 1.5)
                            if a > glow_arr[ly + dy, lx + dx, 3]:
                                glow_arr[ly + dy, lx + dx] = (255, 206, 108, a)
        else:
            # West-facing courtyard entrance centered along the inner courtyard flank, projecting west at x=bx0-15..bx0+1
            px0, px1 = bx0 - 15, bx0 + 1
            py0, py1 = 88, 128
            for y in range(py0 - 10, py0 + 2):
                for x in range(px0, px1 + 1):
                    col = (158, 146, 128, 255) if ((y % 3) != 0) else (110, 100, 90, 255)
                    arr[y, x] = col
                    roof_mask[y, x] = True
            for y in range(py0 + 2, py1 + 1):
                for x in range(px0 + 5, px1 + 1):
                    if py0 + 8 <= y <= py1 - 6 and x <= px1 - 3:
                        arr[y, x] = (92, 64, 46, 255) if ((y % 4) != 0) else (62, 42, 32, 255)
                        glow_arr[y, x] = (255, 198, 98, 190)
                    else:
                        joint = ((y % 5 == 0) or (x % 6 == 0))
                        arr[y, x] = (98, 98, 104, 255) if joint else (138, 136, 134, 255)
                for st in range(3):
                    sx = px0 + 4 - st * 2
                    if sx - 1 >= 0 and py0 + 6 <= y <= py1 - 3:
                        arr[y, sx] = (206, 198, 182, 255)
                        arr[y, sx - 1] = (144, 140, 134, 255)
                        sill_mask[y, sx] = True
            for ly in (py0 + 4, py1 - 2):
                lx = px0 + 5
                arr[ly - 1:ly + 2, lx - 1:lx + 2] = (252, 240, 200, 255)
                for dy in range(-9, 10):
                    for dx in range(-9, 10):
                        dist = math.hypot(dx, dy)
                        if dist <= 9 and 0 <= ly + dy < H and 0 <= lx + dx < W:
                            a = int(215 * max(0.0, 1.0 - dist / 9.0) ** 1.5)
                            if a > glow_arr[ly + dy, lx + dx, 3]:
                                glow_arr[ly + dy, lx + dx] = (255, 206, 108, a)

        # --- C. NARROW SOUTH GRANITE END ELEVATION (3 authentic B144 2-story windows + ashlar masonry + bushes!) ---
        # Paste the genuine Nano-Banana B144 granite wall crop (84x105) directly beneath the south roof eave (y=134..239)!
        # Resize width 84 -> 88 subtly via NEAREST so it aligns 100% flush with bx0..bx1!
        wall_img = south_wall_crop.resize((88, 98), Image.Resampling.NEAREST)
        base_img = Image.fromarray(arr, "RGBA")
        base_img.paste(wall_img, (bx0, 136), wall_img)

        # Blend crisp dark granite corner quoins down both vertical edges of the south end wall
        d = ImageDraw.Draw(base_img)
        for qy in range(138, 224, 8):
            c_l = (144, 140, 132, 255) if ((qy // 8) % 2 == 0) else (120, 118, 116, 255)
            c_r = (112, 110, 110, 255) if ((qy // 8) % 2 == 0) else (92, 92, 96, 255)
            d.rectangle([bx0, qy, bx0 + 3, qy + 5], fill=c_l)
            d.rectangle([bx1 - 4, qy, bx1 - 1, qy + 5], fill=c_r)
        # Re-stamp crisp overhanging south roof eave lip directly on top of the wall top (y=134..138)
        d.rectangle([bx0 - 3, 134, bx1 + 2, 136], fill=(116, 106, 96, 255))
        d.rectangle([bx0 - 2, 137, bx1 + 1, 138], fill=(56, 52, 58, 255))

        body = add_colored_outline(base_img, (46, 44, 54, 255))
        b_arr = np.array(body)
        opaque = b_arr[:, :, 3] > 128

        # Detect south-wall stone sills, bush tops & dark window panes for matching winter snow & warm night glow!
        for y in range(139, 232):
            for x in range(bx0 + 4, bx1 - 4):
                if not opaque[y, x]:
                    continue
                r, g, b = int(b_arr[y, x, 0]), int(b_arr[y, x, 1]), int(b_arr[y, x, 2])
                if g > r + 10 and g > b + 6 and (y > 0 and int(b_arr[y - 1, x, 1]) <= int(b_arr[y - 1, x, 0]) + 6):
                    sill_mask[y, x] = True
                    if y + 1 < H:
                        sill_mask[y + 1, x] = True
                elif r > 140 and g > 135 and b > 120 and y < 216:
                    if y > 0 and int(b_arr[y - 1, x, 0]) < 110:
                        sill_mask[y, x] = True

        # Backlit warm amber glow in the 3x2 authentic B144 windows on the south end facade
        for y0, y1 in ((144, 170), (182, 206)):
            for y in range(y0, y1):
                for x in range(bx0 + 6, bx1 - 6):
                    if not opaque[y, x]:
                        continue
                    r, g, b = int(b_arr[y, x, 0]), int(b_arr[y, x, 1]), int(b_arr[y, x, 2])
                    if r < 76 and g < 76 and b < 84:
                        patch = b_arr[max(0, y - 1):min(H, y + 2), max(0, x - 1):min(W, x + 2), :3]
                        if patch.mean() < 78:
                            t = (y - y0) / max(1, (y1 - y0))
                            glow_arr[y, x] = (255, int(170 + 68 * t), int(68 + 56 * t), 235)

        winter, snow_px = apply_winter_snow(body, roof_mask, sill_mask)
        shadow = build_cast_shadow(body, shift_x=11, shift_y=7, baseline_y=232)

        glow_sharp = Image.fromarray(glow_arr, "RGBA")
        glow_bloom = glow_sharp.filter(ImageFilter.GaussianBlur(radius=2.2))
        ba = np.array(glow_bloom)
        ba[:, :, 3] = (ba[:, :, 3].astype(np.float32) * 0.55).astype(np.uint8)
        glow_final = Image.alpha_composite(Image.fromarray(ba, "RGBA"), glow_sharp)
        glow_px = int((np.array(glow_final)[:, :, 3] > 25).sum())

        prefix = f"stone_wing_{side}"
        body.save(OUT_DIR / f"{prefix}.png")
        winter.save(OUT_DIR / f"{prefix}_winter.png")
        shadow.save(OUT_DIR / f"{prefix}_shadow.png")
        glow_final.save(OUT_DIR / f"{prefix}_glow.png")
        meta = {
            "id": prefix,
            "name": "石头楼群·西配楼（侧朝广场）" if side == "west" else "石头楼群·东配楼（侧朝广场）",
            "orientation": "vertical_north_south",
            "courtyard_facing": "east" if side == "west" else "west",
            "canvas_px": [W, H],
            "tile_size_px": 16,
            "grid_tiles": [W // 16, H // 16],
            "baseline_y_px": 232,
            "glow_pixels": glow_px,
            "winter_snow_pixels": snow_px,
            "opaque_pixels": int(opaque.sum()),
        }
        (OUT_DIR / f"{prefix}.meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"[{prefix}]", meta)


# =========================================================================
# 2. SECOND TEACHING BUILDING B114 (448x240 = 28x15 tiles)
# =========================================================================
def draw_textured_rect(arr, x0, y0, x1, y1, base_rgb, hi_rgb, sh_rgb, panel_w=12, panel_h=8, seed=1):
    """Fill architectural stone/cladding surface with smooth clustered panel seams & directional shading."""
    h, w, _ = arr.shape
    x0, y0 = max(0, x0), max(0, y0)
    x1, y1 = min(w - 1, x1), min(h - 1, y1)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            bx = (x - x0) // max(1, panel_w or 12)
            by = (y - y0) // max(1, panel_h or 8)
            bh = h2(bx, by, seed) & 7
            r, g, b = base_rgb
            if bh == 0:
                r = int(r * 0.94 + hi_rgb[0] * 0.06)
                g = int(g * 0.94 + hi_rgb[1] * 0.06)
                b = int(b * 0.94 + hi_rgb[2] * 0.06)
            elif bh == 1:
                r = int(r * 0.94 + sh_rgb[0] * 0.06)
                g = int(g * 0.94 + sh_rgb[1] * 0.06)
                b = int(b * 0.94 + sh_rgb[2] * 0.06)

            if panel_h > 0 and (y - y0) % panel_h == 0:
                r, g, b = (int(r * 0.88 + sh_rgb[0] * 0.12), int(g * 0.88 + sh_rgb[1] * 0.12), int(b * 0.88 + sh_rgb[2] * 0.12))
            elif panel_w > 0 and (x - x0) % panel_w == 0:
                r, g, b = (int(r * 0.93 + sh_rgb[0] * 0.07), int(g * 0.93 + sh_rgb[1] * 0.07), int(b * 0.93 + sh_rgb[2] * 0.07))
            if y == y0 + 1 and (y1 - y0) > 6:
                r = int(r * 0.92 + sh_rgb[0] * 0.08)
                g = int(g * 0.92 + sh_rgb[1] * 0.08)
                b = int(b * 0.92 + sh_rgb[2] * 0.08)
            if y == y0 or x == x0:
                r, g, b = hi_rgb
            elif y == y1 or x == x1:
                r, g, b = sh_rgb
            arr[y, x] = (r, g, b, 255)


def draw_glass_window(arr, glow_arr, x0, y0, w_px, h_px, lit=False):
    """Chef RPG / Eastward crisp multi-pane sky-blue reflective window with sill, lintel & diagonal glass sheen."""
    for y in range(y0, y0 + h_px):
        for x in range(x0, x0 + w_px):
            if y == y0:
                arr[y, x] = (54, 60, 78, 255)
            elif x == x0 or x == x0 + w_px - 1:
                arr[y, x] = (46, 54, 72, 255)
            elif y == y0 + h_px - 1:
                arr[y, x] = (232, 224, 210, 255)
            else:
                ix = x - x0 - 1
                iy = y - y0 - 1
                diag = ix + iy
                if iy == 0:
                    col = (36, 62, 92, 255)
                elif diag in (2, 3, 6):
                    col = (146, 206, 232, 255)
                elif iy >= h_px - 4:
                    col = (98, 152, 188, 255)
                else:
                    col = (64, 114, 152, 255)
                if w_px >= 9 and x == x0 + w_px // 2:
                    col = (44, 54, 74, 255)
                arr[y, x] = col

                if lit and col[0] != 44:
                    t = iy / max(1, h_px - 3)
                    glow_arr[y, x] = (255, int(180 + 62 * t), int(76 + 58 * t), 235)
    if y0 + h_px < arr.shape[0]:
        for x in range(x0, x0 + w_px):
            arr[y0 + h_px, x] = (122, 120, 126, 255)


def draw_pixel_hedge(arr, x0, y0, x1, y1, seed=9):
    """Lush pixel-clustered evergreen foundation hedge (Chef RPG style)."""
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if y == y0 and ((x == x0) or (x == x1) or ((h2(x, y, seed) & 3) == 0)):
                continue
            t = (y - y0) / max(1, y1 - y0)
            hv = h2(x >> 1, y >> 1, seed + 3)
            if t < 0.35:
                col = (118, 166, 92, 255) if (hv & 1) else (92, 144, 78, 255)
            elif t < 0.72:
                col = (62, 108, 66, 255) if (hv & 1) else (48, 92, 58, 255)
            else:
                col = (32, 62, 48, 255)
            arr[y, x] = col


def craft_teach2_main():
    """Second Teaching Building (B114): U-shaped warm ivory/stone landmark + blue glass atrium + curved steel roof arch."""
    W, H = 448, 240
    arr = np.zeros((H, W, 4), dtype=np.uint8)
    glow_arr = np.zeros((H, W, 4), dtype=np.uint8)
    roof_mask = np.zeros((H, W), dtype=bool)
    sill_mask = np.zeros((H, W), dtype=bool)

    WALL_BASE = (218, 210, 194)
    WALL_HI   = (240, 234, 218)
    WALL_SH   = (166, 160, 152)
    WING_SH   = (188, 182, 172)
    ROOF_DARK = (88, 92, 104)
    ROOF_HI   = (112, 116, 128)
    ROOF_SH   = (62, 66, 78)
    PARAPET   = (234, 228, 214)

    BASE_Y = 222

    # 1. Recessed central spine
    draw_textured_rect(arr, 108, 42, 340, 74, ROOF_DARK, ROOF_HI, ROOF_SH, panel_w=18, panel_h=10, seed=11)
    roof_mask[42:75, 108:341] = True
    draw_textured_rect(arr, 106, 40, 342, 44, PARAPET, WALL_HI, WALL_SH, 0, 0, 12)
    draw_textured_rect(arr, 106, 72, 342, 76, PARAPET, WALL_HI, WALL_SH, 0, 0, 13)
    roof_mask[40:45, 106:343] = True

    draw_textured_rect(arr, 112, 77, 336, 204, (204, 198, 184), WALL_BASE, (156, 152, 148), panel_w=16, panel_h=12, seed=14)
    for fy in (100, 124, 148, 172):
        draw_textured_rect(arr, 112, fy, 336, fy + 3, (178, 174, 166), WALL_BASE, (132, 130, 130), 0, 0, 15)
        sill_mask[fy:fy+2, 112:337] = True

    for wy in (83, 107, 131, 155):
        for bx in (122, 140, 156, 280, 298, 314):
            lit = ((h2(bx, wy, 42) % 10) < 6)
            draw_glass_window(arr, glow_arr, bx, wy, 12, 14, lit=lit)

    # 2. Central sky-blue glass curtain wall atrium & skylight roof
    for y in range(54, 88):
        for x in range(178, 270):
            is_rib_x = ((x - 178) % 15 == 0)
            is_rib_y = ((y - 54) % 11 == 0)
            if is_rib_x or is_rib_y:
                arr[y, x] = (176, 190, 204, 255)
            else:
                diag = (x - 178) + (y - 54)
                arr[y, x] = (158, 214, 236, 255) if (diag % 26) in (4, 5, 6) else (92, 148, 184, 255)
            roof_mask[y, x] = True
    draw_textured_rect(arr, 176, 52, 272, 55, (188, 196, 206), (222, 230, 238), (112, 124, 140), 0, 0, 20)
    draw_textured_rect(arr, 176, 86, 272, 89, (188, 196, 206), (222, 230, 238), (112, 124, 140), 0, 0, 21)

    for y in range(90, 177):
        for x in range(176, 273):
            rx = x - 176
            ry = y - 90
            if rx % 16 == 0 or rx == 96:
                arr[y, x] = (164, 176, 192, 255) if (rx % 16 == 0) else (92, 104, 124, 255)
            elif ry % 22 in (0, 1):
                arr[y, x] = (182, 192, 206, 255) if (ry % 22 == 0) else (82, 98, 120, 255)
            elif ry % 22 in (2, 3):
                arr[y, x] = (46, 80, 114, 255)
            else:
                diag = rx + ry * 1.25
                if 20 < diag < 34 or 74 < diag < 86 or 126 < diag < 134:
                    arr[y, x] = (166, 220, 244, 255)
                elif 34 <= diag < 44 or 86 <= diag < 94:
                    arr[y, x] = (128, 188, 220, 255)
                else:
                    arr[y, x] = (74, 134, 174, 255)
                floor_idx = ry // 22
                in_floor = (ry % 22) / 22.0
                if floor_idx in (0, 1, 2, 3):
                    glow_alpha = 215 if floor_idx >= 1 else 165
                    glow_arr[y, x] = (255, int(174 + 62 * in_floor), int(74 + 54 * in_floor), glow_alpha)

    # 3. Twin rooftop elevator penthouse towers + iconic curved arched steel pergola
    for tx0 in (148, 272):
        draw_textured_rect(arr, tx0, 22, tx0 + 28, 34, ROOF_DARK, ROOF_HI, ROOF_SH, 10, 6, 31)
        draw_textured_rect(arr, tx0 - 1, 20, tx0 + 29, 23, PARAPET, WALL_HI, WALL_SH, 0, 0, 32)
        draw_textured_rect(arr, tx0 - 1, 33, tx0 + 29, 36, PARAPET, WALL_HI, WALL_SH, 0, 0, 33)
        roof_mask[20:36, tx0 - 1:tx0 + 30] = True
        draw_textured_rect(arr, tx0, 37, tx0 + 28, 56, WALL_BASE, WALL_HI, WALL_SH, 9, 6, 34)
        for vy in (41, 45, 49):
            arr[vy, tx0 + 6:tx0 + 23] = (76, 86, 102, 255)
            arr[vy + 1, tx0 + 6:tx0 + 23] = (150, 156, 166, 255)

    for rx in range(177, 272):
        u = (rx - 224) / 48.0
        arch_y = int(round(14 + 14 * (u * u)))
        for dy in (0, 1, 7, 8):
            yy = arch_y + dy
            arr[yy, rx] = (232, 238, 246, 255) if dy in (0, 7) else (126, 138, 156, 255)
            if dy in (0, 7):
                roof_mask[yy, rx] = True
        if (rx - 177) % 10 == 0:
            for yy in range(arch_y, min(54, arch_y + 24)):
                arr[yy, rx] = (196, 206, 220, 255)
                if rx + 1 < W:
                    arr[yy, rx + 1] = (108, 120, 138, 255)
            for yy in range(54, 62):
                arr[yy, rx + 3] = (54, 92, 122, 255)

    # 4. Grand entrance glass canopy, lobby doors & granite steps
    draw_textured_rect(arr, 170, 176, 278, 183, (142, 188, 214), (192, 228, 244), (68, 96, 124), 18, 0, 41)
    draw_textured_rect(arr, 168, 183, 280, 186, (196, 204, 214), (234, 240, 246), (104, 114, 130), 0, 0, 42)
    roof_mask[176:185, 168:281] = True

    draw_textured_rect(arr, 178, 187, 270, 208, (64, 72, 88), (88, 96, 112), (40, 46, 60), 0, 0, 43)
    for dx0 in (186, 214, 242):
        draw_glass_window(arr, glow_arr, dx0, 190, 20, 18, lit=True)
    for cx0 in (176, 268):
        draw_textured_rect(arr, cx0, 186, cx0 + 6, 210, WALL_BASE, WALL_HI, WALL_SH, 0, 0, 44)

    for step_i in range(5):
        sy = 209 + step_i * 3
        sx0 = 172 - step_i * 2
        sx1 = 276 + step_i * 2
        draw_textured_rect(arr, sx0, sy, sx1, sy + 2, (212, 204, 190), (238, 232, 218), (144, 138, 132), 20, 0, 45 + step_i)
        sill_mask[sy, sx0:sx1 + 1] = True
    draw_textured_rect(arr, 160, 204, 168, 224, WALL_BASE, WALL_HI, WALL_SH, 0, 0, 48)
    draw_textured_rect(arr, 280, 204, 288, 224, WALL_BASE, WALL_HI, WALL_SH, 0, 0, 49)

    # 5. Projecting left & right forward 5-story wings (with richer warm cornice shadows & stone weathering!)
    for side, wx0 in (("L", 18), ("R", 334)):
        wx1 = wx0 + 96
        draw_textured_rect(arr, wx0 + 2, 56, wx1 - 2, 102, ROOF_DARK, ROOF_HI, ROOF_SH, 18, 10, 50)
        roof_mask[54:105, wx0:wx1 + 1] = True
        draw_textured_rect(arr, wx0, 52, wx1, 56, PARAPET, WALL_HI, WALL_SH, 0, 0, 51)
        draw_textured_rect(arr, wx0, 101, wx1, 105, PARAPET, WALL_HI, WALL_SH, 0, 0, 52)
        draw_textured_rect(arr, wx0, 52, wx0 + 4, 105, PARAPET, WALL_HI, WALL_SH, 0, 0, 53)
        draw_textured_rect(arr, wx1 - 4, 52, wx1, 105, PARAPET, WALL_HI, WALL_SH, 0, 0, 54)

        hx = wx0 + 18 if side == "L" else wx0 + 54
        draw_textured_rect(arr, hx, 68, hx + 22, 82, (158, 164, 174), (196, 202, 212), (96, 104, 118), 7, 5, 55)
        draw_textured_rect(arr, hx + 30 if side == "L" else wx0 + 20, 74, (hx + 44) if side == "L" else (wx0 + 34), 86,
                           (138, 144, 156), (178, 186, 198), (82, 90, 104), 5, 4, 56)

        draw_textured_rect(arr, wx0, 106, wx1, 220, WALL_BASE, WALL_HI, WALL_SH, 16, 12, 60)
        # Warm architectural shadow directly underneath roof cornice parapet
        for dy_sh in range(106, 110):
            f = 0.84 + 0.04 * (dy_sh - 106)
            arr[dy_sh, wx0 + 4:wx1 - 3, 0] = (arr[dy_sh, wx0 + 4:wx1 - 3, 0] * f).astype(np.uint8)
            arr[dy_sh, wx0 + 4:wx1 - 3, 1] = (arr[dy_sh, wx0 + 4:wx1 - 3, 1] * f).astype(np.uint8)
            arr[dy_sh, wx0 + 4:wx1 - 3, 2] = (arr[dy_sh, wx0 + 4:wx1 - 3, 2] * (f + 0.03)).astype(np.uint8)

        draw_textured_rect(arr, wx0, 106, wx0 + 6, 220, WALL_HI, (248, 242, 230), WALL_SH, 0, 0, 61)
        draw_textured_rect(arr, wx1 - 6, 106, wx1, 220, WING_SH, WALL_BASE, (134, 130, 128), 0, 0, 62)
        draw_textured_rect(arr, wx0, 204, wx1, 220, (120, 122, 130), (150, 152, 160), (78, 80, 90), 14, 7, 63)

        for wy in (112, 134, 156, 178):
            draw_textured_rect(arr, wx0 + 6, wy + 16, wx1 - 6, wy + 19, (186, 180, 168), WALL_HI, (136, 132, 130), 0, 0, 64)
            sill_mask[wy + 16:wy + 18, wx0 + 6:wx1 - 5] = True
            for c_i in range(4):
                win_x = wx0 + 11 + c_i * 19
                lit = ((h2(win_x, wy, 99) % 10) < 6)
                draw_glass_window(arr, glow_arr, win_x, wy, 14, 15, lit=lit)

        draw_pixel_hedge(arr, wx0 + 4, 211, wx0 + 38, 222, seed=71 if side == "L" else 72)
        draw_pixel_hedge(arr, wx1 - 38, 211, wx1 - 4, 222, seed=73 if side == "L" else 74)
        sill_mask[211:214, wx0 + 4:wx0 + 39] = True
        sill_mask[211:214, wx1 - 38:wx1 - 3] = True

    draw_pixel_hedge(arr, 118, 198, 158, 210, seed=75)
    draw_pixel_hedge(arr, 290, 198, 330, 210, seed=76)
    sill_mask[198:201, 118:159] = True
    sill_mask[198:201, 290:331] = True

    for y in range(77, 206):
        for dx in range(1, 12):
            x = 114 + dx
            if arr[y, x, 3] > 128:
                f = 0.76 + 0.02 * dx
                arr[y, x, 0] = int(arr[y, x, 0] * f * 0.94)
                arr[y, x, 1] = int(arr[y, x, 1] * f * 0.96)
                arr[y, x, 2] = int(min(255, arr[y, x, 2] * f * 1.04))

    body = add_colored_outline(Image.fromarray(arr, "RGBA"), (64, 68, 86, 255))
    winter, snow_px = apply_winter_snow(body, roof_mask, sill_mask)
    shadow = build_cast_shadow(body, shift_x=14, shift_y=9, baseline_y=BASE_Y)

    glow_sharp = Image.fromarray(glow_arr, "RGBA")
    glow_bloom = glow_sharp.filter(ImageFilter.GaussianBlur(radius=2.6))
    ba = np.array(glow_bloom)
    ba[:, :, 3] = (ba[:, :, 3].astype(np.float32) * 0.62).astype(np.uint8)
    glow_final = Image.alpha_composite(Image.fromarray(ba, "RGBA"), glow_sharp)
    glow_px = int((np.array(glow_final)[:, :, 3] > 25).sum())

    body.save(OUT_DIR / "teach2_main.png")
    winter.save(OUT_DIR / "teach2_main_winter.png")
    shadow.save(OUT_DIR / "teach2_main_shadow.png")
    glow_final.save(OUT_DIR / "teach2_main_glow.png")
    meta = {
        "id": "B114",
        "name": "第二教学楼",
        "canvas_px": [W, H],
        "tile_size_px": 16,
        "grid_tiles": [W // 16, H // 16],
        "baseline_y_px": BASE_Y,
        "glow_pixels": glow_px,
        "winter_snow_pixels": snow_px,
        "opaque_pixels": int((np.array(body)[:, :, 3] > 128).sum()),
    }
    (OUT_DIR / "teach2_main.meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    print("[teach2_main]", meta)


# =========================================================================
# 3. XIN GARDEN PAVILION (96x112 = 6x7 tiles)
# =========================================================================
def craft_xin_pavilion():
    W, H = 96, 112
    arr = np.zeros((H, W, 4), dtype=np.uint8)
    glow_arr = np.zeros((H, W, 4), dtype=np.uint8)
    roof_mask = np.zeros((H, W), dtype=bool)
    sill_mask = np.zeros((H, W), dtype=bool)
    cx = W // 2

    for y in range(84, 102):
        if y < 90:
            half = int(28 + (y - 84) * 1.4)
            col_top = (224, 218, 204, 255) if (y % 2 == 0) else (208, 200, 186, 255)
            for x in range(cx - half, cx + half + 1):
                arr[y, x] = col_top
                sill_mask[y, x] = True
        else:
            half = int(36 - max(0, y - 96) * 1.2)
            for x in range(cx - half, cx + half + 1):
                joint = ((x - cx) % 9 == 0)
                if y == 90:
                    arr[y, x] = (238, 232, 218, 255)
                elif y >= 99:
                    arr[y, x] = (104, 104, 114, 255)
                else:
                    arr[y, x] = (140, 138, 136, 255) if joint else (178, 174, 166, 255)
    for st in range(3):
        sy = 96 + st * 3
        draw_textured_rect(arr, cx - 10 - st, sy, cx + 10 + st, sy + 2, (206, 198, 184), (234, 228, 214), (138, 134, 128), 8, 0, 81)

    for y in range(56, 88):
        for x in range(cx - 26, cx + 27):
            t = (y - 56) / 32.0
            dist_l = math.hypot(x - cx, y - 68)
            warm = max(0.0, 1.0 - dist_l / 18.0) * 0.35
            arr[y, x] = (
                int(28 + 18 * t + 110 * warm),
                int(40 + 22 * t + 72 * warm),
                int(56 + 20 * t + 14 * warm),
                255,
            )
    for x in range(cx - 26, cx + 27):
        arr[57, x] = (176, 62, 48, 255) if ((x - cx) % 4 != 0) else (228, 178, 86, 255)
        arr[58, x] = (64, 114, 108, 255) if ((x - cx) % 4 != 0) else (218, 152, 68, 255)

    for rx0, rx1 in ((cx - 26, cx - 10), (cx + 10, cx + 26)):
        draw_textured_rect(arr, rx0, 75, rx1, 77, (176, 94, 62), (210, 124, 84), (108, 50, 36), 0, 0, 82)
        draw_textured_rect(arr, rx0, 82, rx1, 86, (150, 74, 48), (186, 100, 66), (92, 40, 28), 6, 0, 83)
        for bx in range(rx0 + 2, rx1, 4):
            arr[78:82, bx] = (146, 72, 46, 255)

    for px in (cx - 26, cx - 11, cx + 9, cx + 24):
        for y in range(54, 89):
            arr[y, px] = (218, 92, 68, 255)
            arr[y, px + 1] = (176, 56, 44, 255)
            arr[y, px + 2] = (112, 34, 34, 255)
        arr[87:90, px - 1:px + 4] = (216, 208, 194, 255)

    arr[56:64, cx] = (92, 64, 44, 255)
    for y in range(63, 73):
        hw = 3 if 65 <= y <= 70 else 2
        for x in range(cx - hw, cx + hw + 1):
            if y in (63, 72):
                arr[y, x] = (146, 52, 38, 255)
            else:
                arr[y, x] = (255, 224, 140, 255) if abs(x - cx) <= 1 else (240, 154, 64, 255)
    arr[73:76, cx] = (198, 56, 44, 255)

    for y in range(52, 98):
        for x in range(cx - 28, cx + 29):
            dist = math.hypot((x - cx) * 0.9, (y - 68) * 1.05)
            if dist < 27:
                f = (1.0 - dist / 27.0) ** 1.4
                glow_arr[y, x] = (255, int(172 + 74 * f), int(64 + 80 * f), int(245 * f))

    def draw_roof_tier(y_top, y_bot, w_top, w_bot, flare_px):
        for y in range(y_top, y_bot + 1):
            t = (y - y_top) / max(1, y_bot - y_top)
            half = int(round(w_top + (w_bot - w_top) * (t ** 1.35)))
            eave_lift = int(round(flare_px * max(0.0, (t - 0.72) / 0.28)))
            for x in range(cx - half, cx + half + 1):
                dx = x - cx
                adx = abs(dx)
                yy = y - (int(round((adx / max(1, half)) ** 3 * eave_lift)) if half > 6 else 0)
                if yy < 0 or yy >= H:
                    continue
                rib_spacing = max(3, int(3 + t * 2.2))
                is_rib = (adx % rib_spacing == 0)
                is_course = ((y - y_top) % 4 == 0)
                sunlit = dx < 0
                if abs(adx - half) <= 1:
                    col = (204, 214, 210, 255) if sunlit else (126, 150, 154, 255)
                elif abs(adx - int(half * 0.42)) <= 0:
                    col = (182, 198, 196, 255)
                elif y == y_bot:
                    col = (212, 196, 148, 255) if ((x & 1) == 0) else (48, 68, 74, 255)
                elif is_rib:
                    col = (108, 144, 146, 255) if sunlit else (72, 102, 108, 255)
                elif is_course:
                    col = (44, 68, 76, 255)
                else:
                    col = (72, 106, 112, 255) if sunlit else (52, 82, 90, 255)
                arr[yy, x] = col
                roof_mask[yy, x] = True

    draw_roof_tier(36, 60, 14, 41, flare_px=5)
    draw_textured_rect(arr, cx - 16, 33, cx + 16, 37, (162, 54, 44), (204, 88, 62), (96, 30, 28), 4, 0, 84)
    draw_roof_tier(16, 35, 3, 24, flare_px=4)

    for y, hw, col in [
        (16, 3, (192, 142, 48, 255)), (15, 2, (238, 192, 74, 255)), (14, 2, (255, 224, 112, 255)),
        (13, 1, (255, 236, 148, 255)), (12, 1, (238, 192, 74, 255)), (11, 0, (255, 242, 172, 255)),
        (10, 0, (238, 192, 74, 255)),
    ]:
        arr[y, cx - hw:cx + hw + 1] = col

    body = add_colored_outline(Image.fromarray(arr, "RGBA"), (42, 54, 66, 255))
    winter, snow_px = apply_winter_snow(body, roof_mask, sill_mask)
    shadow = build_cast_shadow(body, shift_x=10, shift_y=7, baseline_y=102)
    glow_final = Image.fromarray(glow_arr, "RGBA")
    glow_px = int((glow_arr[:, :, 3] > 25).sum())

    body.save(OUT_DIR / "xin_pavilion.png")
    winter.save(OUT_DIR / "xin_pavilion_winter.png")
    shadow.save(OUT_DIR / "xin_pavilion_shadow.png")
    glow_final.save(OUT_DIR / "xin_pavilion_glow.png")
    meta = {
        "id": "xin_pavilion",
        "name": "芯园·八角水榭亭",
        "canvas_px": [W, H],
        "tile_size_px": 16,
        "grid_tiles": [W // 16, H // 16],
        "baseline_y_px": 102,
        "glow_pixels": glow_px,
        "winter_snow_pixels": snow_px,
        "opaque_pixels": int((np.array(body)[:, :, 3] > 128).sum()),
    }
    (OUT_DIR / "xin_pavilion.meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    print("[xin_pavilion]", meta)


# =========================================================================
# 4. XIN GARDEN ARCHED STONE BRIDGE (112x64 = 7x4 tiles)
# =========================================================================
def craft_xin_bridge():
    W, H = 112, 64
    arr = np.zeros((H, W, 4), dtype=np.uint8)
    roof_mask = np.zeros((H, W), dtype=bool)
    sill_mask = np.zeros((H, W), dtype=bool)
    cx = W // 2

    for x in range(6, 106):
        u = (x - cx) / 50.0
        arch_lift = int(round(9.5 * (1.0 - u * u)))

        ny0, ny1 = 19 - arch_lift, 27 - arch_lift
        for y in range(ny0, ny1 + 1):
            if y == ny0:
                arr[y, x] = (242, 236, 222, 255)
                roof_mask[y, x] = True
            elif y == ny0 + 1:
                arr[y, x] = (196, 190, 178, 255)
            elif ((x - 6) % 10 in (0, 1)) or y == ny1:
                arr[y, x] = (164, 158, 150, 255)
            else:
                arr[y, x] = (128, 128, 134, 255)

        dy0, dy1 = 28 - arch_lift, 44 - arch_lift
        step_idx = abs(x - cx) // 6
        for y in range(dy0, dy1 + 1):
            is_step_edge = ((abs(x - cx) % 6) == 0)
            hv = h2(x, y, 105)
            if is_step_edge:
                col = (132, 128, 126, 255)
            elif (hv & 31) == 0 and (y <= dy0 + 2 or y >= dy1 - 2):
                col = (108, 140, 92, 255)
            elif (step_idx & 1) == 0:
                col = (224, 218, 204, 255) if (hv & 3) else (210, 204, 190, 255)
            else:
                col = (212, 206, 192, 255) if (hv & 3) else (196, 190, 178, 255)
            arr[y, x] = col
            # Keep snow dusting subtle along bridge deck outer edges so steps remain crisp in winter!
            if (y <= dy0 + 2 or y >= dy1 - 2) and (hv & 3) == 0:
                sill_mask[y, x] = True

        sy0, sy1 = 38 - arch_lift, 48 - arch_lift
        for y in range(sy0, sy1 + 1):
            if y == sy0:
                arr[y, x] = (246, 240, 226, 255)
                roof_mask[y, x] = True
            elif y == sy0 + 1:
                arr[y, x] = (204, 198, 186, 255)
            elif y == sy1:
                arr[y, x] = (112, 110, 118, 255)
            elif (x - 6) % 10 in (0, 1):
                arr[y, x] = (220, 214, 200, 255) if ((x - 6) % 10 == 0) else (142, 138, 136, 255)
            elif y in (sy0 + 4, sy0 + 5):
                arr[y, x] = (164, 158, 152, 255)
            else:
                arr[y, x] = (188, 182, 174, 255)

        arch_opening_y = int(round(61 - 16.0 * max(0.0, 1.0 - (u / 0.68) ** 2)))
        wall_bot = 60
        for y in range(sy1 + 1, wall_bot + 1):
            if abs(u) < 0.68 and y >= arch_opening_y:
                if y <= arch_opening_y + 2:
                    arr[y, x] = (40, 52, 66, 210)
                continue
            dist_to_arch = arch_opening_y - y if abs(u) < 0.72 else 99
            if 0 < dist_to_arch <= 4:
                col = (216, 210, 198, 255) if (((x // 4) & 1) == 0) else (164, 158, 152, 255)
            else:
                joint = ((y % 4 == 0) or ((x + (y // 4) * 5) % 9 == 0))
                col = (112, 112, 120, 255) if joint else (158, 154, 148, 255)
                if y >= 56:
                    col = (84, 108, 92, 255) if ((h2(x, y, 109) & 1) == 0) else (106, 122, 108, 255)
            arr[y, x] = col

    for px in (8, 32, 56, 80, 103):
        u = (px - cx) / 50.0
        arch_lift = int(round(9.5 * (1.0 - u * u)))
        for base_y in (19 - arch_lift, 38 - arch_lift):
            draw_textured_rect(arr, px - 2, base_y - 4, px + 2, base_y + 1, (226, 220, 206), (248, 244, 232), (132, 128, 128), 0, 0, 110)
            arr[base_y - 5, px - 1:px + 2] = (248, 244, 232, 255)
            roof_mask[base_y - 5:base_y - 3, px - 2:px + 3] = True

    body = add_colored_outline(Image.fromarray(arr, "RGBA"), (58, 64, 78, 255))
    winter, snow_px = apply_winter_snow(body, roof_mask, sill_mask)

    body.save(OUT_DIR / "xin_bridge.png")
    winter.save(OUT_DIR / "xin_bridge_winter.png")
    meta = {
        "id": "xin_bridge",
        "name": "芯园·青石拱桥",
        "canvas_px": [W, H],
        "tile_size_px": 16,
        "grid_tiles": [W // 16, H // 16],
        "baseline_y_px": 60,
        "winter_snow_pixels": snow_px,
        "opaque_pixels": int((np.array(body)[:, :, 3] > 128).sum()),
    }
    (OUT_DIR / "xin_bridge.meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    print("[xin_bridge]", meta)


if __name__ == "__main__":
    craft_side_stone_wings()
    craft_teach2_main()
    craft_xin_pavilion()
    craft_xin_bridge()
