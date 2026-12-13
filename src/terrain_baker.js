/* 云上东电 · 原版斜 15° 全校 dongdian-v2 画风地表烘焙核 (src/terrain_baker.js)
 * - 完整承接 dongdian-v2 (Chef RPG × Eastward × Sea of Stars) 调色盘与 1×1 像素肌理：
 *   1. 复古橄榄绿柔和草皮（#5b8350 / #4e7648 / #6e945a）+ 大尺度柔和光斑，告别高频噪点
 *   2. 8 变体做旧斜交花岗岩广场地砖（#d7ceba / #cbc2ae / #b6ad9a）
 *   3. 深灰校园柏油路 + 双遍 5-tap 平滑圆润花岗岩路缘
 *   4. Sea of Stars 青石苔藓堤岸 + 4 档翠玉水深分层（#439691 -> #2a747d -> #1f5e6e -> #16485a）
 * - 纯函数与 TypedArray 像素烘焙，零 DOM 依赖，支持 512×512 懒烘焙分块缓存
 */

import { buildCampusVectorMap } from './campus_vector_map.js';

const pack = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >>> 16)) >>> 0;
};

const hash2 = (x, y) => {
  let h = Math.imul(x | 0, 1597334677) ^ Math.imul(y | 0, 3812015801);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return (h ^ (h >>> 16)) >>> 0;
};

export const T_OTHER = 0;
export const T_GRASS = 1;
export const T_PAVER = 2;
export const T_ROAD = 3;
export const T_WATER = 4;

export const ALLOWED_CAMPUS_ZOOMS = Object.freeze([1, 2, 3]);
export const DEFAULT_CAMPUS_ZOOM = 2;

export function computeCampusZoom(currentZoom, dir = null) {
  let cur = ALLOWED_CAMPUS_ZOOMS.includes(currentZoom) ? currentZoom : DEFAULT_CAMPUS_ZOOM;
  if (dir === 'in') {
    const idx = ALLOWED_CAMPUS_ZOOMS.indexOf(cur);
    return ALLOWED_CAMPUS_ZOOMS[Math.min(ALLOWED_CAMPUS_ZOOMS.length - 1, idx + 1)];
  }
  if (dir === 'out') {
    const idx = ALLOWED_CAMPUS_ZOOMS.indexOf(cur);
    return ALLOWED_CAMPUS_ZOOMS[Math.max(0, idx - 1)];
  }
  return cur;
}

// Official dongdian-v2 ART_STYLE_HANDOFF palette
export const CAMPUS2D_PALETTE = Object.freeze({
  grass: Object.freeze(['#4e7648', '#5b8350', '#638a55', '#6e945a', '#466c42']),
  grassFlower: Object.freeze(['#efe2b2', '#e8b6a8']),
  paver: Object.freeze(['#d7ceba', '#d1c8b4', '#cbc2ae', '#c5bca8', '#bfb6a2', '#b6ad9a', '#dad2be', '#cec5b1']),
  paverHi: '#e6dfd0',
  paverJoint: '#8d8882',
  road: Object.freeze(['#4c525f', '#525866', '#464c59', '#5a606e']),
  curb: Object.freeze({
    gutter: '#384052',
    edge: '#8d8882',
    body: '#c8bfac',
    body2: '#bbb29f',
    hi: '#e6dfd0',
  }),
  water: Object.freeze(['#439691', '#2a747d', '#1f5e6e', '#16485a']),
  waterFoam: '#c6f4ea',
  bank: Object.freeze({
    rim: '#4a6b66',
    stoneA: '#b8ac94',
    stoneB: '#a89c86',
    joint: '#5b5b5e',
    hi: '#d7ccb5',
    moss: '#466845',
  }),
  plinthFill: '#c9c1af',
  plinthEdge: '#666a78',
});

const P_GRASS = CAMPUS2D_PALETTE.grass.map(pack);
const P_FLOWER = CAMPUS2D_PALETTE.grassFlower.map(pack);
const P_PAVER = CAMPUS2D_PALETTE.paver.map(pack);
const P_PAVER_HI = pack(CAMPUS2D_PALETTE.paverHi);
const P_PAVER_JOINT = pack(CAMPUS2D_PALETTE.paverJoint);
const P_ROAD = CAMPUS2D_PALETTE.road.map(pack);
const P_CURB = {
  gutter: pack(CAMPUS2D_PALETTE.curb.gutter),
  edge: pack(CAMPUS2D_PALETTE.curb.edge),
  body: pack(CAMPUS2D_PALETTE.curb.body),
  body2: pack(CAMPUS2D_PALETTE.curb.body2),
  hi: pack(CAMPUS2D_PALETTE.curb.hi),
};
const P_WATER = CAMPUS2D_PALETTE.water.map(pack);
const P_WATER_FOAM = pack(CAMPUS2D_PALETTE.waterFoam);
const P_BANK = {
  rim: pack(CAMPUS2D_PALETTE.bank.rim),
  stoneA: pack(CAMPUS2D_PALETTE.bank.stoneA),
  stoneB: pack(CAMPUS2D_PALETTE.bank.stoneB),
  joint: pack(CAMPUS2D_PALETTE.bank.joint),
  hi: pack(CAMPUS2D_PALETTE.bank.hi),
  moss: pack(CAMPUS2D_PALETTE.bank.moss),
};

// Terrain RGB anchors from original terrain.png (#e7ecd9 -> warm granite paver, NEVER red brick)
const ANCHORS = [];
const EXACT_KINDS = new Map();
function regAnchors(type, hexList, tol) {
  for (const hex of hexList) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >>> 16) & 255, g = (n >>> 8) & 255, b = n & 255;
    EXACT_KINDS.set((r << 16) | (g << 8) | b, type);
    ANCHORS.push([r, g, b, type, tol]);
  }
}
regAnchors(T_GRASS, ['#7fa16e', '#7a9667', '#78966d', '#768c62', '#83a474', '#405f48', '#42664f', '#709eac'], 10);
regAnchors(T_PAVER, ['#dcd8c8', '#c9c3ab', '#ded5bd', '#c8c7b8', '#b8baac', '#e7ecd9'], 20);
regAnchors(T_ROAD, ['#b4baad', '#9da89f', '#c8bca3'], 10);
regAnchors(T_WATER, ['#91bcb5', '#94c9c1'], 10);

function classifyRgb(r, g, b) {
  const key = (r << 16) | (g << 8) | b;
  const hit = EXACT_KINDS.get(key);
  if (hit !== undefined) return hit;
  if (r > 232 && g > 232 && b > 214) return T_ROAD;
  let bestT = T_PAVER, bestD = Infinity;
  for (let i = 0; i < ANCHORS.length; i++) {
    const a = ANCHORS[i];
    const dr = Math.abs(r - a[0]), dg = Math.abs(g - a[1]), db = Math.abs(b - a[2]);
    if (dr > a[4] || dg > a[4] || db > a[4]) continue;
    const d = dr * dr + dg * dg + db * db;
    if (d < bestD) { bestD = d; bestT = a[3]; }
  }
  EXACT_KINDS.set(key, bestT);
  return bestT;
}

export function filterSmallComponents(grid, w, h, targetType, minArea) {
  const n = w * h;
  const vis = new Uint8Array(n);
  const queue = new Int32Array(n);
  const nbr = new Int32Array(5);

  for (let i = 0; i < n; i++) {
    if (grid[i] !== targetType || vis[i]) continue;
    let head = 0, tail = 0;
    queue[tail++] = i;
    vis[i] = 1;
    nbr.fill(0);
    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w, y = (idx / w) | 0;
      if (x > 0) {
        const ni = idx - 1;
        if (grid[ni] === targetType) { if (!vis[ni]) { vis[ni] = 1; queue[tail++] = ni; } }
        else nbr[grid[ni]]++;
      }
      if (x + 1 < w) {
        const ni = idx + 1;
        if (grid[ni] === targetType) { if (!vis[ni]) { vis[ni] = 1; queue[tail++] = ni; } }
        else nbr[grid[ni]]++;
      }
      if (y > 0) {
        const ni = idx - w;
        if (grid[ni] === targetType) { if (!vis[ni]) { vis[ni] = 1; queue[tail++] = ni; } }
        else nbr[grid[ni]]++;
      }
      if (y + 1 < h) {
        const ni = idx + w;
        if (grid[ni] === targetType) { if (!vis[ni]) { vis[ni] = 1; queue[tail++] = ni; } }
        else nbr[grid[ni]]++;
      }
    }
    if (tail < minArea) {
      let rep = targetType === T_PAVER ? T_ROAD : T_GRASS;
      let best = -1;
      for (const k of [T_GRASS, T_PAVER, T_ROAD]) {
        if (k === targetType) continue;
        if (nbr[k] > best) { best = nbr[k]; rep = k; }
      }
      for (let k = 0; k < tail; k++) grid[queue[k]] = rep;
    }
  }
  return grid;
}

export function filterSmallWaterComponents(grid, w, h, minArea = 300) {
  return filterSmallComponents(grid, w, h, T_WATER, minArea);
}

function pointSegDistSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 <= 1e-9) return (px - ax) * (px - ax) + (py - ay) * (py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  const rx = px - (ax + t * dx), ry = py - (ay + t * dy);
  return rx * rx + ry * ry;
}

function rdpOpen(pts, eps2) {
  if (pts.length <= 2) return pts.slice();
  const stack = [[0, pts.length - 1]];
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  while (stack.length > 0) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    let maxD = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = pointSegDistSq(pts[i][0], pts[i][1], ax, ay, bx, by);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > eps2 && idx > a && idx < b) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  const out = [];
  for (let i = 0; i < pts.length; i++) if (keep[i]) out.push(pts[i]);
  return out;
}

function simplifyClosedLoop(rawPts, epsilon) {
  if (rawPts.length <= 3) return rawPts;
  // 1. Drop collinear vertices first
  const pts = [];
  const n = rawPts.length;
  for (let i = 0; i < n; i++) {
    const prev = rawPts[(i - 1 + n) % n];
    const cur = rawPts[i];
    const next = rawPts[(i + 1) % n];
    const cross = (cur[0] - prev[0]) * (next[1] - cur[1]) - (cur[1] - prev[1]) * (next[0] - cur[0]);
    if (cross !== 0) pts.push(cur);
  }
  if (pts.length <= 4) return pts;

  // 2. Split closed loop at the two mutually farthest corners so Douglas-Peucker preserves true 90-deg corners!
  let iA = 0, bestD = -1;
  const p0 = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const d = (pts[i][0] - p0[0]) ** 2 + (pts[i][1] - p0[1]) ** 2;
    if (d > bestD) { bestD = d; iA = i; }
  }
  let iB = 0;
  bestD = -1;
  for (let i = 0; i < pts.length; i++) {
    const d = (pts[i][0] - pts[iA][0]) ** 2 + (pts[i][1] - pts[iA][1]) ** 2;
    if (d > bestD) { bestD = d; iB = i; }
  }
  if (iA === iB) return pts;
  const lo = Math.min(iA, iB), hi = Math.max(iA, iB);
  const half1 = pts.slice(lo, hi + 1);
  const half2 = [...pts.slice(hi), ...pts.slice(0, lo + 1)];
  const eps2 = epsilon * epsilon;
  const s1 = rdpOpen(half1, eps2);
  const s2 = rdpOpen(half2, eps2);
  const merged = [...s1.slice(0, -1), ...s2.slice(0, -1)];
  if (merged.length < 3) return pts.slice(0, 4);

  // 3. Final pass to drop redundant near-collinear seam points at iA / iB
  const finalPts = [];
  const m = merged.length;
  for (let i = 0; i < m; i++) {
    const prev = merged[(i - 1 + m) % m];
    const cur = merged[i];
    const next = merged[(i + 1) % m];
    if (pointSegDistSq(cur[0], cur[1], prev[0], prev[1], next[0], next[1]) > eps2 * 0.35) {
      finalPts.push(cur);
    }
  }
  return finalPts.length >= 3 ? finalPts : merged;
}

/**
 * Extracts razor-straight vector polygons from a binary mask using boundary-edge tracing + closed-loop Douglas-Peucker.
 * Collapses diagonal 15-deg/19-deg pixel staircases into crisp straight segments while keeping 90-deg corners sharp!
 */
export function extractCrispPolygons(bin, w, h, scale = 4, epsilon = 1.45) {
  const stride = w + 1;
  // Store up to 2 outgoing edges per vertex (key = vy * stride + vx)
  const out1 = new Map();
  const out2 = new Map();
  const addEdge = (u, v) => {
    if (!out1.has(u)) out1.set(u, v);
    else out2.set(u, v);
  };

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (!bin[row + x]) continue;
      const tl = y * stride + x;
      const tr = tl + 1;
      const bl = tl + stride;
      const br = bl + 1;
      if (y === 0 || !bin[row - w + x]) addEdge(tl, tr);
      if (x === w - 1 || !bin[row + x + 1]) addEdge(tr, br);
      if (y === h - 1 || !bin[row + w + x]) addEdge(br, bl);
      if (x === 0 || !bin[row + x - 1]) addEdge(bl, tl);
    }
  }

  const polys = [];
  const takeNext = (u, prevDir) => {
    const v1 = out1.get(u);
    const v2 = out2.get(u);
    if (v1 === undefined && v2 === undefined) return -1;
    if (v2 === undefined) { out1.delete(u); return v1; }
    if (v1 === undefined) { out2.delete(u); return v2; }
    // Saddle vertex: prefer right-turn so outer rings & holes stay cleanly separated
    const ux = u % stride, uy = (u / stride) | 0;
    const dirOf = (v) => {
      const dx = (v % stride) - ux, dy = ((v / stride) | 0) - uy;
      return dx > 0 ? 0 : dy > 0 ? 1 : dx < 0 ? 2 : 3;
    };
    const rightTurn = (prevDir + 1) & 3;
    if (dirOf(v1) === rightTurn) { out1.delete(u); return v1; }
    out2.delete(u);
    return v2;
  };

  while (out1.size > 0 || out2.size > 0) {
    const start = out1.size > 0 ? out1.keys().next().value : out2.keys().next().value;
    const loop = [];
    let cur = start;
    let prevDir = 0;
    let guard = 0;
    while (guard++ < w * h * 4) {
      const cx = cur % stride, cy = (cur / stride) | 0;
      loop.push([cx, cy]);
      const nxt = takeNext(cur, prevDir);
      if (nxt < 0) break;
      const nx = nxt % stride, ny = (nxt / stride) | 0;
      prevDir = nx > cx ? 0 : ny > cy ? 1 : nx < cx ? 2 : 3;
      cur = nxt;
      if (cur === start) break;
    }
    if (loop.length >= 4) {
      const simp = simplifyClosedLoop(loop, epsilon);
      if (simp.length >= 3) {
        polys.push(simp.map(([px, py]) => [px * scale, py * scale]));
      }
    }
  }
  return polys;
}

function buildIndexedPolys(polys) {
  return polys.map((pts) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const x = pts[i][0], y = pts[i][1];
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
    return { pts, x0, y0, x1, y1 };
  });
}

function blur5Pass(src, w, h) {
  const tmp = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const x_2 = Math.max(0, x - 2), x_1 = Math.max(0, x - 1);
      const x1 = Math.min(w - 1, x + 1), x2 = Math.min(w - 1, x + 2);
      tmp[row + x] = ((src[row + x_2] + src[row + x_1] * 2 + src[row + x] * 3 + src[row + x1] * 2 + src[row + x2]) / 9) | 0;
    }
  }
  for (let y = 0; y < h; y++) {
    const y_2 = Math.max(0, y - 2) * w, y_1 = Math.max(0, y - 1) * w;
    const y0 = y * w, y1 = Math.min(h - 1, y + 1) * w, y2 = Math.min(h - 1, y + 2) * w;
    for (let x = 0; x < w; x++) {
      out[y0 + x] = ((tmp[y_2 + x] + tmp[y_1 + x] * 2 + tmp[y0 + x] * 3 + tmp[y1 + x] * 2 + tmp[y2 + x]) / 9) | 0;
    }
  }
  return out;
}

function blur3Pass(src, w, h) {
  const tmp = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const xm = Math.max(0, x - 1), xp = Math.min(w - 1, x + 1);
      tmp[row + x] = ((src[row + xm] + src[row + x] * 2 + src[row + xp]) >> 2);
    }
  }
  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1) * w, y0 = y * w, yp = Math.min(h - 1, y + 1) * w;
    for (let x = 0; x < w; x++) {
      out[y0 + x] = ((tmp[ym + x] + tmp[y0 + x] * 2 + tmp[yp + x]) >> 2);
    }
  }
  return out;
}

// Chef RPG 1x1 procedural vintage olive grass with soft dithered sunlight transition (zero hard band edges!)
function sampleOliveGrass(x, y) {
  const h = hash2(x, y);
  if ((h & 511) === 0) return P_FLOWER[(h >>> 9) & 1];
  if ((h & 63) === 1) return P_GRASS[3];
  if ((h & 63) === 2) return P_GRASS[0];
  const macro = (Math.sin(x * 0.015 + y * 0.011) + Math.cos(x * 0.010 - y * 0.017)) * 0.5;
  const bayer = ((((x & 1) << 1) | (y & 1)) / 4 - 0.375) * 0.45;
  const v = macro + bayer;
  if (v > 0.55) return P_GRASS[2];
  if (v < -0.55) return P_GRASS[0];
  return P_GRASS[1];
}

// Chef RPG 8-variant weathered granite plaza slabs aligned to campus oblique ~19° axis
function sampleGranitePaver(x, y) {
  const u = x * 0.944 - y * 0.33 + 16384;
  const v = x * 0.33 + y * 0.944 + 16384;
  const row = Math.floor(v / 12);
  const uOff = u + (row & 1 ? 6 : 0);
  const col = Math.floor(uOff / 12);
  const lu = uOff - col * 12;
  const lv = v - row * 12;
  if (lu < 0.95 || lv < 0.95) return P_PAVER_JOINT;
  if (lu < 1.9 || lv < 1.9) return P_PAVER_HI;
  const variant = hash2(col, row) & 7;
  // Subtle micro weathering speck
  if ((hash2(x, y) & 63) === 0) return P_PAVER[5];
  return P_PAVER[variant];
}

// Calm weathered campus asphalt (low visual noise)
function sampleAsphalt(x, y) {
  const h = hash2(x, y) & 31;
  if (h === 0) return P_ROAD[3];
  if (h === 1) return P_ROAD[2];
  return P_ROAD[(hash2(x >> 2, y >> 2) & 1)];
}

export function createTerrainField(
  terrainRgba,
  detailRgba,
  w,
  h,
  { worldPixelsPerTexel = 4, sportsBoxes = [], courtPolygons = [], trackBoxes = [] } = {}
) {
  const n = w * h;
  const raw = new Uint8Array(n);
  const hasDetail = detailRgba && detailRgba.length === n * 4;

  // Exclude sports areas & known east-campus light-cyan patches from being misread as water
  const noWaterBoxes = [
    ...sportsBoxes,
    ...trackBoxes,
    [10368, 2400, 10936, 3568], // East track court apron
    [10920, 2140, 11110, 2220], // Stray cyan sliver near east court
  ];

  // Helper: check if (wx, wy) sits inside a 14px outer collar around any sports court parallelogram
  const COURT_COLLAR = 14;
  function inCourtCollar(wx, wy) {
    for (let i = 0; i < courtPolygons.length; i++) {
      const g = courtPolygons[i];
      const dx = wx - g.a[0], dy = wy - g.a[1];
      const u = (dx * g.vy - dy * g.vx) / g.det;
      const v = (dy * g.ux - dx * g.uy) / g.det;
      const mu = COURT_COLLAR / (g.PL || 1);
      const mv = COURT_COLLAR / (g.PW || 1);
      if (u >= -mu && u <= 1 + mu && v >= -mv && v <= 1 + mv) return true;
    }
    return false;
  }

  for (let y = 0; y < h; y++) {
    const row = y * w;
    const wy = y * worldPixelsPerTexel + worldPixelsPerTexel * 0.5;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      const wx = x * worldPixelsPerTexel + worldPixelsPerTexel * 0.5;
      if (hasDetail) {
        const dt = detailRgba[idx * 4];
        if (dt === 1) { raw[idx] = T_ROAD; continue; }
        if (dt === 2) { raw[idx] = T_PAVER; continue; }
      }
      const p4 = idx * 4;
      let t = terrainRgba[p4 + 3] === 255
        ? classifyRgb(terrainRgba[p4], terrainRgba[p4 + 1], terrainRgba[p4 + 2])
        : T_PAVER;
      if (t === T_WATER) {
        for (let bi = 0; bi < noWaterBoxes.length; bi++) {
          const b = noWaterBoxes[bi];
          if (wx >= b[0] && wx <= b[2] && wy >= b[1] && wy <= b[3]) { t = T_PAVER; break; }
        }
      }
      // Clear residual 8x8 dark-green border pixels around basketball/tennis/volleyball courts so ZERO bumps poke out!
      if (t === T_GRASS && courtPolygons.length > 0 && inCourtCollar(wx, wy)) {
        t = T_ROAD;
      }
      raw[idx] = t;
    }
  }

  // 1. Single-pass 3x3 isolated-pixel cleanup ONLY (preserves razor-straight oblique edges & crisp 90-deg corners!)
  const cur = new Uint8Array(raw);
  const counts = new Uint8Array(5);
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = row + x;
      const t = raw[idx];
      counts.fill(0);
      for (let dy = -1; dy <= 1; dy++) {
        const r0 = (y + dy) * w + x;
        counts[raw[r0 - 1]]++; counts[raw[r0]]++; counts[raw[r0 + 1]]++;
      }
      // Only remove isolated 1-2 texel stray spikes without rounding architectural corners
      if (counts[t] <= 2) {
        let bestT = t, bestC = 0;
        for (let k = 1; k <= 4; k++) if (counts[k] > bestC) { bestC = counts[k]; bestT = k; }
        if (bestC >= 6) cur[idx] = bestT;
      }
    }
  }

  // 2. Global connected-component cleanup (removes stray roadside water/paver/road crumbs cleanly)
  filterSmallWaterComponents(cur, w, h, 300);
  filterSmallComponents(cur, w, h, T_PAVER, 64);
  filterSmallComponents(cur, w, h, T_ROAD, 48);

  // 3. Build crisp sub-texel anti-staircase fields (SINGLE 3x3 pass = 1-texel tight radius!
  //    Keeps straight 15-deg roads razor-straight and 90-deg plaza/lawn corners sharp & architectural—zero amoeba blobs!)
  const gRaw = new Uint8Array(n);
  const pRaw = new Uint8Array(n);
  const wRaw = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (cur[i] === T_GRASS) gRaw[i] = 255;
    else if (cur[i] === T_PAVER) pRaw[i] = 255;
    else if (cur[i] === T_WATER) wRaw[i] = 255;
  }

  const grassBlur = blur3Pass(gRaw, w, h);
  const paverBlur = blur3Pass(pRaw, w, h);
  // Water keeps a gentler 2-pass organic shoreline (Sea of Stars style ponds)
  const waterBlur = blur3Pass(blur5Pass(wRaw, w, h), w, h);

  // Extract razor-straight architectural vector polygons for grass & paver (ZERO wavy scalloped curbs!)
  const gBin = new Uint8Array(n);
  const pBin = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (cur[i] === T_GRASS) gBin[i] = 1;
    else if (cur[i] === T_PAVER) pBin[i] = 1;
  }
  const grassPolygons = buildIndexedPolys(extractCrispPolygons(gBin, w, h, worldPixelsPerTexel, 1.55));
  const paverPolygons = buildIndexedPolys(extractCrispPolygons(pBin, w, h, worldPixelsPerTexel, 1.55));

  function sampleField(field, wx, wy) {
    const fx = (wx + 0.5) / worldPixelsPerTexel - 0.5;
    const fy = (wy + 0.5) / worldPixelsPerTexel - 0.5;
    const x0 = Math.max(0, Math.min(w - 2, Math.floor(fx)));
    const y0 = Math.max(0, Math.min(h - 2, Math.floor(fy)));
    const tx = Math.max(0, Math.min(1, fx - x0));
    const ty = Math.max(0, Math.min(1, fy - y0));
    const i00 = y0 * w + x0;
    return (
      field[i00] * (1 - tx) * (1 - ty) +
      field[i00 + 1] * tx * (1 - ty) +
      field[i00 + w] * (1 - tx) * ty +
      field[i00 + w + 1] * tx * ty
    ) / 255;
  }

  function getTypeAtTexel(tx, ty) {
    const cx = Math.max(0, Math.min(w - 1, tx | 0));
    const cy = Math.max(0, Math.min(h - 1, ty | 0));
    return cur[cy * w + cx];
  }

  function isWater(wx, wy) {
    return sampleField(waterBlur, wx, wy) >= 0.52;
  }

  function renderPixel(world, wx, wy) {
    // 1. Sports tracks & courts override ground cleanly
    const sp = world.sampleSportsPixel(wx, wy);
    if (sp) return sp;
    const cp = world.sampleCourtPixel(wx, wy);
    if (cp) return cp;

    const wVal = sampleField(waterBlur, wx, wy);
    // 2. Sea of Stars 1x1 curved mossy stone embankment + 4-tier emerald water
    if (wVal > 0.04) {
      if (wVal >= 0.60) {
        if (wVal >= 0.92) return P_WATER[3];
        if (wVal >= 0.80) return P_WATER[2];
        if (wVal >= 0.70) return ((hash2(wx >> 1, wy >> 1) & 7) === 0) ? P_WATER[0] : P_WATER[1];
        return ((hash2(wx >> 1, wy >> 1) & 15) === 0) ? P_WATER_FOAM : P_WATER[0];
      }
      if (wVal >= 0.52) return ((wx + wy) & 3) === 0 ? P_WATER_FOAM : P_BANK.rim;
      if (wVal >= 0.36) {
        const along = Math.floor((wx * 0.7 + wy * 0.7) / 8);
        if (((wx + wy) % 8 === 0) && wVal > 0.40) return P_BANK.joint;
        return (along & 1) ? P_BANK.stoneA : P_BANK.stoneB;
      }
      if (wVal >= 0.28) return P_BANK.hi;
      if (wVal >= 0.22) return ((hash2(wx, wy) & 3) === 0) ? P_GRASS[1] : P_BANK.moss;
    }

    const gVal = sampleField(grassBlur, wx, wy);
    // 3. Vintage olive lawn + tight, razor-straight architectural granite curbs (3.5px crisp band)
    if (gVal >= 0.56) return sampleOliveGrass(wx, wy);
    if (gVal >= 0.20 && wVal < 0.16) {
      const along = wx * 0.944 - wy * 0.33 + 16384;
      const blk = Math.floor(along / 16);
      const local = along - blk * 16;
      if (gVal >= 0.50) return P_CURB.edge;
      if (gVal >= 0.39) return local < 0.95 ? P_CURB.edge : P_CURB.hi;
      if (gVal >= 0.28) return local < 0.95 ? P_CURB.edge : ((blk & 1) ? P_CURB.body : P_CURB.body2);
      return P_CURB.gutter;
    }

    // 4. Crisp architectural granite plaza vs asphalt road boundary (straight oblique edge + clean 2.5px trim)
    const pVal = sampleField(paverBlur, wx, wy);
    if (pVal >= 0.55) return sampleGranitePaver(wx, wy);
    if (pVal >= 0.30) {
      const along = wx * 0.944 - wy * 0.33 + 16384;
      const local = along - Math.floor(along / 16) * 16;
      if (pVal >= 0.47) return P_CURB.edge;
      if (pVal >= 0.36) return local < 0.95 ? P_CURB.edge : P_CURB.hi;
      return P_CURB.gutter;
    }

    return sampleAsphalt(wx, wy);
  }

  function bakeChunkPixels(world, cx, cy, chunkSize = 512) {
    const out = new Uint32Array(chunkSize * chunkSize);
    const x0 = cx * chunkSize;
    const y0 = cy * chunkSize;
    for (let y = 0; y < chunkSize; y++) {
      const wy = y0 + y;
      const row = y * chunkSize;
      for (let x = 0; x < chunkSize; x++) {
        out[row + x] = renderPixel(world, x0 + x, wy);
      }
    }
    return out;
  }

  // Pre-build 128x128 seamless pixel-art Canvas patterns for ultra-fast razor-straight vector chunk rendering!
  let patternCache = null;
  function getPatterns(gctx) {
    if (patternCache) return patternCache;
    const makePat = (fn) => {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      const id = ctx.createImageData(128, 128);
      const u32 = new Uint32Array(id.data.buffer);
      for (let y = 0; y < 128; y++) {
        for (let x = 0; x < 128; x++) u32[y * 128 + x] = fn(x, y);
      }
      ctx.putImageData(id, 0, 0);
      return gctx.createPattern(c, 'repeat');
    };
    const snowGrass = (x, y) => {
      const h = hash2(x, y);
      if ((h & 63) === 0) return pack('#d7e6f4');
      if ((h & 31) === 1) return pack('#f5faff');
      return pack('#e7f1fa');
    };
    const snowPaver = (x, y) => {
      const u = x * 0.944 - y * 0.33 + 16384;
      const v = x * 0.33 + y * 0.944 + 16384;
      const row = Math.floor(v / 12);
      const uOff = u + (row & 1 ? 6 : 0);
      const col = Math.floor(uOff / 12);
      const lu = uOff - col * 12, lv = v - row * 12;
      if (lu < 0.95 || lv < 0.95) return pack('#a8bacb');
      if (lu < 1.9 || lv < 1.9) return pack('#f4faff');
      return (hash2(col, row) & 1) ? pack('#dde9f4') : pack('#d2e1ef');
    };
    const snowRoad = (x, y) => {
      const h = hash2(x, y) & 31;
      if (h === 0) return pack('#8c9db0');
      if (h === 1) return pack('#6d7d8f');
      return pack('#798a9c');
    };
    patternCache = {
      summer: {
        road: makePat(sampleAsphalt),
        paver: makePat(sampleGranitePaver),
        grass: makePat(sampleOliveGrass),
      },
      winter: {
        road: makePat(snowRoad),
        paver: makePat(snowPaver),
        grass: makePat(snowGrass),
      },
    };
    return patternCache;
  }

  function traceVisiblePolys(gctx, list, x0, y0, chunkSize) {
    const x1 = x0 + chunkSize, y1 = y0 + chunkSize;
    let count = 0;
    gctx.beginPath();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.x1 + 8 < x0 || p.x0 - 8 > x1 || p.y1 + 8 < y0 || p.y0 - 8 > y1) continue;
      const pts = p.pts;
      gctx.moveTo(pts[0][0] - x0, pts[0][1] - y0);
      for (let k = 1; k < pts.length; k++) gctx.lineTo(pts[k][0] - x0, pts[k][1] - y0);
      gctx.closePath();
      count++;
    }
    return count;
  }

  /**
   * Renders a 512x512 chunk directly onto a Canvas 2D context using razor-straight vector polygons for
   * plazas & lawns (ZERO wavy scalloped curbs!), 1x1 Sea of Stars organic water, and crisp tracks/courts.
   */
  function bakeChunkToCanvas(gctx, world, cx, cy, chunkSize = 512, isWinter = false) {
    const x0 = cx * chunkSize, y0 = cy * chunkSize;
    const x1 = x0 + chunkSize, y1 = y0 + chunkSize;
    const pat = getPatterns(gctx)[isWinter ? 'winter' : 'summer'];

    // 1. Base calm campus asphalt aligned seamlessly in world coordinates
    gctx.save();
    gctx.translate(-(x0 & 127), -(y0 & 127));
    gctx.fillStyle = pat.road;
    gctx.fillRect(x0 & 127, y0 & 127, chunkSize, chunkSize);
    gctx.restore();

    // 2. Razor-straight Granite Plazas + crisp 3px architectural granite trim
    if (traceVisiblePolys(gctx, paverPolygons, x0, y0, chunkSize) > 0) {
      gctx.save();
      gctx.lineJoin = 'bevel';
      gctx.strokeStyle = isWinter ? '#6c7e94' : '#384052';
      gctx.lineWidth = 4;
      gctx.stroke();
      gctx.strokeStyle = isWinter ? '#f4faff' : '#e6dfd0';
      gctx.lineWidth = 2;
      gctx.stroke();
      gctx.clip('evenodd');
      gctx.translate(-(x0 & 127), -(y0 & 127));
      gctx.fillStyle = pat.paver;
      gctx.fillRect(x0 & 127, y0 & 127, chunkSize, chunkSize);
      gctx.restore();
    }

    // 3. Razor-straight Vintage Olive Lawns + crisp 4px beveled granite curb (ZERO wavy bumps!)
    if (traceVisiblePolys(gctx, grassPolygons, x0, y0, chunkSize) > 0) {
      gctx.save();
      gctx.lineJoin = 'bevel';
      gctx.strokeStyle = isWinter ? '#66788e' : '#384052';
      gctx.lineWidth = 6;
      gctx.stroke();
      gctx.strokeStyle = isWinter ? '#d5e4f2' : '#c8bfac';
      gctx.lineWidth = 4;
      gctx.stroke();
      gctx.strokeStyle = isWinter ? '#f4faff' : '#e6dfd0';
      gctx.lineWidth = 2;
      gctx.stroke();
      gctx.clip('evenodd');
      gctx.translate(-(x0 & 127), -(y0 & 127));
      gctx.fillStyle = pat.grass;
      gctx.fillRect(x0 & 127, y0 & 127, chunkSize, chunkSize);
      gctx.restore();
    }

    // 4. Overlay 1x1 Sea of Stars emerald water + crisp tracks/courts only where this chunk intersects them
    let hasWaterOrSports = false;
    const tx0 = Math.max(0, Math.floor(x0 / worldPixelsPerTexel) - 3);
    const ty0 = Math.max(0, Math.floor(y0 / worldPixelsPerTexel) - 3);
    const tx1 = Math.min(w - 1, Math.ceil(x1 / worldPixelsPerTexel) + 3);
    const ty1 = Math.min(h - 1, Math.ceil(y1 / worldPixelsPerTexel) + 3);
    outer: for (let ty = ty0; ty <= ty1; ty++) {
      const row = ty * w;
      for (let tx = tx0; tx <= tx1; tx++) {
        if (waterBlur[row + tx] > 10) { hasWaterOrSports = true; break outer; }
      }
    }
    if (!hasWaterOrSports) {
      for (const f of world.tracks) {
        if (f.x1 >= x0 && f.x0 <= x1 && f.y1 >= y0 && f.y0 <= y1) { hasWaterOrSports = true; break; }
      }
    }
    if (!hasWaterOrSports) {
      for (const g of world.courts) {
        if (g.x1 >= x0 && g.x0 <= x1 && g.y1 >= y0 && g.y0 <= y1) { hasWaterOrSports = true; break; }
      }
    }

    if (hasWaterOrSports) {
      const img = gctx.getImageData(0, 0, chunkSize, chunkSize);
      const u32 = new Uint32Array(img.data.buffer);
      for (let y = 0; y < chunkSize; y++) {
        const wy = y0 + y;
        const row = y * chunkSize;
        for (let x = 0; x < chunkSize; x++) {
          const wx = x0 + x;
          const sp = world.sampleSportsPixel(wx, wy);
          if (sp) { u32[row + x] = sp; continue; }
          const cp = world.sampleCourtPixel(wx, wy);
          if (cp) { u32[row + x] = cp; continue; }
          const wVal = sampleField(waterBlur, wx, wy);
          if (wVal > 0.22) {
            if (wVal >= 0.60) {
              if (isWinter) {
                u32[row + x] = wVal >= 0.90 ? pack('#436c8a') : wVal >= 0.78 ? pack('#56819f') : wVal >= 0.68 ? pack('#6f9cb7') : pack('#90b8ce');
              } else {
                u32[row + x] = wVal >= 0.92 ? P_WATER[3]
                  : wVal >= 0.80 ? P_WATER[2]
                  : wVal >= 0.70 ? (((hash2(wx >> 1, wy >> 1) & 7) === 0) ? P_WATER[0] : P_WATER[1])
                  : (((hash2(wx >> 1, wy >> 1) & 15) === 0) ? P_WATER_FOAM : P_WATER[0]);
              }
            } else if (wVal >= 0.52) {
              u32[row + x] = ((wx + wy) & 3) === 0 ? (isWinter ? pack('#e6f4ff') : P_WATER_FOAM) : (isWinter ? pack('#97b2c4') : P_BANK.rim);
            } else if (wVal >= 0.36) {
              const along = Math.floor((wx * 0.7 + wy * 0.7) / 8);
              if (((wx + wy) % 8 === 0) && wVal > 0.40) u32[row + x] = P_BANK.joint;
              else u32[row + x] = isWinter ? pack('#d5e4ef') : ((along & 1) ? P_BANK.stoneA : P_BANK.stoneB);
            } else if (wVal >= 0.28) {
              u32[row + x] = isWinter ? pack('#eef5fb') : P_BANK.hi;
            } else {
              u32[row + x] = isWinter ? pack('#b6c9d8') : (((hash2(wx, wy) & 3) === 0) ? P_GRASS[1] : P_BANK.moss);
            }
          }
        }
      }
      gctx.putImageData(img, 0, 0);
    }
  }

  return Object.freeze({
    w,
    h,
    worldPixelsPerTexel,
    grassPolygons,
    paverPolygons,
    getTypeAtTexel,
    isWater,
    renderPixel,
    bakeChunkPixels,
    bakeChunkToCanvas,
  });
}

// =========================================================================
// Pure-Vector Architectural Map Framework Renderer (ZERO terrain.png noise!)
// =========================================================================

let sharedVectorPatternCache = null;
function getVectorPatterns(gctx) {
  if (sharedVectorPatternCache) return sharedVectorPatternCache;
  const makePat = (fn) => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const id = ctx.createImageData(128, 128);
    const u32 = new Uint32Array(id.data.buffer);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) u32[y * 128 + x] = fn(x, y);
    }
    ctx.putImageData(id, 0, 0);
    return gctx.createPattern(c, 'repeat');
  };
  const sampleBackdrop = (x, y) => {
    const h = hash2(x >> 1, y >> 1) & 15;
    if (h === 0) return pack('#788c7f');
    if (h === 1) return pack('#6c8073');
    return pack('#728679');
  };
  const sampleBackdropWinter = (x, y) => {
    const h = hash2(x >> 1, y >> 1) & 15;
    if (h === 0) return pack('#cedce8');
    if (h === 1) return pack('#bfd0df');
    return pack('#c7d6e4');
  };
  const sampleMunicipal = (x, y) => {
    const h = hash2(x, y) & 31;
    if (h === 0) return pack('#4b515e');
    if (h === 1) return pack('#393f4b');
    return (hash2(x >> 2, y >> 2) & 1) ? pack('#404654') : pack('#444b59');
  };
  const snowGrass = (x, y) => {
    const h = hash2(x, y);
    if ((h & 63) === 0) return pack('#d7e6f4');
    if ((h & 31) === 1) return pack('#f5faff');
    return pack('#e7f1fa');
  };
  const snowPaver = (x, y) => {
    const u = x * 0.944 - y * 0.33 + 16384;
    const v = x * 0.33 + y * 0.944 + 16384;
    const row = Math.floor(v / 12);
    const uOff = u + (row & 1 ? 6 : 0);
    const col = Math.floor(uOff / 12);
    const lu = uOff - col * 12, lv = v - row * 12;
    if (lu < 0.95 || lv < 0.95) return pack('#a8bacb');
    if (lu < 1.9 || lv < 1.9) return pack('#f4faff');
    return (hash2(col, row) & 1) ? pack('#dde9f4') : pack('#d2e1ef');
  };
  const snowRoad = (x, y) => {
    const h = hash2(x, y) & 31;
    if (h === 0) return pack('#8c9db0');
    if (h === 1) return pack('#6d7d8f');
    return pack('#798a9c');
  };
  sharedVectorPatternCache = {
    summer: {
      backdrop: makePat(sampleBackdrop),
      grass: makePat(sampleOliveGrass),
      paver: makePat(sampleGranitePaver),
      road: makePat(sampleAsphalt),
      municipal: makePat(sampleMunicipal),
    },
    winter: {
      backdrop: makePat(sampleBackdropWinter),
      grass: makePat(snowGrass),
      paver: makePat(snowPaver),
      road: makePat(snowRoad),
      municipal: makePat(snowRoad),
    },
  };
  return sharedVectorPatternCache;
}

function tracePolyLocal(gctx, pts, x0, y0) {
  gctx.moveTo(pts[0][0] - x0, pts[0][1] - y0);
  for (let i = 1; i < pts.length; i++) gctx.lineTo(pts[i][0] - x0, pts[i][1] - y0);
  gctx.closePath();
}

function tracePolylineLocal(gctx, pts, x0, y0) {
  gctx.moveTo(pts[0][0] - x0, pts[0][1] - y0);
  for (let i = 1; i < pts.length; i++) gctx.lineTo(pts[i][0] - x0, pts[i][1] - y0);
}

function fillClippedPattern(gctx, pattern, x0, y0, chunkSize) {
  gctx.save();
  gctx.clip();
  gctx.translate(-(x0 & 127), -(y0 & 127));
  gctx.fillStyle = pattern;
  gctx.fillRect(x0 & 127, y0 & 127, chunkSize, chunkSize);
  gctx.restore();
}

/**
 * Pure-vector architectural terrain field for the full tilted-15° NEEPU campus.
 * Zero terrain.png raster upscaling -> razor-straight roads, clean polygon lawns/plazas,
 * seamless curb intersections, smooth organic ponds, and exact mathematical sports tracks/courts.
 */
export function createVectorTerrainField(campusJson, world, { worldPixelsPerTexel = 4 } = {}) {
  const vectorMap = buildCampusVectorMap(campusJson);
  const w = Math.ceil((world ? world.width : 15840) / worldPixelsPerTexel);
  const h = Math.ceil((world ? world.height : 8400) / worldPixelsPerTexel);

  function getTypeAtTexel(tx, ty) {
    const wx = (tx + 0.5) * worldPixelsPerTexel;
    const wy = (ty + 0.5) * worldPixelsPerTexel;
    return vectorMap.classifyPoint(wx, wy);
  }

  function isWater(wx, wy) {
    return vectorMap.isPointInWater(wx, wy);
  }

  function renderPixel(wRef, wx, wy) {
    if (wRef) {
      const sp = wRef.sampleSportsPixel(wx, wy);
      if (sp) return sp;
      const cp = wRef.sampleCourtPixel(wx, wy);
      if (cp) return cp;
    }
    const kind = vectorMap.classifyPoint(wx, wy);
    if (kind === T_WATER) return P_WATER[1];
    if (kind === T_ROAD) return sampleAsphalt(wx, wy);
    if (kind === T_PAVER) return sampleGranitePaver(wx, wy);
    if (kind === T_GRASS) return sampleOliveGrass(wx, wy);
    return pack('#728679');
  }

  function bakeChunkPixels(wRef, cx, cy, chunkSize = 512) {
    const out = new Uint32Array(chunkSize * chunkSize);
    const x0 = cx * chunkSize, y0 = cy * chunkSize;
    for (let y = 0; y < chunkSize; y++) {
      const wy = y0 + y;
      const row = y * chunkSize;
      for (let x = 0; x < chunkSize; x++) out[row + x] = renderPixel(wRef, x0 + x, wy);
    }
    return out;
  }

  function bakeChunkToCanvas(gctx, wRef, cx, cy, chunkSize = 512, isWinter = false) {
    const x0 = cx * chunkSize, y0 = cy * chunkSize;
    const x1 = x0 + chunkSize, y1 = y0 + chunkSize;
    const pat = getVectorPatterns(gctx)[isWinter ? 'winter' : 'summer'];
    const pad = 24;

    // 0. Calm off-campus sage/slate backdrop
    gctx.save();
    gctx.translate(-(x0 & 127), -(y0 & 127));
    gctx.fillStyle = pat.backdrop;
    gctx.fillRect(x0 & 127, y0 & 127, chunkSize, chunkSize);
    gctx.restore();

    // 1. Crisp 3-campus olive lawn base polygons (living / west / east)
    let hasRegion = false;
    gctx.beginPath();
    for (const rg of vectorMap.regions) {
      if (rg.x1 + pad < x0 || rg.x0 - pad > x1 || rg.y1 + pad < y0 || rg.y0 - pad > y1) continue;
      tracePolyLocal(gctx, rg.pts, x0, y0);
      hasRegion = true;
    }
    if (hasRegion) {
      gctx.save();
      fillClippedPattern(gctx, pat.grass, x0, y0, chunkSize);
      gctx.lineJoin = 'miter';
      gctx.strokeStyle = isWinter ? '#788ca0' : '#35483a';
      gctx.lineWidth = 4;
      gctx.stroke();
      gctx.restore();
    }

    // 2. Crisp straight-edged granite plazas & parking aprons
    let hasPlaza = false;
    gctx.beginPath();
    for (const pl of vectorMap.plazas) {
      if (pl.x1 + pad < x0 || pl.x0 - pad > x1 || pl.y1 + pad < y0 || pl.y0 - pad > y1) continue;
      tracePolyLocal(gctx, pl.pts, x0, y0);
      hasPlaza = true;
    }
    if (hasPlaza) {
      gctx.save();
      gctx.lineJoin = 'bevel';
      gctx.strokeStyle = isWinter ? '#76899e' : '#384052';
      gctx.lineWidth = 4;
      gctx.stroke();
      gctx.strokeStyle = isWinter ? '#eff7ff' : '#e6dfd0';
      gctx.lineWidth = 2;
      gctx.stroke();
      fillClippedPattern(gctx, pat.paver, x0, y0, chunkSize);
      gctx.restore();
    }

    // 3. Unified Seamless Straight Road Network (all curbs first, then all asphalt on top -> ZERO intersection seams!)
    const visRoads = [];
    for (const r of vectorMap.roads) {
      if (r.x1 + pad < x0 || r.x0 - pad > x1 || r.y1 + pad < y0 || r.y0 - pad > y1) continue;
      visRoads.push(r);
    }
    const visRoundabouts = vectorMap.roundabouts.filter(
      (rb) => rb.center[0] + rb.outerR + pad >= x0 && rb.center[0] - rb.outerR - pad <= x1 &&
              rb.center[1] + rb.outerR + pad >= y0 && rb.center[1] - rb.outerR - pad <= y1
    );

    if (visRoads.length > 0 || visRoundabouts.length > 0) {
      gctx.save();
      gctx.lineCap = 'round';
      gctx.lineJoin = 'round';

      // Pass 3A: Dark gutter edge
      gctx.strokeStyle = isWinter ? '#66788e' : '#384052';
      for (const r of visRoads) {
        gctx.beginPath();
        tracePolylineLocal(gctx, r.pts, x0, y0);
        gctx.lineWidth = r.width + 8;
        gctx.stroke();
      }
      for (const rb of visRoundabouts) {
        gctx.beginPath();
        gctx.arc(rb.center[0] - x0, rb.center[1] - y0, rb.outerR + 4, 0, Math.PI * 2);
        gctx.fillStyle = isWinter ? '#66788e' : '#384052';
        gctx.fill();
      }

      // Pass 3B: Crisp granite curb body
      gctx.strokeStyle = isWinter ? '#d5e4f2' : '#c8bfac';
      for (const r of visRoads) {
        gctx.beginPath();
        tracePolylineLocal(gctx, r.pts, x0, y0);
        gctx.lineWidth = r.width + 5;
        gctx.stroke();
      }
      for (const rb of visRoundabouts) {
        gctx.beginPath();
        gctx.arc(rb.center[0] - x0, rb.center[1] - y0, rb.outerR + 2.5, 0, Math.PI * 2);
        gctx.fillStyle = isWinter ? '#d5e4f2' : '#c8bfac';
        gctx.fill();
      }

      // Pass 3C: Crisp curb highlight bevel
      gctx.strokeStyle = isWinter ? '#f4faff' : '#e6dfd0';
      for (const r of visRoads) {
        gctx.beginPath();
        tracePolylineLocal(gctx, r.pts, x0, y0);
        gctx.lineWidth = r.width + 2.2;
        gctx.stroke();
      }

      // Pass 3D: Road asphalt surface (world-aligned pixel pattern!)
      gctx.save();
      gctx.translate(-(x0 & 127), -(y0 & 127));
      for (const r of visRoads) {
        gctx.beginPath();
        const ox = x0 - (x0 & 127), oy = y0 - (y0 & 127);
        tracePolylineLocal(gctx, r.pts, ox, oy);
        gctx.strokeStyle = r.kind === 'municipal' ? pat.municipal : pat.road;
        gctx.lineWidth = r.width;
        gctx.stroke();
      }
      for (const rb of visRoundabouts) {
        gctx.beginPath();
        const ox = x0 - (x0 & 127), oy = y0 - (y0 & 127);
        gctx.arc(rb.center[0] - ox, rb.center[1] - oy, rb.outerR, 0, Math.PI * 2);
        gctx.fillStyle = pat.road;
        gctx.fill();
      }
      gctx.restore();

      // Pass 3E: Crisp municipal road dashed centerlines
      gctx.strokeStyle = isWinter ? 'rgba(244, 250, 255, 0.72)' : 'rgba(232, 226, 206, 0.68)';
      gctx.lineWidth = 2.5;
      gctx.setLineDash([28, 22]);
      for (const r of visRoads) {
        if (r.kind !== 'municipal') continue;
        gctx.beginPath();
        tracePolylineLocal(gctx, r.pts, x0, y0);
        gctx.stroke();
      }
      gctx.setLineDash([]);
      gctx.restore();
    }

    // 4. Crisp Road Median Islands, Roundabout Center Island, & 苏园/二教 Architectural Accent Lawns
    let hasAccent = false;
    gctx.beginPath();
    for (const poly of vectorMap.medians) {
      if (poly.x1 + pad < x0 || poly.x0 - pad > x1 || poly.y1 + pad < y0 || poly.y0 - pad > y1) continue;
      tracePolyLocal(gctx, poly.pts, x0, y0);
      hasAccent = true;
    }
    for (const poly of vectorMap.accentLawns) {
      if (poly.x1 + pad < x0 || poly.x0 - pad > x1 || poly.y1 + pad < y0 || poly.y0 - pad > y1) continue;
      tracePolyLocal(gctx, poly.pts, x0, y0);
      hasAccent = true;
    }
    for (const rb of visRoundabouts) {
      gctx.moveTo(rb.center[0] - x0 + rb.innerR, rb.center[1] - y0);
      gctx.arc(rb.center[0] - x0, rb.center[1] - y0, rb.innerR, 0, Math.PI * 2);
      hasAccent = true;
    }
    if (hasAccent) {
      gctx.save();
      gctx.lineJoin = 'bevel';
      gctx.strokeStyle = isWinter ? '#66788e' : '#384052';
      gctx.lineWidth = 5;
      gctx.stroke();
      gctx.strokeStyle = isWinter ? '#d5e4f2' : '#c8bfac';
      gctx.lineWidth = 3;
      gctx.stroke();
      fillClippedPattern(gctx, pat.grass, x0, y0, chunkSize);
      gctx.restore();
    }

    // 5. Natural Organic Water Ponds (Sea of Stars 4-tier emerald depth + mossy stone bank)
    for (const pond of vectorMap.ponds) {
      if (pond.x1 + pad < x0 || pond.x0 - pad > x1 || pond.y1 + pad < y0 || pond.y0 - pad > y1) continue;
      gctx.save();
      gctx.lineJoin = 'round';
      gctx.beginPath();
      tracePolyLocal(gctx, pond.pts, x0, y0);
      // Outer mossy edge & stone rim
      gctx.strokeStyle = isWinter ? '#b6c9d8' : '#466845';
      gctx.lineWidth = 14;
      gctx.stroke();
      gctx.strokeStyle = isWinter ? '#d5e4ef' : '#b8ac94';
      gctx.lineWidth = 9;
      gctx.stroke();
      gctx.strokeStyle = isWinter ? '#eef5fb' : '#d7ccb5';
      gctx.lineWidth = 4;
      gctx.stroke();
      // Shallow water base fill
      gctx.fillStyle = isWinter ? '#90b8ce' : '#439691';
      gctx.fill();
      // Clipped inward concentric depth bands (Sea of Stars layered look)
      gctx.clip();
      gctx.fillStyle = isWinter ? '#6f9cb7' : '#2a747d';
      gctx.fillRect(0, 0, chunkSize, chunkSize);
      gctx.beginPath();
      tracePolyLocal(gctx, pond.pts, x0, y0);
      gctx.strokeStyle = isWinter ? '#90b8ce' : '#439691';
      gctx.lineWidth = 14;
      gctx.stroke();
      gctx.strokeStyle = isWinter ? '#e6f4ff' : '#c6f4ea';
      gctx.lineWidth = 2.5;
      gctx.stroke();
      // Deep inner pocket (shifted slightly toward center via clip)
      gctx.beginPath();
      const cxP = (pond.x0 + pond.x1) * 0.5, cyP = (pond.y0 + pond.y1) * 0.5;
      const innerPts = pond.pts.map(([px, py]) => [cxP + (px - cxP) * 0.62, cyP + (py - cyP) * 0.62]);
      tracePolyLocal(gctx, innerPts, x0, y0);
      gctx.fillStyle = isWinter ? '#56819f' : '#1f5e6e';
      gctx.fill();
      gctx.restore();
    }

    // 6. East Campus Ice Rink (冰场)
    const ir = vectorMap.iceRink;
    if (ir && ir.x1 + pad >= x0 && ir.x0 - pad <= x1 && ir.y1 + pad >= y0 && ir.y0 - pad <= y1) {
      gctx.save();
      gctx.beginPath();
      tracePolyLocal(gctx, ir.pts, x0, y0);
      gctx.fillStyle = isWinter ? '#d8eef9' : '#9ccce0';
      gctx.fill();
      gctx.strokeStyle = '#3a4250';
      gctx.lineWidth = 4;
      gctx.stroke();
      gctx.strokeStyle = '#f4f1e4';
      gctx.lineWidth = 2;
      gctx.stroke();
      gctx.restore();
    }

    // 7. Campus Perimeter Walls (clean crisp architectural wall segments, leaving gates open)
    let hasWall = false;
    gctx.beginPath();
    for (const seg of vectorMap.wallSegments) {
      if (seg.x1 < x0 || seg.x0 > x1 || seg.y1 < y0 || seg.y0 > y1) continue;
      gctx.moveTo(seg.a[0] - x0, seg.a[1] - y0);
      gctx.lineTo(seg.b[0] - x0, seg.b[1] - y0);
      hasWall = true;
    }
    if (hasWall) {
      gctx.save();
      gctx.lineCap = 'square';
      gctx.strokeStyle = isWinter ? '#5b6c80' : '#353b4a';
      gctx.lineWidth = 7;
      gctx.stroke();
      gctx.strokeStyle = isWinter ? '#d7e4f0' : '#c6baa4';
      gctx.lineWidth = 3.5;
      gctx.stroke();
      gctx.restore();
    }

    // 8. Mathematical Sports Tracks (2) & Courts (9 groups) — crisp 1x1 pixel overlay only where intersecting
    if (wRef) {
      let hasSports = false;
      for (const f of wRef.tracks) {
        if (f.x1 >= x0 && f.x0 <= x1 && f.y1 >= y0 && f.y0 <= y1) { hasSports = true; break; }
      }
      if (!hasSports) {
        for (const g of wRef.courts) {
          if (g.x1 >= x0 && g.x0 <= x1 && g.y1 >= y0 && g.y0 <= y1) { hasSports = true; break; }
        }
      }
      if (hasSports) {
        const img = gctx.getImageData(0, 0, chunkSize, chunkSize);
        const u32 = new Uint32Array(img.data.buffer);
        for (let y = 0; y < chunkSize; y++) {
          const wy = y0 + y;
          const row = y * chunkSize;
          for (let x = 0; x < chunkSize; x++) {
            const wx = x0 + x;
            const sp = wRef.sampleSportsPixel(wx, wy);
            if (sp) { u32[row + x] = sp; continue; }
            const cp = wRef.sampleCourtPixel(wx, wy);
            if (cp) { u32[row + x] = cp; }
          }
        }
        gctx.putImageData(img, 0, 0);
      }
    }
  }

  return Object.freeze({
    w,
    h,
    worldPixelsPerTexel,
    vectorMap,
    getTypeAtTexel,
    isWater,
    renderPixel,
    bakeChunkPixels,
    bakeChunkToCanvas,
  });
}

/**
 * Draws all 52 campus.json buildings as clean, flat, reserved empty building lots
 * (warm blueprint pad + crisp dashed architectural outline + building name label).
 */
export function drawReservedBuildingLots(ctx, world, camX0, camY0, viewW, viewH, mode = 'day') {
  const isNight = mode === 'night';
  const isWinter = mode === 'winter';
  const x1 = camX0 + viewW, y1 = camY0 + viewH;

  ctx.save();
  for (let i = 0; i < world.buildings.length; i++) {
    const b = world.buildings[i];
    if (b.x1 < camX0 - 8 || b.x0 > x1 + 8 || b.y1 < camY0 - 8 || b.y0 > y1 + 8) continue;

    ctx.beginPath();
    for (let r = 0; r < b.rings.length; r++) {
      const ring = b.rings[r];
      if (!ring || ring.length < 3) continue;
      ctx.moveTo(ring[0][0] - camX0, ring[0][1] - camY0);
      for (let k = 1; k < ring.length; k++) ctx.lineTo(ring[k][0] - camX0, ring[k][1] - camY0);
      ctx.closePath();
    }

    // Subtle reserved-lot fill
    ctx.fillStyle = isNight
      ? 'rgba(180, 174, 156, 0.22)'
      : isWinter
        ? 'rgba(225, 234, 244, 0.58)'
        : 'rgba(232, 224, 206, 0.62)';
    ctx.fill('evenodd');

    // Clean architectural dashed lot boundary
    ctx.strokeStyle = isNight ? 'rgba(232, 195, 116, 0.72)' : 'rgba(66, 74, 88, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Building name centered on main footprint
    const cx = Math.round(b.centroid[0] - camX0);
    const cy = Math.round(b.centroid[1] - camY0);
    if (cx >= -60 && cx <= viewW + 60 && cy >= -20 && cy <= viewH + 20) {
      ctx.font = '600 9px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isNight ? 'rgba(16, 20, 30, 0.85)' : 'rgba(248, 245, 236, 0.88)';
      ctx.fillText(b.name, cx + 1, cy + 1);
      ctx.fillStyle = isNight ? '#f0d798' : '#2a303c';
      ctx.fillText(b.name, cx, cy);
    }
  }
  ctx.restore();
}

/**
 * Renders a crisp full-campus bird's-eye map framework overview (15840x8400 fit into dstW x dstH)
 * so the user can inspect the entire campus road/lawn/plaza layout at normal map scale.
 */
export function drawVectorOverview(ctx, vectorMap, world, dstW, dstH, isWinter = false, playerPos = null) {
  const scale = Math.min((dstW - 24) / world.width, (dstH - 24) / world.height);
  const ox = Math.floor((dstW - world.width * scale) * 0.5);
  const oy = Math.floor((dstH - world.height * scale) * 0.5);

  ctx.save();
  ctx.fillStyle = isWinter ? '#c7d6e4' : '#728679';
  ctx.fillRect(0, 0, dstW, dstH);

  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  const tracePoly = (pts) => {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  };
  const traceLine = (pts) => {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  };

  // 1. Campus regions
  ctx.beginPath();
  for (const rg of vectorMap.regions) tracePoly(rg.pts);
  ctx.fillStyle = isWinter ? '#e7f1fa' : '#5b8350';
  ctx.fill();
  ctx.strokeStyle = isWinter ? '#788ca0' : '#35483a';
  ctx.lineWidth = 18;
  ctx.stroke();

  // 2. Plazas
  ctx.beginPath();
  for (const pl of vectorMap.plazas) tracePoly(pl.pts);
  ctx.fillStyle = isWinter ? '#d5e2ee' : '#d2c9b5';
  ctx.fill();

  // 3. Roads (curbs then asphalt)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = isWinter ? '#cbdbe9' : '#c8bfac';
  for (const r of vectorMap.roads) {
    ctx.beginPath();
    traceLine(r.pts);
    ctx.lineWidth = r.width + 16;
    ctx.stroke();
  }
  for (const r of vectorMap.roads) {
    ctx.beginPath();
    traceLine(r.pts);
    ctx.strokeStyle = r.kind === 'municipal'
      ? (isWinter ? '#6c7e90' : '#404654')
      : (isWinter ? '#7d8fa2' : '#505664');
    ctx.lineWidth = r.width;
    ctx.stroke();
  }
  for (const rb of vectorMap.roundabouts) {
    ctx.beginPath();
    ctx.arc(rb.center[0], rb.center[1], rb.outerR, 0, Math.PI * 2);
    ctx.fillStyle = isWinter ? '#7d8fa2' : '#505664';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rb.center[0], rb.center[1], rb.innerR, 0, Math.PI * 2);
    ctx.fillStyle = isWinter ? '#e7f1fa' : '#5b8350';
    ctx.fill();
  }
  // Municipal dashed centerlines
  ctx.strokeStyle = 'rgba(244, 241, 228, 0.72)';
  ctx.lineWidth = 10;
  ctx.setLineDash([64, 52]);
  for (const r of vectorMap.roads) {
    if (r.kind !== 'municipal') continue;
    ctx.beginPath();
    traceLine(r.pts);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // 4. Medians & accent lawns
  ctx.beginPath();
  for (const m of vectorMap.medians) tracePoly(m.pts);
  for (const a of vectorMap.accentLawns) tracePoly(a.pts);
  ctx.fillStyle = isWinter ? '#e7f1fa' : '#5b8350';
  ctx.fill();

  // 5. Ponds
  ctx.beginPath();
  for (const p of vectorMap.ponds) tracePoly(p.pts);
  ctx.fillStyle = isWinter ? '#6f9cb7' : '#2a747d';
  ctx.fill();

  // 6. Ice rink, tracks, courts
  ctx.beginPath();
  tracePoly(vectorMap.iceRink.pts);
  ctx.fillStyle = '#9ccce0';
  ctx.fill();
  for (const t of world.tracks) {
    ctx.beginPath();
    tracePoly(t.edges.map((e) => [e.x, e.y]));
    ctx.fillStyle = '#b65c44';
    ctx.fill();
  }
  for (const c of world.courts) {
    ctx.beginPath();
    tracePoly([c.a, [c.a[0] + c.ux, c.a[1] + c.uy], [c.a[0] + c.ux + c.vx, c.a[1] + c.uy + c.vy], [c.a[0] + c.vx, c.a[1] + c.vy]]);
    ctx.fillStyle = c.type === 'tennis' ? '#4482ba' : '#3a7a6c';
    ctx.fill();
  }

  // 7. Reserved Empty Building Lots
  for (const b of world.buildings) {
    ctx.beginPath();
    for (const ring of b.rings) tracePoly(ring);
    ctx.fillStyle = isWinter ? 'rgba(235,243,250,0.8)' : 'rgba(236, 228, 210, 0.85)';
    ctx.fill('evenodd');
    ctx.strokeStyle = '#5c6474';
    ctx.lineWidth = 10;
    ctx.stroke();
  }

  // 8. Player indicator dot
  if (playerPos) {
    ctx.beginPath();
    ctx.arc(playerPos.x, playerPos.y, 95, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#fff9e6';
    ctx.lineWidth = 28;
    ctx.stroke();
  }

  ctx.restore();
  return { scale, ox, oy };
}
