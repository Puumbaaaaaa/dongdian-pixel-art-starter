/* 云上东电 · 原版斜 15° 全校纯 Canvas 2D 世界模型 (src/campus_world.js)
 * - 100% 严格继承 -1111/map-v19/campus.json 的 15840×8400 世界尺寸、52 栋斜交建筑轮廓、7 处门洞、19 个 POI
 * - 完整承接原版东西两区 400m 田径场与 9 组室外球场多边形几何，并统一改用 dongdian-v2 (Chef RPG × Eastward) 配色
 * - 纯函数模块，零 DOM 依赖，可供浏览器与 Node 单测直接导入
 */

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

const worldFromSource = ([x, y]) => [(x - 60) * 8, (y - 240) * 8];

// dongdian-v2 (Chef RPG × Eastward) sports palette
const SPORTS_PAL = {
  grass: ['#5b8350', '#547b4c', '#638a55', '#4e7648'].map(pack),
  track: ['#b65c44', '#be634a', '#ae553e', '#c76d53'].map(pack),
  line: pack('#f4f1e4'),
  curbDark: pack('#3a4250'),
  curbLight: pack('#ded6c3'),
  curbEdge: pack('#8d8882'),
  goalFrame: pack('#f4f1e4'),
  goalNet: pack('#9bb2a7'),
  goalShadow: pack('#3d5e43'),
  tennisApron: ['#3a6e7c', '#366876'].map(pack),
  tennisCourt: ['#4482ba', '#4d8bc4', '#3e7bb4'].map(pack),
  basketApron: ['#3a7a6c', '#357265'].map(pack),
  basketCourt: ['#58875b', '#518054', '#608f62'].map(pack),
  basketKey: ['#bc6049', '#c46850', '#b25842'].map(pack),
  volleyCourt: ['#bc6049', '#c46850'].map(pack),
  netLight: pack('#e6e0c6'),
  netDark: pack('#3d5556'),
};

const TRACK_DIGITS = [
  '111101101101111', '010110010010111', '111001111100111',
  '111001111001111', '101101111001001', '111100111001111',
  '111100111101111', '111001001001001', '111101111101111',
];

// Exact source-aligned track polygons from original sports-v10.js
const RAW_TRACKS = [
  {
    id: 'sports-west',
    name: '西校区田径场与足球场',
    centre: [691.223, 1110.631],
    pitch: [[633, 1100], [720, 1070], [742, 1126], [651, 1157]],
    track: [
      [710.616, 1052.42], [716.984, 1050.649], [723.534, 1049.762], [730.144, 1049.775],
      [736.691, 1050.688], [743.052, 1052.484], [749.11, 1055.129], [754.751, 1058.574],
      [759.87, 1062.756], [764.372, 1067.596], [768.174, 1073.004], [771.203, 1078.878],
      [773.404, 1085.111], [774.736, 1091.586], [775.175, 1098.181], [774.71, 1104.775],
      [773.353, 1111.244], [771.127, 1117.468], [768.074, 1123.331], [764.252, 1128.723],
      [759.731, 1133.545], [754.595, 1137.707], [748.941, 1141.13], [742.873, 1143.752],
      [671.83, 1168.842], [665.462, 1170.613], [658.911, 1171.5], [652.301, 1171.487],
      [645.755, 1170.574], [639.393, 1168.779], [633.336, 1166.133], [627.695, 1162.688],
      [622.576, 1158.506], [618.074, 1153.666], [614.272, 1148.259], [611.243, 1142.384],
      [609.042, 1136.151], [607.709, 1129.677], [607.271, 1123.081], [607.735, 1116.487],
      [609.093, 1110.018], [611.319, 1103.794], [614.371, 1097.931], [618.194, 1092.539],
      [622.715, 1087.717], [627.851, 1083.555], [633.505, 1080.132], [639.573, 1077.51],
    ],
  },
  {
    id: 'sports-east',
    name: '东校区田径场与足球场',
    centre: [1311.188, 606.96],
    pitch: [[1334, 550], [1351, 646], [1289, 657], [1272, 561]],
    track: [
      [1364.788, 636.513], [1365.448, 643.01], [1365.217, 649.536], [1364.099, 655.971],
      [1362.116, 662.192], [1359.304, 668.086], [1355.715, 673.542], [1351.417, 678.459],
      [1346.49, 682.745], [1341.025, 686.319], [1335.124, 689.117], [1328.897, 691.085],
      [1322.46, 692.186], [1315.934, 692.401], [1309.438, 691.725], [1303.096, 690.171],
      [1297.024, 687.767], [1291.335, 684.56], [1286.137, 680.607], [1281.525, 675.984],
      [1277.586, 670.776], [1274.392, 665.079], [1272.004, 659.001], [1270.466, 652.655],
      [1257.589, 577.408], [1256.929, 570.911], [1257.16, 564.384], [1258.278, 557.95],
      [1260.261, 551.728], [1263.073, 545.834], [1266.661, 540.378], [1270.959, 535.462],
      [1275.887, 531.176], [1281.352, 527.601], [1287.253, 524.804], [1293.48, 522.836],
      [1299.916, 521.735], [1306.443, 521.52], [1312.939, 522.196], [1319.281, 523.75],
      [1325.353, 526.153], [1331.042, 529.361], [1336.24, 533.313], [1340.852, 537.937],
      [1344.791, 543.145], [1347.985, 548.841], [1350.373, 554.919], [1351.911, 561.266],
    ],
  },
];

// Exact source-aligned court groups from original courts-v10.js
const RAW_COURTS = [
  ['west-north-tennis', 'tennis', [[623.54, 878.23], [690.08, 854.73], [702.46, 889.78], [635.92, 913.28]], 4, 1],
  ['west-north-basket', 'basketball', [[698.38, 851.75], [752.36, 832.69], [764.78, 867.84], [710.79, 886.91]], 3, 1],
  ['west-south-tennis', 'tennis', [[676.03, 1026.77], [755.48, 998.71], [765.49, 1027.05], [686.04, 1055.11]], 5, 1],
  ['west-south-basket', 'basketball', [[564.48, 1066.73], [664.76, 1031.31], [674.48, 1058.82], [574.2, 1094.24]], 5, 1],
  ['east-north-tennis', 'tennis', [[1263.85, 385.79], [1357.27, 369.8], [1363.51, 406.23], [1270.08, 422.22]], 5, 1],
  ['east-lower-tennis', 'tennis', [[1269.66, 422.75], [1308.48, 416.11], [1321.75, 493.66], [1282.93, 500.31]], 2, 2],
  ['east-north-basket', 'basketball', [[1308.78, 415.78], [1363.55, 406.41], [1376.79, 483.8], [1322.03, 493.17]], 3, 2],
  ['east-track-basket', 'basketball', [[1363.28, 576.91], [1410.93, 568.75], [1426.13, 657.59], [1378.48, 665.74]], 3, 3],
  ['east-track-volley', 'volleyball', [[1379.5, 669.96], [1427.04, 661.83], [1429.83, 678.14], [1382.29, 686.27]], 4, 1],
];

export function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function ringBounds(ring) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  let sx = 0, sy = 0;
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

function buildTrack(raw) {
  const p = raw.pitch.map(worldFromSource);
  const ring = raw.track.map(worldFromSource);
  const center = worldFromSource(raw.centre);
  const pcx = p.reduce((a, q) => a + q[0], 0) / 4;
  const pcy = p.reduce((a, q) => a + q[1], 0) / 4;
  const dx = p[1][0] - p[0][0], dy = p[1][1] - p[0][1];
  const L = Math.hypot(dx, dy);
  const W = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]);
  const ux = dx / L, uy = dy / L, vx = -uy, vy = ux;
  const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]);
  const x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs));
  const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  const left = new Float64Array(y1 - y0 + 1).fill(Infinity);
  const right = new Float64Array(y1 - y0 + 1).fill(-Infinity);
  for (let row = 0; row < left.length; row++) {
    const y = y0 + row + 0.5;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const q = ring[j], r = ring[i];
      if ((q[1] > y) !== (r[1] > y)) {
        const x = q[0] + ((y - q[1]) * (r[0] - q[0])) / (r[1] - q[1]);
        if (x < left[row]) left[row] = x;
        if (x > right[row]) right[row] = x;
      }
    }
  }
  const edges = ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const ex = b[0] - a[0], ey = b[1] - a[1];
    return { x: a[0], y: a[1], dx: ex, dy: ey, inv: 1 / (ex * ex + ey * ey) };
  });
  return { id: raw.id, name: raw.name, center, pcx, pcy, ux, uy, vx, vy, L, W, x0, x1, y0, y1, left, right, edges, laneWidth: 8 };
}

function buildCourt([id, type, src, cols, rows]) {
  const q = src.map(worldFromSource);
  const a = q[0], b = q[1], c = q[3];
  const ux = b[0] - a[0], uy = b[1] - a[1];
  const vx = c[0] - a[0], vy = c[1] - a[1];
  const det = ux * vy - uy * vx;
  const PL = Math.hypot(ux, uy), PW = Math.hypot(vx, vy);
  return {
    id, type, cols, rows, a, ux, uy, vx, vy, det, PL, PW,
    center: [a[0] + (ux + vx) * 0.5, a[1] + (uy + vy) * 0.5],
    x0: Math.min(...q.map((p) => p[0])),
    x1: Math.max(...q.map((p) => p[0])),
    y0: Math.min(...q.map((p) => p[1])),
    y1: Math.max(...q.map((p) => p[1])),
  };
}

function sampleGrassColor(wx, wy) {
  const h = hash2(wx >> 1, wy >> 1);
  if ((h & 31) === 0) return SPORTS_PAL.grass[2];
  if ((h & 31) === 1) return SPORTS_PAL.grass[3];
  return SPORTS_PAL.grass[(wx + wy) & 1];
}

function sampleTrackColor(wx, wy) {
  const h = hash2(wx, wy) & 15;
  if (h === 0) return SPORTS_PAL.track[3];
  if (h === 1) return SPORTS_PAL.track[2];
  return SPORTS_PAL.track[(wx >> 2) & 1];
}

function pitchPixel(f, u, v, wx, wy) {
  const x = (u / f.L) * 105, y = (v / f.W) * 68;
  const ax = Math.abs(x), ay = Math.abs(y);
  const m = f.L / 105;
  const t = Math.max(0.18, 0.8 / m);
  const onLine = (d) => Math.abs(d) <= t;
  if (onLine(ax - 52.5) || onLine(ay - 34) || onLine(x) || onLine(Math.hypot(x, y) - 9.15) || Math.hypot(x, y) < 0.3) {
    return SPORTS_PAL.line;
  }
  if ((ay < 20.16 && (onLine(ax - 36) || (onLine(ay - 20.16) && ax > 36))) ||
      (ay < 9.16 && (onLine(ax - 47) || (onLine(ay - 9.16) && ax > 47)))) {
    return SPORTS_PAL.line;
  }
  if (Math.hypot(ax - 41.5, y) < 0.28) return SPORTS_PAL.line;
  if (ax < 36 && onLine(Math.hypot(ax - 41.5, y) - 9.15)) return SPORTS_PAL.line;
  if (ax > 51 && ay > 32.5 && onLine(Math.hypot(ax - 52.5, ay - 34) - 1)) return SPORTS_PAL.line;
  // Subtle organic mow-stripe modulation without harsh neon green
  const stripe = Math.floor((x + 52.5) / 10.5) & 1;
  const c = sampleGrassColor(wx, wy);
  return stripe ? c : SPORTS_PAL.grass[1];
}

export function createCampusWorld(campusJson, { isWaterAt = null } = {}) {
  const tilePx = 16;
  const width = (campusJson.w || 990) * tilePx;
  const height = (campusJson.h || 525) * tilePx;

  const buildings = (campusJson.buildings || []).map((b) => {
    const rings = b.rings || [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    let mainCentroid = [0, 0];
    rings.forEach((r, idx) => {
      const bb = ringBounds(r);
      if (bb.x0 < x0) x0 = bb.x0;
      if (bb.y0 < y0) y0 = bb.y0;
      if (bb.x1 > x1) x1 = bb.x1;
      if (bb.y1 > y1) y1 = bb.y1;
      if (idx === 0) mainCentroid = bb.centroid;
    });
    return Object.freeze({
      id: b.id,
      name: b.name || b.id,
      kind: b.kind || 'building',
      floors: b.floors || 3,
      rings,
      x0, y0, x1, y1,
      centroid: mainCentroid,
    });
  });

  const openings = ((campusJson.openArchitecture && campusJson.openArchitecture.openings) || []).map((op) => {
    const bb = ringBounds(op.ring);
    return Object.freeze({
      id: op.id,
      name: op.name,
      building: op.building,
      center: op.center,
      ring: op.ring,
      x0: bb.x0, y0: bb.y0, x1: bb.x1, y1: bb.y1,
    });
  });

  const pois = (campusJson.pois || []).map((p) => Object.freeze({
    kind: p.kind,
    name: p.name,
    x: p.x,
    y: p.y,
  }));

  const tracks = RAW_TRACKS.map(buildTrack);
  const courts = RAW_COURTS.map(buildCourt);

  // Fast coarse grid index for 52 buildings (512px cells)
  const cell = 512;
  const gridCols = Math.ceil(width / cell);
  const gridRows = Math.ceil(height / cell);
  const bGrid = Array.from({ length: gridCols * gridRows }, () => []);
  for (const b of buildings) {
    const cx0 = Math.max(0, Math.floor(b.x0 / cell));
    const cy0 = Math.max(0, Math.floor(b.y0 / cell));
    const cx1 = Math.min(gridCols - 1, Math.floor(b.x1 / cell));
    const cy1 = Math.min(gridRows - 1, Math.floor(b.y1 / cell));
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        bGrid[cy * gridCols + cx].push(b);
      }
    }
  }

  function hitBuilding(wx, wy) {
    if (wx < 0 || wy < 0 || wx >= width || wy >= height) return null;
    const cx = Math.floor(wx / cell), cy = Math.floor(wy / cell);
    const list = bGrid[cy * gridCols + cx];
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (wx < b.x0 || wx > b.x1 || wy < b.y0 || wy > b.y1) continue;
      for (let r = 0; r < b.rings.length; r++) {
        if (pointInRing(wx, wy, b.rings[r])) return b;
      }
    }
    return null;
  }

  function isInsideOpening(wx, wy) {
    for (let i = 0; i < openings.length; i++) {
      const op = openings[i];
      if (wx < op.x0 || wx > op.x1 || wy < op.y0 || wy > op.y1) continue;
      if (pointInRing(wx, wy, op.ring)) return true;
    }
    return false;
  }

  let waterProbe = isWaterAt;
  function setWaterProbe(fn) {
    waterProbe = typeof fn === 'function' ? fn : null;
  }

  function isPointWalkable(wx, wy) {
    if (wx < 16 || wy < 16 || wx > width - 16 || wy > height - 16) return false;
    if (waterProbe && waterProbe(wx, wy)) return false;
    if (isInsideOpening(wx, wy)) return true;
    return hitBuilding(wx, wy) === null;
  }

  function isWalkable(wx, wy) {
    const hw = 5, hh = 3;
    return (
      isPointWalkable(wx, wy) &&
      isPointWalkable(wx - hw, wy - hh) &&
      isPointWalkable(wx + hw, wy - hh) &&
      isPointWalkable(wx - hw, wy + hh) &&
      isPointWalkable(wx + hw, wy + hh)
    );
  }

  function sampleSportsPixel(wx, wy) {
    for (let fi = 0; fi < tracks.length; fi++) {
      const f = tracks[fi];
      if (wx < f.x0 || wx > f.x1 || wy < f.y0 || wy > f.y1) continue;
      const row = (wy | 0) - f.y0;
      if (row < 0 || row >= f.left.length) continue;
      const x = wx + 0.5;
      if (x < f.left[row] || x >= f.right[row]) continue;
      const dx = x - f.pcx, dy = wy + 0.5 - f.pcy;
      const u = dx * f.ux + dy * f.uy;
      const v = dx * f.vx + dy * f.vy;
      const au = Math.abs(u), av = Math.abs(v);
      if (au <= f.L / 2 && av <= f.W / 2) return pitchPixel(f, u, v, wx, wy);

      const mx = (au / f.L) * 105, my = (av / f.W) * 68;
      if (mx >= 52.5 && mx <= 55 && my <= 3.66) {
        const m = f.L / 105, t = Math.max(0.19, 0.75 / m);
        if (Math.abs(mx - 52.5) <= t || Math.abs(mx - 55) <= t || Math.abs(my - 3.66) <= t) return SPORTS_PAL.goalFrame;
        return ((Math.floor(u) & 5) === 0 || (Math.floor(v) & 5) === 0) ? SPORTS_PAL.goalNet : SPORTS_PAL.goalShadow;
      }

      let d2 = Infinity;
      for (let i = 0; i < f.edges.length; i++) {
        const e = f.edges[i];
        const ex = x - e.x, ey = wy + 0.5 - e.y;
        const t = Math.max(0, Math.min(1, (ex * e.dx + ey * e.dy) * e.inv));
        const rx = ex - t * e.dx, ry = ey - t * e.dy;
        const dd = rx * rx + ry * ry;
        if (dd < d2) d2 = dd;
      }
      const edge = Math.sqrt(d2);
      const trackWidth = f.laneWidth * 8;
      if (edge < 1.0) return SPORTS_PAL.curbDark;
      if (edge < 2.2) return SPORTS_PAL.curbLight;
      if (edge < 3.2) return SPORTS_PAL.curbEdge;
      if (edge > trackWidth + 2.0) return sampleGrassColor(wx, wy);
      if (edge > trackWidth + 1.0) return SPORTS_PAL.curbEdge;
      if (edge > trackWidth) return SPORTS_PAL.curbLight;
      const t = 1 - Math.max(0, edge - 3.0) / (trackWidth - 3.0);
      const lane = Math.min(7, Math.max(0, Math.floor(t * 8)));
      const phase = t * 8 - lane;
      if (phase * 8 < 1.15) return SPORTS_PAL.line;
      if (v > 0 && Math.abs(u) < 1.2) return SPORTS_PAL.line;
      const stagger = (lane - 3.5) * 7;
      if (v > 0 && Math.abs(u - 96 - stagger) < 1.1 && phase < 0.55) return SPORTS_PAL.line;
      if (v > 0 && u >= 12 && u < 15) {
        const gx = Math.floor(u - 12), gy = Math.floor((phase - 0.15) * 7);
        if (gy >= 0 && gy < 5 && TRACK_DIGITS[lane + 1][gy * 3 + gx] === '1') return SPORTS_PAL.line;
      }
      return sampleTrackColor(wx, wy);
    }
    return 0;
  }

  const PAD_RADIUS = 28;
  function sampleCourtPixel(wx, wy) {
    for (let gi = 0; gi < courts.length; gi++) {
      const g = courts[gi];
      if (wx < g.x0 || wx > g.x1 || wy < g.y0 || wy > g.y1) continue;
      const dx = wx + 0.5 - g.a[0], dy = wy + 0.5 - g.a[1];
      const u = (dx * g.vy - dy * g.vx) / g.det;
      const v = (dy * g.ux - dx * g.uy) / g.det;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;

      const px = u * g.PL, py = v * g.PW;
      const ex = Math.min(px, g.PL - px), ey = Math.min(py, g.PW - py);
      const d = (ex < PAD_RADIUS && ey < PAD_RADIUS)
        ? PAD_RADIUS - Math.hypot(PAD_RADIUS - ex, PAD_RADIUS - ey)
        : Math.min(ex, ey);
      if (d < 0) return 0;
      if (d < 1.2) return SPORTS_PAL.curbDark;
      if (d < 2.6) return SPORTS_PAL.curbLight;
      if (d < 3.6) return SPORTS_PAL.curbEdge;

      const col = Math.floor(u * g.cols), row = Math.floor(v * g.rows);
      const s = u * g.cols - col, t = v * g.rows - row;
      const W = g.type === 'tennis' ? 10.97 : g.type === 'volleyball' ? 9 : 15;
      const L = g.type === 'tennis' ? 23.77 : g.type === 'volleyball' ? 18 : 28;
      const x = ((s - 0.5) * W) / 0.72, y = ((t - 0.5) * L) / 0.79;
      const ax = Math.abs(x), ay = Math.abs(y);
      const m = Math.min((g.PL / g.cols) * 0.72 / W, (g.PW / g.rows) * 0.79 / L);
      const near = (a, b, tt = 0.1) => Math.abs(a - b) <= Math.max(tt, 0.75 / m);

      const grain = hash2(wx >> 1, wy >> 1) & 1;
      if (ax > W / 2 + 0.15 || ay > L / 2 + 0.15) {
        return g.type === 'tennis' ? SPORTS_PAL.tennisApron[grain] : SPORTS_PAL.basketApron[grain];
      }
      if (near(ax, W / 2) || near(ay, L / 2) || near(y, 0)) return SPORTS_PAL.line;
      if (g.type === 'tennis') {
        if (near(ax, 4.115) || (ay < 6.4 && (near(ay, 6.4) || near(x, 0)))) return SPORTS_PAL.line;
        if (near(y, 0, 0.16)) return ((Math.floor(x * 2) & 1) === 0) ? SPORTS_PAL.netLight : SPORTS_PAL.netDark;
        return SPORTS_PAL.tennisCourt[hash2(wx >> 1, wy >> 1) % 3];
      }
      if (g.type === 'basketball') {
        if (near(Math.hypot(x, y), 1.8) || (near(ay, 8.2) && ax < 2.45) || (near(ax, 2.45) && ay > 8.2)) return SPORTS_PAL.line;
        if ((near(Math.hypot(x, ay - 12.425), 6.75) && ay < 12.425) || (near(ax, 6.6) && ay >= 12.425)) return SPORTS_PAL.line;
        if (ay > 8.2 && ax < 2.45) return SPORTS_PAL.basketKey[hash2(wx >> 1, wy >> 1) % 3];
        return SPORTS_PAL.basketCourt[hash2(wx >> 1, wy >> 1) % 3];
      }
      if (near(ay, 3)) return SPORTS_PAL.line;
      return SPORTS_PAL.volleyCourt[grain];
    }
    return 0;
  }

  return Object.freeze({
    width,
    height,
    tilePx,
    spawn: Object.freeze({ ...(campusJson.spawn || { x: 5840, y: 4416, dir: 'down' }) }),
    buildings: Object.freeze(buildings),
    openings: Object.freeze(openings),
    pois: Object.freeze(pois),
    tracks: Object.freeze(tracks),
    courts: Object.freeze(courts),
    hitBuilding,
    isInsideOpening,
    setWaterProbe,
    isWalkable,
    sampleSportsPixel,
    sampleCourtPixel,
  });
}
