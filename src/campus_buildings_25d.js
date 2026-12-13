/* 云上东电 · 52 栋斜 15° 建筑纯 Canvas 2D 2.5D 像素楼宇渲染器
 * (src/campus_buildings_25d.js)
 *
 * 设计约束：
 * - 楼体底面严格复用 campus.json 的 b.rings（不做任何轮廓变形）；只在屏幕 Y 轴向上挤出立面。
 * - 纯函数 + 原生 Canvas 2D，零 DOM / 零第三方依赖，可在浏览器与 Node 单测中直接导入。
 * - 视口内建筑按“楼体最南 Y”从北到南排序；先全球投影，再按序绘制立面 / 窗 / 门拱 / 屋顶。
 * - 配色遵循 docs/ART_STYLE_HANDOFF.md：暖砂岩 / 红砖 / 学术灰、东南冷蓝紫投影、
 *   Eastward 暖金夜窗、冬季 #f4faff / #cee0f4 覆雪。
 */

const FLOOR_PX = 14;

export const BUILDING_HEIGHT_MIN = 28;
export const BUILDING_HEIGHT_MAX = 120;
export const BUILDING_SHADOW_COLOR = 'rgba(24, 34, 72, 0.44)';
export const BUILDING_DOOR_DARK = '#10151f';
export const BUILDING_SNOW_LIGHT = '#f4faff';
export const BUILDING_SNOW_SHADE = '#cee0f4';
export const BUILDING_GLOW_AMBER = '#ffb64a';
export const BUILDING_GLOW_GOLD = '#ffe08a';

const MODES = ['day', 'dusk', 'night', 'winter'];
const SHADOW_DX = 12;
const SHADOW_DY = 16;
const CULL_PAD_LEFT = 16;
const CULL_PAD_RIGHT = 24;
const CULL_PAD_BOTTOM = 24;
const CULL_PAD_TOP = 20;

/* ------------------------------------------------------------------ */
/* 颜色工具（只在调色板初始化与少量模式色计算时使用）                  */
/* ------------------------------------------------------------------ */

function hexToRgb(hex) {
  let s = String(hex || '#000000');
  if (s[0] === '#') s = s.slice(1);
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  const n = parseInt(s, 16);
  if (!Number.isFinite(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const channel = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + channel(r) + channel(g) + channel(b);
}

function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(
    ca[0] + (cb[0] - ca[0]) * k,
    ca[1] + (cb[1] - ca[1]) * k,
    ca[2] + (cb[2] - ca[2]) * k,
  );
}

function shadeHex(hex, factor) {
  const c = hexToRgb(hex);
  return rgbToHex(c[0] * factor, c[1] * factor, c[2] * factor);
}

/* ------------------------------------------------------------------ */
/* 建筑材质族：暖砂岩 / 红砖 / 学术灰                                   */
/* ------------------------------------------------------------------ */

const FAMILY_BASES = {
  sandstone: {
    wallLit: '#d9c39d',
    wallShade: '#ae9878',
    wallNeutral: '#c7b28e',
    trim: '#f1e4c7',
    trimShade: '#c9b48f',
    cornice: '#e6d5b4',
    plinth: '#6e6557',
    roof: '#b5a17f',
    roofShade: '#91805f',
    parapet: '#ddc9a5',
  },
  brick: {
    wallLit: '#b96b4f',
    wallShade: '#8e4c39',
    wallNeutral: '#a95f46',
    trim: '#e8d5b6',
    trimShade: '#c4a37d',
    cornice: '#d7b995',
    plinth: '#6a5045',
    roof: '#8b6854',
    roofShade: '#6d4f3f',
    parapet: '#cfae8a',
  },
  academic: {
    wallLit: '#bdc2ca',
    wallShade: '#9098a5',
    wallNeutral: '#aab0ba',
    trim: '#e4e8ee',
    trimShade: '#b8c0ca',
    cornice: '#c9d0d8',
    plinth: '#5f6570',
    roof: '#8d949e',
    roofShade: '#6c7480',
    parapet: '#c7ced8',
  },
};

const KIND_FAMILY = {
  dorm: 'brick',
  canteen: 'brick',
  teaching: 'sandstone',
  library: 'sandstone',
  service: 'sandstone',
  lab: 'academic',
  gym: 'academic',
};

function makePalette(base, mode) {
  const p = { ...base };
  if (mode === 'dusk') {
    p.wallLit = mixHex(base.wallLit, '#c8927c', 0.16);
    p.wallShade = mixHex(base.wallShade, '#9b6c63', 0.18);
    p.wallNeutral = mixHex(base.wallNeutral, '#b67f6a', 0.14);
    p.trim = mixHex(base.trim, '#f0c89a', 0.12);
    p.trimShade = mixHex(base.trimShade, '#c79a73', 0.15);
    p.cornice = mixHex(base.cornice, '#dfae7e', 0.14);
    p.roof = mixHex(base.roof, '#b9794f', 0.16);
    p.roofShade = mixHex(base.roofShade, '#8b5e43', 0.18);
    p.parapet = mixHex(base.parapet, '#e0b37e', 0.14);
  } else if (mode === 'night') {
    p.wallLit = shadeHex(mixHex(base.wallLit, '#353e72', 0.55), 0.8);
    p.wallShade = shadeHex(mixHex(base.wallShade, '#2b315e', 0.66), 0.78);
    p.wallNeutral = shadeHex(mixHex(base.wallNeutral, '#303863', 0.6), 0.79);
    p.trim = mixHex(base.trim, '#59608a', 0.55);
    p.trimShade = mixHex(base.trimShade, '#3f466e', 0.6);
    p.cornice = mixHex(base.cornice, '#4a5179', 0.58);
    p.plinth = '#242a3c';
    p.roof = shadeHex(mixHex(base.roof, '#2f355e', 0.62), 0.82);
    p.roofShade = shadeHex(mixHex(base.roofShade, '#242a4f', 0.66), 0.8);
    p.parapet = mixHex(base.parapet, '#3b426a', 0.65);
  } else if (mode === 'winter') {
    p.wallLit = mixHex(base.wallLit, '#c6d5e4', 0.12);
    p.wallShade = mixHex(base.wallShade, '#9fb4c9', 0.14);
    p.wallNeutral = mixHex(base.wallNeutral, '#b3c5d6', 0.13);
    p.trim = mixHex(base.trim, '#eaf6ff', 0.4);
    p.trimShade = mixHex(base.trimShade, '#c7d8e8', 0.35);
    p.cornice = BUILDING_SNOW_SHADE;
    p.roof = BUILDING_SNOW_LIGHT;
    p.roofShade = BUILDING_SNOW_SHADE;
    p.parapet = BUILDING_SNOW_SHADE;
  }
  return p;
}

const PALETTES = {};
for (const family of Object.keys(FAMILY_BASES)) {
  PALETTES[family] = {};
  for (const mode of MODES) PALETTES[family][mode] = makePalette(FAMILY_BASES[family], mode);
}

const WINDOW_STYLES = {
  day: {
    frame: '#2b3442',
    glass: '#7a99ad',
    glassShade: '#5b788d',
    gloss: '#d9ecf2',
    sill: '#d8c9a8',
  },
  dusk: {
    frame: '#332e33',
    glass: '#a97a58',
    glassShade: '#7e5a44',
    gloss: '#f2c186',
    sill: '#c59a6d',
  },
  night: {
    frame: '#141a26',
    glass: '#202b3d',
    glassShade: '#151e2d',
    gloss: '#31435c',
    sill: '#2d3646',
  },
  winter: {
    frame: '#374150',
    glass: '#7f9fb3',
    glassShade: '#5e7e95',
    gloss: '#e6f6ff',
    sill: BUILDING_SNOW_LIGHT,
  },
};

/* ------------------------------------------------------------------ */
/* 几何工具                                                            */
/* ------------------------------------------------------------------ */

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function ringArea(ring) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % ring.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

function ringBounds(ring) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let sx = 0;
  let sy = 0;
  for (const [x, y] of ring) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
    sx += x;
    sy += y;
  }
  return { x0, y0, x1, y1, centroid: [sx / ring.length, sy / ring.length] };
}

function addPoint(ctx, x, y, ox, oy) {
  ctx.lineTo(Math.round(x + ox), Math.round(y + oy));
}

function addRingPath(ctx, ring, dx, dy, ox, oy) {
  if (!ring || ring.length < 3) return;
  ctx.moveTo(Math.round(ring[0][0] + dx + ox), Math.round(ring[0][1] + dy + oy));
  for (let i = 1; i < ring.length; i++) {
    ctx.lineTo(Math.round(ring[i][0] + dx + ox), Math.round(ring[i][1] + dy + oy));
  }
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/* 建筑几何缓存（WeakMap：不修改 world / b.rings）                     */
/* ------------------------------------------------------------------ */

const GEOMETRY_CACHE = new WeakMap();
const SEED_CACHE = new WeakMap();

export function buildingHeight(floors) {
  const f = Number(floors);
  const safeFloors = Number.isFinite(f) ? Math.max(0, f) : 3;
  return clamp(Math.round(safeFloors * FLOOR_PX), BUILDING_HEIGHT_MIN, BUILDING_HEIGHT_MAX);
}

function getGeometry(building) {
  const cached = GEOMETRY_CACHE.get(building);
  if (cached) return cached;

  const ringInfos = [];
  const sourceRings = Array.isArray(building.rings) ? building.rings : [];
  for (let index = 0; index < sourceRings.length; index++) {
    const ring = sourceRings[index];
    if (!Array.isArray(ring) || ring.length < 3) continue;
    const bbox = ringBounds(ring);
    ringInfos.push({
      index,
      ring,
      bbox,
      centroid: bbox.centroid,
      area: ringArea(ring),
      holes: [],
      isHole: false,
    });
  }

  // 负面积环若完全落在某个正面积环内，则视为天井 / 内院（不单独挤出实体）。
  for (const info of ringInfos) {
    if (info.area >= 0) continue;
    let parent = null;
    for (const other of ringInfos) {
      if (other === info || other.area <= 0) continue;
      if (!pointInRing(info.centroid[0], info.centroid[1], other.ring)) continue;
      if (!parent || other.area < parent.area) parent = other;
    }
    if (parent) {
      parent.holes.push(info.ring);
      info.isHole = true;
    }
  }

  const solids = ringInfos.filter((info) => !info.isHole);
  const visibleEdges = [];
  let seq = 0;
  for (const solid of solids) {
    const ring = solid.ring;
    const sign = solid.area >= 0 ? 1 : -1;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      const edgeSeq = seq++;
      if (len < 3) continue;
      // 屏幕坐标 Y 向下；沿轮廓外法线只保留朝向镜头（南侧）的立面。
      const nx = (sign * dy) / len;
      const ny = (sign * -dx) / len;
      if (ny <= 0.05) continue;
      const sun = nx * 0.5 + ny * 0.87;
      const tone = sun > 0.62 ? 'lit' : sun > 0.45 ? 'neutral' : 'shade';
      visibleEdges.push({
        a,
        b,
        len,
        nx,
        ny,
        tone,
        ringIndex: solid.index,
        seq: edgeSeq,
        midY: (a[1] + b[1]) / 2,
      });
    }
  }
  visibleEdges.sort((p, q) => p.midY - q.midY || p.a[0] - q.a[0]);

  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const info of ringInfos) {
    if (info.bbox.x0 < x0) x0 = info.bbox.x0;
    if (info.bbox.y0 < y0) y0 = info.bbox.y0;
    if (info.bbox.x1 > x1) x1 = info.bbox.x1;
    if (info.bbox.y1 > y1) y1 = info.bbox.y1;
  }
  if (!Number.isFinite(x0)) {
    x0 = 0;
    y0 = 0;
    x1 = 0;
    y1 = 0;
  }

  const geometry = {
    solids,
    holes: ringInfos.filter((info) => info.isHole),
    visibleEdges,
    bounds: { x0, y0, x1, y1 },
    height: buildingHeight(building.floors),
    floors: Math.max(1, Math.round(Number(building.floors) || 3)),
  };
  GEOMETRY_CACHE.set(building, geometry);
  return geometry;
}

function seedOf(building) {
  const cached = SEED_CACHE.get(building);
  if (cached !== undefined) return cached;
  const text = String(building.id || '');
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= (Number(building.floors) || 3) * 2654435761;
  h >>>= 0;
  SEED_CACHE.set(building, h);
  return h;
}

function isLitWindow(seed, edgeSeq, floor, col) {
  let h = seed ^ Math.imul(edgeSeq + 1, 0x9e3779b1);
  h ^= Math.imul(floor + 1, 0x85ebca6b);
  h ^= Math.imul(col + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  h = (h ^ (h >>> 16)) >>> 0;
  return h % 100 < 54;
}

/* ------------------------------------------------------------------ */
/* 视口剔除 + Y-sort                                                   */
/* ------------------------------------------------------------------ */

export function collectVisibleBuildings(world, camX0, camY0, viewW, viewH) {
  const result = [];
  if (!world || !Array.isArray(world.buildings)) return result;
  const x = Number(camX0);
  const y = Number(camY0);
  const w = Number(viewW);
  const h = Number(viewH);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return result;
  const vx0 = Number.isFinite(x) ? x : 0;
  const vy0 = Number.isFinite(y) ? y : 0;
  const vx1 = vx0 + w;
  const vy1 = vy0 + h;

  for (const building of world.buildings) {
    if (!building || !Array.isArray(building.rings) || building.rings.length === 0) continue;
    const geo = getGeometry(building);
    const left = geo.bounds.x0 - CULL_PAD_LEFT;
    const right = geo.bounds.x1 + CULL_PAD_RIGHT;
    const top = geo.bounds.y0 - geo.height - CULL_PAD_TOP;
    const bottom = geo.bounds.y1 + CULL_PAD_BOTTOM;
    if (right < vx0 || left > vx1 || bottom < vy0 || top > vy1) continue;
    result.push(building);
  }

  result.sort((a, b) => {
    const ga = getGeometry(a);
    const gb = getGeometry(b);
    const south = ga.bounds.y1 - gb.bounds.y1;
    if (south !== 0) return south;
    const west = ga.bounds.x0 - gb.bounds.x0;
    if (west !== 0) return west;
    const ida = String(a.id || '');
    const idb = String(b.id || '');
    return ida < idb ? -1 : ida > idb ? 1 : 0;
  });
  return result;
}

/* ------------------------------------------------------------------ */
/* 投影四边形 / 门洞识别                                               */
/* ------------------------------------------------------------------ */

function addWallQuad(ctx, edge, u0, u1, z0, z1, ox, oy) {
  const { a, b } = edge;
  const ax = a[0];
  const ay = a[1];
  const dx = b[0] - ax;
  const dy = b[1] - ay;
  const point = (u, z) => [ax + dx * u, ay + dy * u - z];
  const p0 = point(clamp(u0, 0, 1), z0);
  const p1 = point(clamp(u1, 0, 1), z0);
  const p2 = point(clamp(u1, 0, 1), z1);
  const p3 = point(clamp(u0, 0, 1), z1);
  ctx.beginPath();
  ctx.moveTo(Math.round(p0[0] + ox), Math.round(p0[1] + oy));
  addPoint(ctx, p1[0], p1[1], ox, oy);
  addPoint(ctx, p2[0], p2[1], ox, oy);
  addPoint(ctx, p3[0], p3[1], ox, oy);
  ctx.closePath();
}

function fillWallQuad(ctx, edge, u0, u1, z0, z1, ox, oy, color, strokeSeam) {
  addWallQuad(ctx, edge, u0, u1, z0, z1, ox, oy);
  ctx.fillStyle = color;
  ctx.fill();
  if (strokeSeam) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function addArchShape(ctx, edge, u0, u1, archH, ox, oy) {
  const { a, b } = edge;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const point = (u, z) => [a[0] + dx * u, a[1] + dy * u - z];
  const width = u1 - u0;
  const shoulder = width * 0.14;
  const p0 = point(u0, 0);
  const p1 = point(u1, 0);
  const p2 = point(u1, archH * 0.62);
  const p3 = point(u1 - shoulder, archH * 0.88);
  const p4 = point((u0 + u1) / 2, archH);
  const p5 = point(u0 + shoulder, archH * 0.88);
  const p6 = point(u0, archH * 0.62);
  ctx.beginPath();
  ctx.moveTo(Math.round(p0[0] + ox), Math.round(p0[1] + oy));
  for (const p of [p1, p2, p3, p4, p5, p6]) addPoint(ctx, p[0], p[1], ox, oy);
  ctx.closePath();
}

function fillArchShape(ctx, edge, u0, u1, archH, ox, oy, color) {
  addArchShape(ctx, edge, u0, u1, archH, ox, oy);
  ctx.fillStyle = color;
  ctx.fill();
}

function segmentHit(ax, ay, bx, by, cx, cy, dx, dy) {
  const rx = bx - ax;
  const ry = by - ay;
  const sx = dx - cx;
  const sy = dy - cy;
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((cx - ax) * sy - (cy - ay) * sx) / den;
  const u = ((cx - ax) * ry - (cy - ay) * rx) / den;
  if (t < -1e-6 || t > 1 + 1e-6 || u < -1e-6 || u > 1 + 1e-6) return null;
  return { t, u };
}

function buildDoorArches(world, building, geo) {
  const openings = Array.isArray(world.openings) ? world.openings : [];
  const own = openings.filter((op) => op && op.building === building.id && Array.isArray(op.ring));
  if (own.length === 0 || geo.visibleEdges.length === 0) return [];

  const arches = [];
  for (const opening of own) {
    const ring = opening.ring;
    const center = Array.isArray(opening.center) ? opening.center : null;
    let best = null;

    for (const edge of geo.visibleEdges) {
      const hits = [];
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i];
        const q = ring[(i + 1) % ring.length];
        const hit = segmentHit(edge.a[0], edge.a[1], edge.b[0], edge.b[1], p[0], p[1], q[0], q[1]);
        if (hit) hits.push(hit.t);
      }
      if (hits.length === 0) continue;
      hits.sort((p, q) => p - q);
      const lo = clamp(hits[0], 0, 1);
      const hi = clamp(hits[hits.length - 1], 0, 1);
      let u0;
      let u1;
      if (hits.length >= 2 && (hi - lo) * edge.len >= 8) {
        u0 = lo;
        u1 = hi;
      } else {
        const width = clamp(edge.len * 0.1, 18, 34);
        const half = width / 2 / edge.len;
        u0 = lo - half;
        u1 = lo + half;
      }
      const maxWidth = Math.min(58, edge.len * 0.9) / edge.len;
      if (u1 - u0 > maxWidth) {
        const mid = (u0 + u1) / 2;
        u0 = mid - maxWidth / 2;
        u1 = mid + maxWidth / 2;
      }
      u0 = clamp(u0, 0.01, 0.99);
      u1 = clamp(u1, u0 + 0.005, 0.99);
      const midU = (u0 + u1) / 2;
      const mx = edge.a[0] + (edge.b[0] - edge.a[0]) * midU;
      const my = edge.a[1] + (edge.b[1] - edge.a[1]) * midU;
      const distance = center ? Math.hypot(center[0] - mx, center[1] - my) : 0;
      const score = (hits.length >= 2 ? 0 : 1000) + distance - (u1 - u0) * 8;
      if (!best || score < best.score) {
        best = { edge, u0, u1, score, hits: hits.length };
      }
    }

    if (!best) {
      // 容错：若多边形只有轻微数值穿插，贴到最近的可见立面底部，保证 7 处门洞不丢。
      let nearest = null;
      for (const edge of geo.visibleEdges) {
        if (!center) break;
        const rx = edge.b[0] - edge.a[0];
        const ry = edge.b[1] - edge.a[1];
        const u = clamp(((center[0] - edge.a[0]) * rx + (center[1] - edge.a[1]) * ry) / (edge.len * edge.len), 0, 1);
        const px = edge.a[0] + rx * u;
        const py = edge.a[1] + ry * u;
        const distance = Math.hypot(center[0] - px, center[1] - py);
        if (!nearest || distance < nearest.distance) nearest = { edge, u, distance };
      }
      if (!nearest || nearest.distance > 90) continue;
      const half = Math.min(0.08, 14 / nearest.edge.len);
      best = {
        edge: nearest.edge,
        u0: clamp(nearest.u - half, 0.01, 0.95),
        u1: clamp(nearest.u + half, 0.05, 0.99),
        hits: 0,
      };
    }

    const archH = clamp(geo.height * 0.55, 16, 30);
    arches.push({
      openingId: opening.id,
      edge: best.edge,
      u0: best.u0,
      u1: best.u1,
      height: Math.min(archH, geo.height - 1),
    });
  }
  return arches;
}

/* ------------------------------------------------------------------ */
/* 窗与门拱                                                            */
/* ------------------------------------------------------------------ */

function eachWindow(edge, geo, arches, seed, callback) {
  const len = edge.len;
  // 只给接近水平的南向正立面排窗；近垂直侧墙的窗会被压成 1–2px 竖条，
  // 夜里会读成悬空光斑，故侧墙只保留墙体、檐口与壁柱。
  const projectedWidth = Math.abs(edge.b[0] - edge.a[0]);
  if (len < 20 || projectedWidth < 20 || projectedWidth < len * 0.5 || geo.height < 16) return;
  const floors = geo.floors;
  const margin = Math.min(9, len * 0.05);
  const usable = len - margin * 2;
  if (usable < 8) return;
  const cols = Math.max(1, Math.min(22, Math.floor(usable / 30)));
  const step = usable / cols;
  const winW = Math.min(14, Math.max(5, step * 0.48));
  const topLimit = geo.height - 5;
  const slot = Math.max(1, (topLimit - 4) / floors);
  const winH = clamp(slot * 0.42, 4, 9);

  for (let floor = 0; floor < floors; floor++) {
    const z0 = 4 + floor * slot + (slot - winH) * 0.5;
    const z1 = z0 + winH;
    if (z1 > topLimit) continue;
    for (let col = 0; col < cols; col++) {
      // margin/step/winW are facade pixels; addWallQuad expects normalized u.
      const u0 = (margin + col * step + (step - winW) / 2) / len;
      const u1 = u0 + winW / len;
      let blocked = false;
      if (floor === 0) {
        for (const arch of arches) {
          if (arch.edge !== edge) continue;
          if (u1 > arch.u0 - 0.008 && u0 < arch.u1 + 0.008) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) continue;
      callback({
        u0,
        u1,
        z0,
        z1,
        floor,
        col,
        lit: isLitWindow(seed, edge.seq, floor, col),
      });
    }
  }
}

function drawWindow(ctx, edge, geo, palette, mode, win, ox, oy) {
  const style = WINDOW_STYLES[mode];
  const uPad = 1 / edge.len;
  const litNight = mode === 'night' && win.lit;

  fillWallQuad(ctx, edge, win.u0 - uPad, win.u1 + uPad, win.z0 - 1, win.z1 + 1, ox, oy, style.frame, false);
  const glass = litNight
    ? BUILDING_GLOW_AMBER
    : mode === 'night'
      ? (edge.tone === 'lit' ? style.glass : style.glassShade)
      : (edge.tone === 'lit' ? style.glass : style.glassShade);
  fillWallQuad(ctx, edge, win.u0, win.u1, win.z0, win.z1, ox, oy, glass, false);

  // 天光高光：窗顶 2px 反射条。
  const glossH = Math.min(2, (win.z1 - win.z0) * 0.3);
  fillWallQuad(
    ctx,
    edge,
    win.u0 + 0.5 / edge.len,
    win.u1 - 0.5 / edge.len,
    win.z1 - glossH,
    win.z1,
    ox,
    oy,
    litNight ? BUILDING_GLOW_GOLD : style.gloss,
    false,
  );

  if (!litNight) {
    // 深色窗框竖梃，保证“规则深框玻璃窗”的像素节奏。
    if ((win.u1 - win.u0) * edge.len > 9) {
      const mid = (win.u0 + win.u1) / 2;
      fillWallQuad(ctx, edge, mid - 0.5 / edge.len, mid + 0.5 / edge.len, win.z0, win.z1 - glossH, ox, oy, style.frame, false);
    }
    fillWallQuad(ctx, edge, win.u0 - uPad, win.u1 + uPad, win.z0 - 1, win.z0, ox, oy, style.sill, false);
  }
}

function drawDoorArch(ctx, edge, geo, palette, mode, arch, ox, oy) {
  const pad = 2 / edge.len;
  const archH = arch.height;
  fillArchShape(
    ctx,
    edge,
    clamp(arch.u0 - pad, 0, 1),
    clamp(arch.u1 + pad, 0, 1),
    Math.min(archH + 2, geo.height - 0.5),
    ox,
    oy,
    palette.trimShade,
  );
  fillArchShape(ctx, edge, arch.u0, arch.u1, archH, ox, oy, BUILDING_DOOR_DARK);

  // 门洞内部远端的一点暖光，读作“贯通”而不是贴图黑块。
  const mid = (arch.u0 + arch.u1) / 2;
  const half = (arch.u1 - arch.u0) * 0.2;
  fillWallQuad(
    ctx,
    edge,
    mid - half,
    mid + half,
    archH * 0.3,
    archH * 0.68,
    ox,
    oy,
    'rgba(255, 196, 120, 0.16)',
    false,
  );

  // 石质门槛。
  fillWallQuad(
    ctx,
    edge,
    clamp(arch.u0 - pad, 0, 1),
    clamp(arch.u1 + pad, 0, 1),
    0,
    2,
    ox,
    oy,
    palette.trim,
    false,
  );

  if (mode === 'winter') {
    fillWallQuad(
      ctx,
      edge,
      clamp(arch.u0 - pad, 0, 1),
      clamp(arch.u1 + pad, 0, 1),
      archH + 2,
      archH + 3,
      ox,
      oy,
      BUILDING_SNOW_LIGHT,
      false,
    );
  }
}

/* ------------------------------------------------------------------ */
/* 屋顶 / 女儿墙 / 屋顶设备                                            */
/* ------------------------------------------------------------------ */

function addRoofPath(ctx, geo, height, ox, oy) {
  for (const solid of geo.solids) addRingPath(ctx, solid.ring, 0, -height, ox, oy);
  for (const hole of geo.holes) addRingPath(ctx, hole.ring, 0, -height, ox, oy);
}

function fillWorldQuad(ctx, points, ox, oy, color) {
  if (points.length < 3) return;
  ctx.beginPath();
  const first = points[0];
  ctx.moveTo(Math.round(first[0] + ox), Math.round(first[1] + oy));
  for (let i = 1; i < points.length; i++) addPoint(ctx, points[i][0], points[i][1], ox, oy);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawRoofVents(ctx, building, geo, palette, mode, seed, ox, oy) {
  const sizeX = geo.bounds.x1 - geo.bounds.x0;
  const sizeY = geo.bounds.y1 - geo.bounds.y0;
  if (sizeX < 80 || sizeY < 60 || geo.solids.length === 0) return;
  const solid = geo.solids[0];
  const height = geo.height;
  const count = sizeX > 220 ? 2 : 1;

  for (let k = 0; k < count; k++) {
    const cx = solid.centroid[0] + ((((seed >>> (k * 5)) & 15) - 7.5) * 5);
    const cy = solid.centroid[1] + ((((seed >>> (k * 7 + 3)) & 15) - 7.5) * 4);
    if (!pointInRing(cx, cy, solid.ring)) continue;
    if (solid.holes.some((hole) => pointInRing(cx, cy, hole))) continue;

    const baseY = cy - height;
    const halfW = 6;
    const topY = baseY - 6;
    // 屋顶上的落影
    fillWorldQuad(
      ctx,
      [
        [cx - halfW + 3, baseY + 1],
        [cx + halfW + 3, baseY + 1],
        [cx + halfW + 5, baseY + 3],
        [cx - halfW + 1, baseY + 3],
      ],
      ox,
      oy,
      'rgba(20, 24, 34, 0.22)',
    );
    // 设备箱侧面
    ctx.beginPath();
    ctx.moveTo(Math.round(cx - halfW + ox), Math.round(baseY + oy));
    addPoint(ctx, cx + halfW, baseY, ox, oy);
    addPoint(ctx, cx + halfW, topY, ox, oy);
    addPoint(ctx, cx - halfW, topY, ox, oy);
    ctx.closePath();
    ctx.fillStyle = mode === 'winter' ? BUILDING_SNOW_SHADE : palette.roofShade;
    ctx.fill();
    // 设备箱顶面（3/4 小顶）
    fillWorldQuad(
      ctx,
      [
        [cx - halfW, topY],
        [cx + halfW, topY],
        [cx + halfW + 2, topY - 2],
        [cx - halfW + 2, topY - 2],
      ],
      ox,
      oy,
      mode === 'winter' ? BUILDING_SNOW_LIGHT : palette.parapet,
    );
  }
}

function drawRoof(ctx, building, geo, palette, mode, seed, ox, oy) {
  const height = geo.height;
  const winter = mode === 'winter';
  const roofColor = winter ? BUILDING_SNOW_LIGHT : palette.roof;

  ctx.beginPath();
  addRoofPath(ctx, geo, height, ox, oy);
  ctx.fillStyle = roofColor;
  ctx.fill('evenodd');

  // 女儿墙轮廓：沿原始多边形外沿描一圈，再在内侧补一道受光带。
  ctx.beginPath();
  addRoofPath(ctx, geo, height, ox, oy);
  ctx.strokeStyle = winter ? BUILDING_SNOW_SHADE : palette.parapet;
  ctx.lineWidth = 3;
  ctx.stroke();

  for (const edge of geo.visibleEdges) {
    const inset = 4;
    const ix = -edge.nx * inset;
    const iy = -edge.ny * inset;
    fillWorldQuad(
      ctx,
      [
        [edge.a[0], edge.a[1] - height],
        [edge.b[0], edge.b[1] - height],
        [edge.b[0] + ix, edge.b[1] + iy - height],
        [edge.a[0] + ix, edge.a[1] + iy - height],
      ],
      ox,
      oy,
      winter ? BUILDING_SNOW_LIGHT : palette.trim,
    );
  }

  drawRoofVents(ctx, building, geo, palette, mode, seed, ox, oy);
}

/* ------------------------------------------------------------------ */
/* 单栋建筑绘制                                                        */
/* ------------------------------------------------------------------ */

function drawFacade(ctx, edge, world, building, geo, palette, mode, arches, seed, ox, oy) {
  const wall =
    edge.tone === 'lit'
      ? palette.wallLit
      : edge.tone === 'shade'
        ? palette.wallShade
        : palette.wallNeutral;

  fillWallQuad(ctx, edge, 0, 1, 0, geo.height, ox, oy, wall, true);

  // 墙脚压暗 + 檐口提亮，强化 Chef RPG 的厚实体块感。
  fillWallQuad(ctx, edge, 0, 1, 0, Math.min(3, geo.height * 0.1), ox, oy, palette.plinth, false);
  const corniceH = Math.min(4, Math.max(2, geo.height * 0.08));
  fillWallQuad(
    ctx,
    edge,
    0,
    1,
    geo.height - corniceH,
    geo.height,
    ox,
    oy,
    mode === 'winter' ? BUILDING_SNOW_SHADE : palette.cornice,
    false,
  );

  // 两端竖向壁柱
  if (edge.len > 64) {
    const post = 1.5 / edge.len;
    fillWallQuad(ctx, edge, 0, post, 3, geo.height - corniceH, ox, oy, palette.trimShade, false);
    fillWallQuad(ctx, edge, 1 - post, 1, 3, geo.height - corniceH, ox, oy, palette.trimShade, false);
  }

  eachWindow(edge, geo, arches, seed, (win) => drawWindow(ctx, edge, geo, palette, mode, win, ox, oy));

  for (const arch of arches) {
    if (arch.edge !== edge) continue;
    drawDoorArch(ctx, edge, geo, palette, mode, arch, ox, oy);
  }
}

function drawBuildingBody(ctx, world, building, mode, ox, oy) {
  const geo = getGeometry(building);
  const family = KIND_FAMILY[building.kind] || 'sandstone';
  const palette = PALETTES[family][mode];
  const seed = seedOf(building);
  const arches = buildDoorArches(world, building, geo);

  // 先铺一层暗色体块，防止相邻立面因取整出现 1px 透缝。
  for (const solid of geo.solids) {
    const ring = solid.ring;
    ctx.beginPath();
    addRingPath(ctx, ring, 0, 0, ox, oy);
    for (let i = ring.length - 1; i >= 0; i--) {
      addPoint(ctx, ring[i][0], ring[i][1] - geo.height, ox, oy);
    }
    ctx.closePath();
    ctx.fillStyle = palette.plinth;
    ctx.fill();
  }

  for (const edge of geo.visibleEdges) {
    drawFacade(ctx, edge, world, building, geo, palette, mode, arches, seed, ox, oy);
  }

  drawRoof(ctx, building, geo, palette, mode, seed, ox, oy);
}

/* ------------------------------------------------------------------ */
/* 公开渲染接口                                                        */
/* ------------------------------------------------------------------ */

function normalizeViewport(camX0, camY0, viewW, viewH) {
  const x = Number(camX0);
  const y = Number(camY0);
  const w = Number(viewW);
  const h = Number(viewH);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
  return {
    x: Number.isFinite(x) ? x : 0,
    y: Number.isFinite(y) ? y : 0,
    w,
    h,
  };
}

function normalizeMode(mode) {
  return MODES.includes(mode) ? mode : 'day';
}

function pointInWallQuad(edge, height, px, py) {
  const dx = edge.b[0] - edge.a[0];
  const dy = edge.b[1] - edge.a[1];
  const len2 = edge.len * edge.len;
  if (len2 <= 0) return false;
  const u = ((px - edge.a[0]) * dx + (py - edge.a[1]) * dy) / len2;
  if (u < 0 || u > 1) return false;
  const baseY = edge.a[1] + dy * u;
  const z = baseY - py;
  return z >= 0 && z <= height;
}

function coveredByBuilding(geo, px, py) {
  if (
    px < geo.bounds.x0 ||
    px > geo.bounds.x1 ||
    py > geo.bounds.y1 ||
    py < geo.bounds.y0 - geo.height
  ) {
    return false;
  }
  // Roof plane: a point (px, py) is on the roof iff its ground projection
  // (px, py + height) sits inside the footprint (courtyard holes are open).
  const groundY = py + geo.height;
  for (const solid of geo.solids) {
    if (!pointInRing(px, groundY, solid.ring)) continue;
    let inHole = false;
    for (const hole of solid.holes) {
      if (pointInRing(px, groundY, hole)) {
        inHole = true;
        break;
      }
    }
    if (!inHole) return true;
  }
  for (const edge of geo.visibleEdges) {
    if (pointInWallQuad(edge, geo.height, px, py)) return true;
  }
  return false;
}

export function drawBuildings25D(ctx, world, camX0, camY0, viewW, viewH, mode = 'day') {
  if (!ctx || !world || !Array.isArray(world.buildings)) return;
  const view = normalizeViewport(camX0, camY0, viewW, viewH);
  if (!view) return;
  const visible = collectVisibleBuildings(world, view.x, view.y, view.w, view.h);
  if (visible.length === 0) return;

  const renderMode = normalizeMode(mode);
  const ox = -view.x;
  const oy = -view.y;

  ctx.save();
  try {
    // 全球投影层：东南向冷蓝紫，统一 0.44 alpha，避免逐栋叠加过黑。
    ctx.fillStyle = BUILDING_SHADOW_COLOR;
    for (const building of visible) {
      const geo = getGeometry(building);
      ctx.beginPath();
      for (const solid of geo.solids) addRingPath(ctx, solid.ring, SHADOW_DX, SHADOW_DY, ox, oy);
      ctx.fill();
    }

    // 按“最南 Y”从北到南的 Y-sort 主体层。
    for (const building of visible) {
      drawBuildingBody(ctx, world, building, renderMode, ox, oy);
    }
  } finally {
    ctx.restore();
  }
}

export function drawBuildingGlow(ctx, world, camX0, camY0, viewW, viewH) {
  if (!ctx || !world || !Array.isArray(world.buildings)) return;
  const view = normalizeViewport(camX0, camY0, viewW, viewH);
  if (!view) return;
  const visible = collectVisibleBuildings(world, view.x, view.y, view.w, view.h);
  if (visible.length === 0) return;

  const ox = -view.x;
  const oy = -view.y;
  const geos = visible.map((building) => getGeometry(building));
  ctx.save();
  try {
    ctx.globalCompositeOperation = 'lighter';
    for (let bi = 0; bi < visible.length; bi++) {
      const building = visible[bi];
      const geo = geos[bi];
      const seed = seedOf(building);
      const arches = buildDoorArches(world, building, geo);
      const isOccluded = (px, py) => {
        for (let oj = bi + 1; oj < visible.length; oj++) {
          if (coveredByBuilding(geos[oj], px, py)) return true;
        }
        return false;
      };

      for (const edge of geo.visibleEdges) {
        eachWindow(edge, geo, arches, seed, (win) => {
          if (!win.lit) return;
          const uMid = (win.u0 + win.u1) / 2;
          const wx = edge.a[0] + (edge.b[0] - edge.a[0]) * uMid;
          const wy = edge.a[1] + (edge.b[1] - edge.a[1]) * uMid - (win.z0 + win.z1) / 2;
          if (isOccluded(wx, wy)) return;
          const uPad = 4 / edge.len;
          const zPad = 4;
          fillWallQuad(
            ctx,
            edge,
            win.u0 - uPad,
            win.u1 + uPad,
            win.z0 - zPad,
            win.z1 + zPad,
            ox,
            oy,
            'rgba(255, 182, 74, 0.10)',
            false,
          );
          fillWallQuad(
            ctx,
            edge,
            win.u0 - uPad * 0.45,
            win.u1 + uPad * 0.45,
            win.z0 - zPad * 0.45,
            win.z1 + zPad * 0.45,
            ox,
            oy,
            'rgba(255, 182, 74, 0.22)',
            false,
          );
          fillWallQuad(ctx, edge, win.u0, win.u1, win.z0, win.z1, ox, oy, BUILDING_GLOW_AMBER, false);
          fillWallQuad(
            ctx,
            edge,
            win.u0 + 0.5 / edge.len,
            win.u1 - 0.5 / edge.len,
            win.z1 - 1.5,
            win.z1,
            ox,
            oy,
            BUILDING_GLOW_GOLD,
            false,
          );
        });
      }

      for (const arch of arches) {
        const archMid = (arch.u0 + arch.u1) / 2;
        const archX = arch.edge.a[0] + (arch.edge.b[0] - arch.edge.a[0]) * archMid;
        const archY = arch.edge.a[1] + (arch.edge.b[1] - arch.edge.a[1]) * archMid - arch.height * 0.5;
        if (isOccluded(archX, archY)) continue;
        fillArchShape(
          ctx,
          arch.edge,
          clamp(arch.u0 - 3 / arch.edge.len, 0, 1),
          clamp(arch.u1 + 3 / arch.edge.len, 0, 1),
          Math.min(arch.height + 3, geo.height - 1),
          ox,
          oy,
          'rgba(255, 182, 74, 0.18)',
        );
        const mid = (arch.u0 + arch.u1) / 2;
        const half = (arch.u1 - arch.u0) * 0.28;
        fillWallQuad(
          ctx,
          arch.edge,
          mid - half,
          mid + half,
          arch.height * 0.25,
          arch.height * 0.72,
          ox,
          oy,
          BUILDING_GLOW_AMBER,
          false,
        );
        fillWallQuad(
          ctx,
          arch.edge,
          mid - half * 0.45,
          mid + half * 0.45,
          arch.height * 0.38,
          arch.height * 0.55,
          ox,
          oy,
          BUILDING_GLOW_GOLD,
          false,
        );
      }
    }
  } finally {
    ctx.restore();
  }
}
