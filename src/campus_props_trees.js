/* 云上东电 · 全校树群与双球路灯模块 (src/campus_props_trees.js)
 * - 纯 HTML5 Canvas 2D，零 Phaser / 零外部依赖；精灵全部预烘焙到小离屏 canvas 复用，保证 60fps
 * - 确定性伪随机（约 450 棵树 + 约 120 盏双球路灯），严禁落在水体 / 建筑内部 / 跑道 / 球场 / 门洞内
 * - 接口：buildCampusTreesAndLamps(world, terrain) →
 *     { trees, lamps, getVisibleLights(camX0, camY0, viewW, viewH),
 *       drawVisibleBeforePlayer(ctx, camX0, camY0, viewW, viewH, mode, playerY),
 *       drawVisibleAfterPlayer(ctx, camX0, camY0, viewW, viewH, mode, playerY) }
 * - 画风：dongdian-v2（Chef RPG × Eastward）1×1 游戏像素、深色相轮廓、左上受光、东南冷蓝紫落地影
 */
import { CAMPUS2D_PALETTE, T_GRASS, T_PAVER, T_ROAD } from './terrain_baker.js';
import { buildStreetProps } from './tiles_props.js';

const TREE_TARGET = 450;
const LAMP_TARGET = 120;
const TREE_STEP = 56;
const LAMP_STEP = 32;
const TREE_MIN_DIST = 46;
const LAMP_MIN_DIST = 190;
const MACRO_CELL = 384;
const GRID_CELL = 256;
const TREE_VARIANTS = 3;

const LAMP_LIGHT_R = 54;
const LAMP_GLOW_SIZE = 44;

// -------------------------------------------------------------------------
// 基础工具
// -------------------------------------------------------------------------

const pack = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >>> 16)) >>> 0;
};

const GRASS_SET = new Set([...CAMPUS2D_PALETTE.grass, ...CAMPUS2D_PALETTE.grassFlower].map(pack));

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function hash2(x, y) {
  let h = Math.imul(x | 0, 1597334677) ^ Math.imul(y | 0, 3812015801);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RING8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707]];

// -------------------------------------------------------------------------
// 调色盘（复古橄榄绿系，禁用荧光绿）
// -------------------------------------------------------------------------

const SNOW = ['#f4faff', '#cee0f4', '#a9c4de'];
const SHADOW_INNER = 'rgba(24, 34, 72, 0.44)';
const SHADOW_OUTER = 'rgba(24, 34, 72, 0.26)';

const PAL = {
  elm: { hi: '#86ab63', lt: '#6a9555', md: '#4f7a48', dk: '#3a5f3e', od: '#243a2e' },
  poplar: { hi: '#93b866', lt: '#74a058', md: '#588449', dk: '#406a41', od: '#263f30' },
  pine: { hi: '#5f8f6a', lt: '#3f7057', md: '#2f5a49', dk: '#234439', od: '#1b332d' },
  willow: { hi: '#a8c46e', lt: '#84ab5c', md: '#648c4c', dk: '#4a6f41', od: '#2c4331' },
  pineWinter: { hi: '#7fa59a', lt: '#4b7a66', md: '#356050', dk: '#274a42', od: '#1c342f' },
  frost: { hi: '#dbe8f3', lt: '#b4c8da', md: '#8fa6bb', dk: '#6c8298', od: '#4a5d73' },
  trunk: { hi: '#8a6548', md: '#624735', dk: '#43302a', od: '#2c2226' },
};

// -------------------------------------------------------------------------
// 树形（1×1 像素蒙版）
// -------------------------------------------------------------------------

function blob(mask, w, h, cx, cy, rx, ry, seed, lump) {
  const x0 = Math.max(0, Math.floor(cx - rx - 2));
  const x1 = Math.min(w - 1, Math.ceil(cx + rx + 2));
  const y0 = Math.max(0, Math.floor(cy - ry - 2));
  const y1 = Math.min(h - 1, Math.ceil(cy + ry + 2));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      const ang = Math.atan2(ny, nx);
      const k = 1 + lump * Math.sin(ang * 3 + seed) + lump * 0.6 * Math.sin(ang * 5 + seed * 1.7);
      if (nx * nx + ny * ny <= k * k) mask[y * w + x] = 1;
    }
  }
}

function wedge(mask, w, h, cx, apexY, baseY, halfW, seed) {
  for (let y = Math.max(0, apexY); y <= Math.min(h - 1, baseY); y++) {
    const t = (y - apexY) / Math.max(1, baseY - apexY);
    const hw = halfW * t + 0.6;
    for (let x = Math.max(0, Math.floor(cx - hw)); x <= Math.min(w - 1, Math.ceil(cx + hw)); x++) {
      if (Math.abs(x + 0.5 - cx) > hw) continue;
      if (y === baseY && (hash2(x * 7 + (seed | 0), baseY) & 1) === 1) continue; // 锯齿下缘
      mask[y * w + x] = 1;
    }
  }
}

const SPECIES = {
  elm: {
    w: 44, h: 58, trunk: [33, 5], shadow: [17, 6], evergreen: false, seed: 1301,
    shape(mask, strands, w, h, seed) {
      const cx = w / 2;
      blob(mask, w, h, cx, 21, 18, 15, 1.3 + seed * 0.01, 0.16);
      blob(mask, w, h, cx - 9, 26, 10, 9, 2.1 + seed * 0.01, 0.14);
      blob(mask, w, h, cx + 10, 25, 10, 9, 3.7 + seed * 0.01, 0.14);
      blob(mask, w, h, cx + 1, 13, 11, 8, 5.2 + seed * 0.01, 0.12);
    },
  },
  poplar: {
    w: 26, h: 66, trunk: [52, 3], shadow: [9, 4], evergreen: false, seed: 2203,
    shape(mask, strands, w, h, seed) {
      const cx = w / 2;
      blob(mask, w, h, cx, 30, 9, 27, 0.7 + seed * 0.01, 0.12);
      blob(mask, w, h, cx - 1, 18, 7, 14, 2.9 + seed * 0.01, 0.1);
    },
  },
  pine: {
    w: 34, h: 60, trunk: [45, 4], shadow: [13, 5], evergreen: true, seed: 3307,
    shape(mask, strands, w, h, seed) {
      const cx = w / 2;
      wedge(mask, w, h, cx, 2, 20, 9, seed + 1);
      wedge(mask, w, h, cx, 13, 34, 13, seed + 2);
      wedge(mask, w, h, cx, 27, 48, 16, seed + 3);
    },
  },
  willow: {
    w: 50, h: 52, trunk: [27, 5], shadow: [19, 6], evergreen: false, seed: 4409,
    shape(mask, strands, w, h, seed) {
      const cx = w / 2;
      blob(mask, w, h, cx, 17, 20, 12, 1.9 + seed * 0.01, 0.14);
      // 垂丝：自树冠下缘向下垂挂
      for (let x = 2; x < w - 2; x++) {
        const hsh = hash2(x * 13 + (seed & 255), 91);
        if ((hsh & 3) === 0) continue;
        let bottom = -1;
        for (let y = h - 1; y >= 0; y--) {
          if (mask[y * w + x]) { bottom = y; break; }
        }
        if (bottom < 0) continue;
        const len = 5 + ((hsh >>> 4) % 12);
        for (let k = 1; k <= len && bottom + k < h - 3; k++) strands[(bottom + k) * w + x] = 1;
      }
    },
  },
};

const SPECIES_IDS = ['elm', 'poplar', 'pine', 'willow'];

function drawTrunk(ctx, sp) {
  const [topY, tw] = sp.trunk;
  const cx = sp.w >> 1;
  const x0 = cx - (tw >> 1);
  for (let y = topY; y < sp.h; y++) {
    const flare = y >= sp.h - 3 ? 1 : 0;
    const left = x0 - flare;
    const right = x0 + tw - 1 + flare;
    for (let x = left; x <= right; x++) {
      const t = (x - left) / Math.max(1, right - left);
      ctx.fillStyle = t < 0.2 ? PAL.trunk.hi : t < 0.62 ? PAL.trunk.md : t < 0.92 ? PAL.trunk.dk : PAL.trunk.od;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function paintCanopy(ctx, mask, w, h, pal, winter, seed) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return;
  const cx = (x0 + x1 + 1) / 2;
  const cy = (y0 + y1 + 1) / 2;
  const rx = Math.max(1, (x1 - x0 + 1) / 2);
  const ry = Math.max(1, (y1 - y0 + 1) / 2);
  const s = seed & 1023;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      const up = y > 0 ? mask[(y - 1) * w + x] : 0;
      const dn = y < h - 1 ? mask[(y + 1) * w + x] : 0;
      const lf = x > 0 ? mask[y * w + x - 1] : 0;
      const rt = x < w - 1 ? mask[y * w + x + 1] : 0;
      let col;
      if (!(up && dn && lf && rt)) {
        col = pal.od; // 深色相轮廓
      } else {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        let l = -(nx * 0.62 + ny * 0.72); // 左上受光
        l += ((hash2(x * 3 + s, y * 5 + 17) & 255) / 255 - 0.5) * 0.36;
        col = l > 0.44 ? pal.hi : l > 0.04 ? pal.lt : l > -0.4 ? pal.md : pal.dk;
      }
      if (winter) {
        const u2 = y > 1 ? mask[(y - 2) * w + x] : 0;
        const u3 = y > 2 ? mask[(y - 3) * w + x] : 0;
        if (!up) col = SNOW[0];
        else if (!u2) col = SNOW[1];
        else if (!u3 && ((x + y) & 1) === 0) col = SNOW[2];
      }
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function paintStrands(ctx, strands, w, h, pal, winter, seed) {
  const s = seed & 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!strands[y * w + x]) continue;
      const up = y > 0 ? strands[(y - 1) * w + x] : 0;
      const dn = y < h - 1 ? strands[(y + 1) * w + x] : 0;
      let col = !dn ? pal.dk : ((hash2(x * 11 + s, y * 7) & 3) === 0 ? pal.lt : pal.md);
      if (winter && !up) col = SNOW[1];
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function bakeTree(id, variant, winter) {
  const sp = SPECIES[id];
  const { w, h } = sp;
  const { c, ctx } = makeCanvas(w, h);
  const mask = new Uint8Array(w * h);
  const strands = new Uint8Array(w * h);
  const seed = (sp.seed + variant * 7919) >>> 0;
  sp.shape(mask, strands, w, h, seed);
  const pal = winter ? (sp.evergreen ? PAL.pineWinter : PAL.frost) : PAL[id];

  drawTrunk(ctx, sp);
  paintCanopy(ctx, mask, w, h, pal, winter, seed);
  paintStrands(ctx, strands, w, h, pal, winter, seed);

  if (winter) {
    // 树根积雪
    const cx = w >> 1;
    ctx.fillStyle = SNOW[0];
    ctx.fillRect(cx - 4, h - 2, 9, 2);
    ctx.fillStyle = SNOW[1];
    ctx.fillRect(cx - 5, h - 1, 11, 1);
  }
  return { canvas: c, w, h, ax: w >> 1, ay: h - 1 };
}

function bakeShadow(rx, ry) {
  const w = rx * 2 + 3;
  const h = ry * 2 + 3;
  const { c, ctx } = makeCanvas(w, h);
  const cx = w / 2;
  const cy = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      const d = nx * nx + ny * ny;
      if (d > 1) continue;
      ctx.fillStyle = d > 0.62 ? SHADOW_OUTER : SHADOW_INNER;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return { canvas: c, w, h, ax: Math.floor(cx), ay: Math.floor(cy) };
}

function bakeLampSprites() {
  if (typeof document === 'undefined') return null;
  const props = buildStreetProps(false);
  const src = props && props.streetlamp;
  if (!src || !src.canvas) return null;

  const normal = { canvas: src.canvas, w: src.canvas.width, h: src.canvas.height, ax: src.ax, ay: src.ay };

  // winter 版：复制原精灵后叠加双球 / 横臂 / 灯座积雪
  const { c, ctx } = makeCanvas(src.canvas.width, src.canvas.height);
  ctx.drawImage(src.canvas, 0, 0);
  for (const gx of [3, 12]) {
    ctx.fillStyle = SNOW[0];
    ctx.fillRect(gx, 4, 4, 1);
    ctx.fillRect(gx + 1, 3, 2, 1);
    ctx.fillStyle = SNOW[1];
    ctx.fillRect(gx, 5, 4, 1);
  }
  ctx.fillStyle = SNOW[0];
  ctx.fillRect(4, 10, 2, 1);
  ctx.fillRect(12, 10, 2, 1);
  ctx.fillRect(6, 11, 6, 1);
  ctx.fillStyle = SNOW[1];
  ctx.fillRect(6, 12, 6, 1);
  ctx.fillStyle = SNOW[0];
  ctx.fillRect(5, 35, 8, 1);
  ctx.fillStyle = SNOW[1];
  ctx.fillRect(6, 34, 6, 1);
  const winter = { canvas: c, w: c.width, h: c.height, ax: src.ax, ay: src.ay };

  // 灯球暖金核心光晕（lighter）
  const g = makeCanvas(LAMP_GLOW_SIZE, LAMP_GLOW_SIZE);
  const r = LAMP_GLOW_SIZE / 2;
  const grad = g.ctx.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, 'rgba(255, 214, 130, 0.6)');
  grad.addColorStop(0.45, 'rgba(255, 182, 74, 0.24)');
  grad.addColorStop(1, 'rgba(255, 182, 74, 0)');
  g.ctx.fillStyle = grad;
  g.ctx.fillRect(0, 0, LAMP_GLOW_SIZE, LAMP_GLOW_SIZE);

  return { normal, winter, glow: g.c };
}

function bakeAllSprites() {
  if (typeof document === 'undefined') return null;
  const trees = {};
  const shadows = {};
  for (const id of SPECIES_IDS) {
    trees[id] = [];
    for (let v = 0; v < TREE_VARIANTS; v++) {
      trees[id].push({ normal: bakeTree(id, v, false), winter: bakeTree(id, v, true) });
    }
    const [rx, ry] = SPECIES[id].shadow;
    shadows[id] = bakeShadow(rx, ry);
  }
  return { trees, shadows, lamp: bakeLampSprites() };
}

// -------------------------------------------------------------------------
// 空间索引
// -------------------------------------------------------------------------

function buildIndex(items, W, H, cell) {
  const cols = Math.max(1, Math.ceil(W / cell));
  const rows = Math.max(1, Math.ceil(H / cell));
  const cells = new Array(cols * rows);
  for (const it of items) {
    const cx = Math.min(cols - 1, Math.max(0, Math.floor(it.x / cell)));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor(it.y / cell)));
    const k = cy * cols + cx;
    if (!cells[k]) cells[k] = [];
    cells[k].push(it);
  }
  return { cols, rows, cell, cells };
}

function queryIndex(idx, x0, y0, x1, y1, out) {
  const c0 = Math.max(0, Math.floor(x0 / idx.cell));
  const c1 = Math.min(idx.cols - 1, Math.floor(x1 / idx.cell));
  const r0 = Math.max(0, Math.floor(y0 / idx.cell));
  const r1 = Math.min(idx.rows - 1, Math.floor(y1 / idx.cell));
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const list = idx.cells[r * idx.cols + c];
      if (!list) continue;
      for (let i = 0; i < list.length; i++) out.push(list[i]);
    }
  }
  return out;
}

// -------------------------------------------------------------------------
// 主入口
// -------------------------------------------------------------------------

export function buildCampusTreesAndLamps(world, terrain) {
  const W = (world && world.width) || 15840;
  const H = (world && world.height) || 8400;
  const ppt = (terrain && terrain.worldPixelsPerTexel) || 4;

  const typeAt = (wx, wy) => {
    if (!terrain || typeof terrain.getTypeAtTexel !== 'function') return T_GRASS;
    return terrain.getTypeAtTexel(Math.floor(wx / ppt), Math.floor(wy / ppt));
  };
  const isWaterAt = (wx, wy) => {
    if (!terrain || typeof terrain.isWater !== 'function') return false;
    return !!terrain.isWater(wx, wy);
  };
  const isGrassPixel = (wx, wy) => {
    if (!terrain || typeof terrain.renderPixel !== 'function') return true;
    return GRASS_SET.has(terrain.renderPixel(world, Math.floor(wx), Math.floor(wy)) >>> 0);
  };
  const inBuilding = (wx, wy) => {
    if (!world || typeof world.hitBuilding !== 'function') return false;
    return world.hitBuilding(wx, wy) !== null;
  };
  const inOpening = (wx, wy) => {
    if (!world || typeof world.isInsideOpening !== 'function') return false;
    return !!world.isInsideOpening(wx, wy);
  };
  const inSports = (wx, wy) => {
    if (!world) return false;
    if (typeof world.sampleSportsPixel === 'function' && world.sampleSportsPixel(wx, wy)) return true;
    if (typeof world.sampleCourtPixel === 'function' && world.sampleCourtPixel(wx, wy)) return true;
    return false;
  };

  // 需要保持净空的点（出生点 / 校门 POI）
  const keepClear = [];
  if (world && world.spawn) keepClear.push([world.spawn.x, world.spawn.y, 72]);
  if (world && Array.isArray(world.pois)) {
    for (const p of world.pois) keepClear.push([p.x, p.y, 56]);
  }
  const nearKeepClear = (wx, wy) => {
    for (let i = 0; i < keepClear.length; i++) {
      const k = keepClear[i];
      if (Math.hypot(wx - k[0], wy - k[1]) < k[2]) return true;
    }
    return false;
  };

  // ---- 草坪可种树判定 ----
  function treeSpotOk(wx, wy) {
    if (wx < 56 || wy < 72 || wx > W - 56 || wy > H - 56) return false;
    if (typeAt(wx, wy) !== T_GRASS) return false;
    if (!isGrassPixel(wx, wy)) return false;
    // 邻域必须同样是草坪（避开路缘 / 铺装边缘 / 堤岸）
    for (let i = 0; i < RING8.length; i++) {
      const dx = Math.round(RING8[i][0] * 12);
      const dy = Math.round(RING8[i][1] * 12);
      if (typeAt(wx + dx, wy + dy) !== T_GRASS) return false;
    }
    // 远离水体与堤岸
    for (let i = 0; i < RING8.length; i++) {
      const dx = Math.round(RING8[i][0] * 28);
      const dy = Math.round(RING8[i][1] * 28);
      if (isWaterAt(wx + dx, wy + dy)) return false;
    }
    // 严禁落在跑道 / 球场 / 建筑内部 / 门洞
    for (let i = 0; i < RING8.length; i++) {
      const dx = Math.round(RING8[i][0] * 30);
      const dy = Math.round(RING8[i][1] * 30);
      const px = wx + dx;
      const py = wy + dy;
      if (inSports(px, py) || inBuilding(px, py) || inOpening(px, py)) return false;
    }
    if (inSports(wx, wy) || inBuilding(wx, wy) || inOpening(wx, wy)) return false;
    if (nearKeepClear(wx, wy)) return false;
    return true;
  }

  // ---- 路灯位判定（主路 / 广场边缘，紧邻草坪一侧） ----
  function lampSpotOk(wx, wy) {
    if (wx < 48 || wy < 64 || wx > W - 48 || wy > H - 48) return false;
    const t = typeAt(wx, wy);
    if (t !== T_ROAD && t !== T_PAVER) return false;
    if (isWaterAt(wx, wy)) return false;
    if (inBuilding(wx, wy) || inOpening(wx, wy) || inSports(wx, wy)) return false;
    let edge = false;
    for (let i = 0; i < RING8.length; i++) {
      const dx = Math.round(RING8[i][0] * 14);
      const dy = Math.round(RING8[i][1] * 14);
      if (typeAt(wx + dx, wy + dy) === T_GRASS) { edge = true; break; }
    }
    if (!edge) return false;
    for (let i = 0; i < RING8.length; i++) {
      const dx = Math.round(RING8[i][0] * 16);
      const dy = Math.round(RING8[i][1] * 16);
      const px = wx + dx;
      const py = wy + dy;
      if (inBuilding(px, py) || inSports(px, py) || isWaterAt(px, py) || inOpening(px, py)) return false;
    }
    if (nearKeepClear(wx, wy)) return false;
    return true;
  }

  // ======================= 1. 路灯 =======================
  const lampCands = [];
  for (let gy = 0; gy * LAMP_STEP < H; gy++) {
    for (let gx = 0; gx * LAMP_STEP < W; gx++) {
      const hsh = hash2(gx * 5 + 101, gy * 3 + 57);
      const wx = Math.round(gx * LAMP_STEP + ((hsh & 255) / 255) * (LAMP_STEP - 6) + 3);
      const wy = Math.round(gy * LAMP_STEP + (((hsh >>> 8) & 255) / 255) * (LAMP_STEP - 6) + 3);
      if (lampSpotOk(wx, wy)) lampCands.push({ x: wx, y: wy, h: hsh });
    }
  }

  // 宏网格：每格保留最靠近格心的候选，保证空间均匀
  const macroBest = new Map();
  for (const c of lampCands) {
    const mx = Math.floor(c.x / MACRO_CELL);
    const my = Math.floor(c.y / MACRO_CELL);
    const d = Math.hypot(c.x - (mx * MACRO_CELL + MACRO_CELL / 2), c.y - (my * MACRO_CELL + MACRO_CELL / 2));
    const key = my * 8192 + mx;
    const cur = macroBest.get(key);
    if (!cur || d < cur.d || (d === cur.d && c.h < cur.h)) macroBest.set(key, { x: c.x, y: c.y, h: c.h, d });
  }

  // 超网格抽稀：取数量最接近 120 的一档
  let picked = [];
  let bestDelta = Infinity;
  for (const S of [1280, 1152, 1024, 896, 768, 640]) {
    const sup = new Map();
    for (const m of macroBest.values()) {
      const k = Math.floor(m.y / S) * 8192 + Math.floor(m.x / S);
      const cur = sup.get(k);
      if (!cur || m.h < cur.h) sup.set(k, m);
    }
    const arr = Array.from(sup.values());
    const delta = Math.abs(arr.length - LAMP_TARGET);
    if (delta < bestDelta) { bestDelta = delta; picked = arr; }
  }

  picked.sort((a, b) => a.h - b.h);
  const lamps = [];
  for (const c of picked) {
    let ok = true;
    for (let i = 0; i < lamps.length; i++) {
      if (Math.hypot(lamps[i].x - c.x, lamps[i].y - c.y) < LAMP_MIN_DIST) { ok = false; break; }
    }
    if (!ok) continue;
    lamps.push({
      id: lamps.length,
      x: c.x,
      y: c.y,
      sortY: c.y,
      kind: 'lamp',
      light: { x: c.x, y: c.y - 6, r: LAMP_LIGHT_R },
    });
    if (lamps.length >= LAMP_TARGET) break;
  }

  // ======================= 2. 树 =======================
  const treeCands = [];
  for (let gy = 0; gy * TREE_STEP < H; gy++) {
    for (let gx = 0; gx * TREE_STEP < W; gx++) {
      const hsh = hash2(gx * 7 + 11, gy * 13 + 5);
      const wx = Math.round(gx * TREE_STEP + ((hsh & 255) / 255) * (TREE_STEP - 8) + 4);
      const wy = Math.round(gy * TREE_STEP + (((hsh >>> 8) & 255) / 255) * (TREE_STEP - 8) + 4);
      if (!treeSpotOk(wx, wy)) continue;
      // 不与路灯重叠
      let clash = false;
      for (let i = 0; i < lamps.length; i++) {
        if (Math.hypot(lamps[i].x - wx, lamps[i].y - wy) < 30) { clash = true; break; }
      }
      if (clash) continue;
      treeCands.push({ x: wx, y: wy, h: hsh });
    }
  }

  // 确定性洗牌 + 最小间距贪心
  const rnd = mulberry32(0xd0f6d1a2);
  for (let i = treeCands.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = treeCands[i];
    treeCands[i] = treeCands[j];
    treeCands[j] = tmp;
  }

  function nearWater(wx, wy) {
    for (let i = 0; i < RING8.length; i++) {
      if (isWaterAt(wx + Math.round(RING8[i][0] * 64), wy + Math.round(RING8[i][1] * 64))) return true;
    }
    return false;
  }

  function pickSpecies(wx, wy, hsh) {
    if (nearWater(wx, wy) && (hsh & 3) !== 0) return 'willow';
    const n = Math.sin(wx * 0.0021 + 1.3) + Math.cos(wy * 0.0017 - 0.4) + Math.sin((wx + wy) * 0.0011);
    const r = (hsh >>> 16) & 255;
    if (n > 0.9) return r < 150 ? 'pine' : 'elm';
    if (n < -0.9) return r < 160 ? 'poplar' : 'elm';
    return r < 110 ? 'elm' : r < 180 ? 'poplar' : r < 225 ? 'pine' : 'willow';
  }

  const trees = [];
  for (const c of treeCands) {
    if (trees.length >= TREE_TARGET) break;
    let ok = true;
    for (let i = 0; i < trees.length; i++) {
      const dx = trees[i].x - c.x;
      const dy = trees[i].y - c.y;
      if (dx * dx + dy * dy < TREE_MIN_DIST * TREE_MIN_DIST) { ok = false; break; }
    }
    if (!ok) continue;
    const species = pickSpecies(c.x, c.y, c.h);
    const variant = (c.h >>> 24) % TREE_VARIANTS;
    trees.push({
      id: trees.length,
      x: c.x,
      y: c.y,
      sortY: c.y,
      kind: 'tree',
      species,
      variant,
      w: SPECIES[species].w,
      h: SPECIES[species].h,
    });
  }

  // ======================= 3. 精灵与索引 =======================
  const sprites = bakeAllSprites();
  const treeIdx = buildIndex(trees, W, H, GRID_CELL);
  const lampIdx = buildIndex(lamps, W, H, GRID_CELL);

  function collectVisible(camX0, camY0, viewW, viewH) {
    const out = [];
    const pad = 96;
    queryIndex(treeIdx, camX0 - pad, camY0 - pad, camX0 + viewW + pad, camY0 + viewH + pad, out);
    queryIndex(lampIdx, camX0 - pad, camY0 - pad, camX0 + viewW + pad, camY0 + viewH + pad, out);
    const vis = [];
    for (let i = 0; i < out.length; i++) {
      const it = out[i];
      const h = it.kind === 'tree' ? it.h : 44;
      const w = it.kind === 'tree' ? it.w : 20;
      if (it.x + w < camX0 || it.x - w > camX0 + viewW) continue;
      if (it.y < camY0 || it.y - h > camY0 + viewH) continue;
      vis.push(it);
    }
    vis.sort((a, b) => a.sortY - b.sortY || a.x - b.x);
    return vis;
  }

  function drawShadows(ctx, items, camX0, camY0) {
    if (!sprites) return;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.kind !== 'tree') continue;
      const sh = sprites.shadows[it.species];
      if (!sh) continue;
      // 东南向冷蓝紫落地影
      ctx.drawImage(
        sh.canvas,
        Math.round(it.x - camX0 - sh.ax + sh.ax * 0.34),
        Math.round(it.y - camY0 - sh.ay + 1),
      );
    }
  }

  function drawSprites(ctx, items, camX0, camY0, mode, playerY, before) {
    if (!sprites) return;
    const winter = mode === 'winter';
    const lit = mode === 'dusk' || mode === 'night' || mode === 'winter';
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const isBefore = it.sortY < playerY;
      if (before !== isBefore) continue;
      if (it.kind === 'tree') {
        const pack = sprites.trees[it.species] && sprites.trees[it.species][it.variant];
        if (!pack) continue;
        const s = winter ? pack.winter : pack.normal;
        ctx.drawImage(s.canvas, Math.round(it.x - camX0 - s.ax), Math.round(it.y - camY0 - s.ay));
      } else {
        const l = sprites.lamp;
        if (!l) continue;
        const s = winter ? l.winter : l.normal;
        if (lit && l.glow) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(
            l.glow,
            Math.round(it.x - camX0 - (LAMP_GLOW_SIZE >> 1)),
            Math.round(it.y - camY0 - s.ay + 8 - (LAMP_GLOW_SIZE >> 1)),
          );
          ctx.restore();
        }
        ctx.drawImage(s.canvas, Math.round(it.x - camX0 - s.ax), Math.round(it.y - camY0 - s.ay));
      }
    }
  }

  function drawVisibleBeforePlayer(ctx, camX0, camY0, viewW, viewH, mode, playerY) {
    if (!ctx || !sprites) return;
    const py = Number.isFinite(playerY) ? playerY : Infinity;
    const items = collectVisible(camX0, camY0, viewW, viewH);
    drawShadows(ctx, items, camX0, camY0);
    drawSprites(ctx, items, camX0, camY0, mode, py, true);
  }

  function drawVisibleAfterPlayer(ctx, camX0, camY0, viewW, viewH, mode, playerY) {
    if (!ctx || !sprites) return;
    const py = Number.isFinite(playerY) ? playerY : Infinity;
    const items = collectVisible(camX0, camY0, viewW, viewH);
    drawSprites(ctx, items, camX0, camY0, mode, py, false);
  }

  function getVisibleLights(camX0, camY0, viewW, viewH) {
    const out = [];
    queryIndex(lampIdx, camX0 - LAMP_LIGHT_R, camY0 - LAMP_LIGHT_R, camX0 + viewW + LAMP_LIGHT_R, camY0 + viewH + LAMP_LIGHT_R, out);
    const lights = [];
    for (let i = 0; i < out.length; i++) {
      const L = out[i].light;
      if (L.x + L.r < camX0 || L.x - L.r > camX0 + viewW) continue;
      if (L.y + L.r < camY0 || L.y - L.r > camY0 + viewH) continue;
      lights.push(L);
    }
    return lights;
  }

  return {
    trees,
    lamps,
    getVisibleLights,
    drawVisibleBeforePlayer,
    drawVisibleAfterPlayer,
  };
}
