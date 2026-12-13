/* 云上东电 · 纯矢量直边全校地图框架 (src/campus_vector_map.js)
 * - 完全告别 terrain.png 低精度栅格放大锯齿/波浪路沿，严格依据原版平面图正常视态几何（2048×1455）
 *   在世界坐标系 (15840×8400, wx=(sx-60)*8, wy=(sy-240)*8) 下以纯直线矢量多边形与折线定义：
 *   1. 三大校区规整绿地边界（生活区 / 西校区 / 东校区，直接读取 campus.json boundary.regions）
 *   2. 5 条外围市政道路 + 生活区/西校区/东校区内部直边道路网（统一先描路缘再填柏油，路口零交叉缝）
 *   3. 规整斜交广场与停车硬质铺装（二教前广场、P1~P6、石头楼中心方场、综合体育馆广场、苏园放射广场等）
 *   4. 3 处自然圆润水景（犀园、芯园、苏园水池，仅水景采用平滑有机曲线）
 * - 纯函数、零 DOM 依赖，支持浏览器 512×512 分块渲染与 Node 单元测试及对齐校验
 */

export const SOURCE_OFFSET_X = 60;
export const SOURCE_OFFSET_Y = 240;
export const SOURCE_SCALE = 8;

export function worldFromSource([sx, sy]) {
  return [(sx - SOURCE_OFFSET_X) * SOURCE_SCALE, (sy - SOURCE_OFFSET_Y) * SOURCE_SCALE];
}

function mapRing(ring) {
  return ring.map(worldFromSource);
}

function boundsOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const x = pts[i][0], y = pts[i][1];
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}

function makePoly(id, name, srcPts, extra = {}) {
  const pts = mapRing(srcPts);
  return { id, name, pts, ...boundsOf(pts), ...extra };
}

function makeWorldPoly(id, name, worldPts, extra = {}) {
  return { id, name, pts: worldPts, ...boundsOf(worldPts), ...extra };
}

function makeRoad(id, name, srcPts, srcWidth, kind = 'campus') {
  const pts = mapRing(srcPts);
  const width = srcWidth * SOURCE_SCALE;
  const half = width * 0.5 + 10;
  const bb = boundsOf(pts);
  return {
    id,
    name,
    kind,
    pts,
    width,
    x0: bb.x0 - half,
    y0: bb.y0 - half,
    x1: bb.x1 + half,
    y1: bb.y1 + half,
  };
}

// Closed Catmull-Rom spline subdivision for smooth organic campus ponds (ZERO 8px staircases)
function smoothClosedCurve(srcCtrl, segmentsPerEdge = 6) {
  const n = srcCtrl.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = srcCtrl[(i - 1 + n) % n];
    const p1 = srcCtrl[i];
    const p2 = srcCtrl[(i + 1) % n];
    const p3 = srcCtrl[(i + 2) % n];
    for (let s = 0; s < segmentsPerEdge; s++) {
      const t = s / segmentsPerEdge;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (
        (2 * p1[0]) +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
      );
      const y = 0.5 * (
        (2 * p1[1]) +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
      );
      out.push([x, y]);
    }
  }
  return out;
}

// Helper: build an oblique rectangle in source coords from center, axis vector (unit), half-length, half-width
function obliqueRect(cx, cy, ux, uy, halfU, halfV) {
  const vx = -uy, vy = ux;
  return [
    [cx - ux * halfU - vx * halfV, cy - uy * halfU - vy * halfV],
    [cx + ux * halfU - vx * halfV, cy + uy * halfU - vy * halfV],
    [cx + ux * halfU + vx * halfV, cy + uy * halfU + vy * halfV],
    [cx - ux * halfU + vx * halfV, cy - uy * halfU + vy * halfV],
  ];
}

// Helper: build an annular arc sector polygon for 苏园 semicircular fan plaza lawns
function annularSector(cx, cy, rInner, rOuter, a0Deg, a1Deg, steps = 10) {
  const pts = [];
  const a0 = (a0Deg * Math.PI) / 180;
  const a1 = (a1Deg * Math.PI) / 180;
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter]);
  }
  for (let i = steps; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner]);
  }
  return pts;
}

function pointInRing(x, y, ring) {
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

function distSqPointToPolyline(px, py, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], ay = pts[i][1];
    const bx = pts[i + 1][0], by = pts[i + 1][1];
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let t = 0;
    if (len2 > 1e-6) t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    const rx = px - (ax + t * dx), ry = py - (ay + t * dy);
    const d2 = rx * rx + ry * ry;
    if (d2 < best) best = d2;
  }
  return best;
}

export function buildCampusVectorMap(campusJson) {
  // 1. Three crisp campus boundary regions directly from campus.json
  const regions = ((campusJson && campusJson.boundary && campusJson.boundary.regions) || []).map((r) =>
    makePoly(r.id, r.name, r.ring)
  );

  // Wall segments directly from campus.json (already in world coordinates)
  const wallSegments = ((campusJson && campusJson.boundary && campusJson.boundary.segments) || []).map((s) => ({
    id: s.id,
    region: s.region,
    a: s.a,
    b: s.b,
    width: s.width || 8,
    x0: Math.min(s.a[0], s.b[0]) - 12,
    y0: Math.min(s.a[1], s.b[1]) - 12,
    x1: Math.max(s.a[0], s.b[0]) + 12,
    y1: Math.max(s.a[1], s.b[1]) + 12,
  }));

  const gates = ((campusJson && campusJson.boundary && campusJson.boundary.gates) || []).map((g) => ({
    id: g.id,
    name: g.name,
    region: g.region,
    center: g.center,
    span: g.span || 20,
    axis: g.axis || [1, 0],
  }));

  // 2. Clean Straight Road Network (exact source coordinates verified against 2048x1455 plan)
  const roads = [
    // === 5 Exterior Municipal Roads ===
    makeRoad('mun-changchun', '长春路', [[350, 1330], [585, 1234], [902, 1098], [1214, 954], [1512, 860], [1820, 804], [2045, 772]], 28, 'municipal'),
    makeRoad('mun-xian', '西安路', [[470, 270], [1160, 294], [1462, 286], [1640, 272], [1900, 236], [2045, 222]], 20, 'municipal'),
    makeRoad('mun-dianxi', '电西胡同', [[464, 520], [452, 680], [435, 818], [437, 945], [454, 1286]], 19, 'municipal'),
    makeRoad('mun-diandong', '电东胡同', [[976, 288], [1032, 515], [1072, 610], [1124, 795], [1182, 968]], 17, 'municipal'),
    makeRoad('mun-xinkai', '新开街', [[1150, 293], [1174, 535], [1192, 778], [1214, 954]], 20, 'municipal'),

    // === Inter-Campus Cross Links ===
    makeRoad('link-living-west', '生活区-西区连接道', [[424, 919], [496, 922]], 14, 'campus'),
    makeRoad('link-west-east', '西区-东区连接道', [[1112, 797], [1159, 788], [1210, 777]], 14, 'campus'),

    // === Living Area (生活区, tilted +7.7° CW) ===
    makeRoad('liv-ns-west', '生活区西侧通道', [[212, 610], [176, 796]], 10, 'campus'),
    makeRoad('liv-ns-sw', '生活区西南通道', [[154, 792], [127, 916]], 10, 'campus'),
    makeRoad('liv-ns-east', '生活区东侧主路', [[294, 622], [272, 756], [312, 774], [297, 868], [316, 892], [434, 918]], 12, 'campus'),
    makeRoad('liv-ns-mid', '生活区宿舍中通道', [[238, 767], [218, 888]], 7, 'footpath'),
    makeRoad('liv-ew-1', '13公寓北路', [[212, 612], [294, 624]], 8, 'campus'),
    makeRoad('liv-ew-2', '13/9公寓间通道', [[205, 646], [286, 658]], 9, 'campus'),
    makeRoad('liv-ew-3', '9/8公寓间通道', [[198, 684], [280, 696]], 9, 'campus'),
    makeRoad('liv-ew-4', '8/7公寓间通道', [[190, 725], [274, 738]], 9, 'campus'),
    makeRoad('liv-ew-5', '7/4-3公寓间通道', [[184, 761], [272, 774]], 9, 'campus'),
    makeRoad('liv-ew-main', '生活区中央大道', [[174, 796], [308, 815]], 13, 'campus'),
    makeRoad('liv-ew-6', '5-6/10-1公寓间通道', [[146, 836], [298, 858]], 10, 'campus'),
    makeRoad('liv-ew-7', '10-1/14-15公寓间通道', [[137, 875], [308, 899]], 10, 'campus'),

    // === West Campus (西校区, tilted -19.3° CCW) ===
    // East-West Avenues
    makeRoad('west-ew-north', '西区北环校内路', [[468, 796], [1052, 581]], 13, 'campus'),
    makeRoad('west-ew-main-n', '西区北中轴大道', [[491, 922], [508, 919], [1016, 734]], 15, 'campus'),
    makeRoad('west-ew-eastgate', '图书馆南至西区东门大道', [[906, 860], [1068, 804], [1124, 795]], 13, 'campus'),
    makeRoad('west-ew-main-s', '西区南中轴大道', [[560, 1060], [1095, 868]], 14, 'campus'),
    makeRoad('west-ew-south', '西区南门内环路', [[804, 1124], [1162, 976]], 13, 'campus'),
    // West Campus Short EW Connectors
    makeRoad('west-ew-tech', '科技楼-储能大楼间通道', [[538, 998], [642, 960]], 11, 'campus'),
    makeRoad('west-ew-xiyuan', '西区球场-犀园间通道', [[626, 926], [774, 872]], 10, 'campus'),
    makeRoad('west-ew-res2', '研二-研一公寓间通道', [[858, 696], [978, 652]], 9, 'campus'),
    makeRoad('west-ew-res1', '研一-信息中心间通道', [[874, 738], [994, 694]], 9, 'campus'),
    makeRoad('west-ew-hosp', '学术中心南通道', [[1014, 980], [1142, 932]], 10, 'campus'),
    // North-South Avenues
    makeRoad('west-ns-west', '西区西外环路', [[468, 796], [508, 919], [546, 1028]], 12, 'campus'),
    makeRoad('west-ns-elec', '电动大楼东侧南北路', [[626, 738], [674, 1008]], 12, 'campus'),
    makeRoad('west-ns-t2w', '二教西侧南北路', [[682, 717], [736, 868]], 12, 'campus'),
    makeRoad('west-ns-track', '西区操场东侧南北路', [[762, 990], [806, 1122]], 13, 'campus'),
    makeRoad('west-ns-spine', '西区南北中轴大道', [[824, 666], [984, 1052]], 15, 'campus'),
    makeRoad('west-ns-sgate', '西区南门礼仪入口道', [[878, 1036], [898, 1094]], 18, 'campus'),
    makeRoad('west-ns-lib', '图书馆东侧南北路', [[968, 613], [1038, 804]], 12, 'campus'),
    makeRoad('west-ns-p4', 'P4西侧南北路', [[985, 910], [1014, 982], [982, 1054]], 11, 'campus'),
    makeRoad('west-ns-east', '西区东外环路', [[1048, 584], [1106, 774], [1162, 976]], 12, 'campus'),
    // Clean geometric park footpaths in West Campus (P4 绿地步道)
    makeRoad('west-path-p4a', 'P4绿地步道A', [[988, 938], [1065, 962]], 6, 'footpath'),
    makeRoad('west-path-p4b', 'P4绿地步道B', [[1012, 982], [1036, 944]], 6, 'footpath'),

    // === East Campus (东校区, tilted -9.7° CCW) ===
    // North-South Avenues
    makeRoad('east-ns-west', '东区西外环路', [[1198, 386], [1226, 518], [1234, 545], [1226, 738], [1222, 774], [1205, 779]], 13, 'campus'),
    makeRoad('east-ns-sport', '体育训练中心东侧路', [[1368, 360], [1394, 514]], 12, 'campus'),
    makeRoad('east-ns-spine-n', '东区北门中轴大道', [[1461, 294], [1492, 500]], 24, 'campus'),
    makeRoad('east-ns-spine-s', '东区南门中轴主大道', [[1428, 526], [1468, 774]], 19, 'campus'),
    makeRoad('east-ns-sgate', '东区南门分道广场入口', [[1468, 774], [1508, 850]], 38, 'campus'),
    makeRoad('east-ns-dorm', '11公寓中轴通道', [[1542, 304], [1558, 394]], 9, 'campus'),
    makeRoad('east-ns-east', '东区东外环路', [[1624, 294], [1668, 488], [1718, 504], [1750, 732]], 13, 'campus'),
    makeRoad('east-ns-service', '东区东侧车行口连线', [[1654, 444], [1698, 440]], 12, 'campus'),
    // East-West Avenues
    makeRoad('east-ew-north', '东区北环内路', [[1296, 330], [1624, 294]], 13, 'campus'),
    makeRoad('east-ew-train', '体育训练中心北路', [[1198, 386], [1372, 360]], 12, 'campus'),
    makeRoad('east-ew-dorm', '11/12公寓间东西路', [[1474, 404], [1646, 382]], 14, 'campus'),
    makeRoad('east-ew-mid-n', '东区中上东西大道', [[1224, 520], [1428, 514], [1492, 500], [1718, 474]], 16, 'campus'),
    makeRoad('east-ew-mid-s', '东区中下双幅大道', [[1224, 735], [1458, 688]], 24, 'campus'),
    makeRoad('east-ew-south', '图书馆南侧P大道', [[1468, 774], [1752, 726]], 15, 'campus'),
  ];

  // Roundabout disk at West-East campus link [1159, 788]
  const roundabouts = [
    {
      id: 'west-east-roundabout',
      center: worldFromSource([1159, 788]),
      outerR: 15 * SOURCE_SCALE,
      innerR: 6.5 * SOURCE_SCALE,
    },
  ];

  // Crisp green road median islands (matching reference plan!)
  const eUx = 0.984, eUy = -0.178;
  const medians = [
    // 3 median islands along East Track/Gym dual carriageway
    makePoly('east-med-1', '东区双幅道绿带1', obliqueRect(1284, 723, eUx, eUy, 24, 2.6)),
    makePoly('east-med-2', '东区双幅道绿带2', obliqueRect(1344, 711, eUx, eUy, 24, 2.6)),
    makePoly('east-med-3', '东区双幅道绿带3', obliqueRect(1404, 699, eUx, eUy, 24, 2.6)),
    // Central oval/chamfered median island at East Campus South Gate
    makePoly('east-sgate-island', '东区南门中央绿岛', obliqueRect(1488, 804, -eUy, eUx, 18, 8.5)),
  ];

  // 3. Clean Architectural Plazas & Paved Courtyards (razor-straight quads & verified campus.json rings)
  const campusPavedByName = new Map();
  for (const a of (campusJson && campusJson.areas) || []) {
    if (a.surface === 'paved' && a.name && a.rings && a.rings[0]) {
      campusPavedByName.set(a.name, a.rings[0]);
    }
  }

  const plazas = [
    // Living Area Plazas
    makePoly('plaza-canteen4', '第四食堂南侧P广场', [[274, 742], [326, 750], [320, 782], [268, 766]]),
    makePoly('plaza-dorm16', '16公寓内院广场', [[146, 734], [186, 740], [180, 772], [140, 766]]),
    makePoly('plaza-canteen2', '第二食堂周边广场', [[310, 832], [384, 842], [376, 902], [302, 888]]),

    // West Campus Plazas
    makePoly('plaza-p6', '电动大楼P6广场', [[592, 818], [670, 790], [685, 832], [608, 860]]),
    makePoly('plaza-p5', '科技楼西侧P5广场', [[518, 932], [588, 907], [608, 962], [538, 987]]),
    makePoly('plaza-p1', '第一教学楼前广场P1', [[792, 1018], [946, 962], [964, 1012], [810, 1068]]),
    makePoly('plaza-hv-yard', '输变电试验中心院落', [[1014, 675], [1072, 654], [1102, 745], [1044, 766]]),
    makePoly('plaza-west-eastgate', '西区东门入口广场', [[1068, 765], [1110, 750], [1124, 798], [1082, 813]]),
    makePoly('plaza-tech-train', '工程训练与机械楼院落', [[636, 750], [696, 728], [728, 818], [668, 840]]),
    makePoly('plaza-stone-surround', '石头楼群北院铺装', [[768, 814], [852, 784], [872, 842], [788, 872]]),

    // East Campus Plazas
    makePoly('plaza-east-north', '东区北门西侧P广场', [[1280, 326], [1452, 306], [1458, 376], [1288, 396]]),
    makePoly('plaza-canteen3', '科技园与第三食堂广场', [[1378, 380], [1474, 368], [1494, 502], [1396, 516]]),
    makePoly('plaza-east-track-west', '东区田径场西侧P广场', [[1212, 524], [1268, 516], [1294, 718], [1232, 730]]),
    makePoly('plaza-east-gym', '综合体育馆四周广场', [[1238, 742], [1438, 704], [1456, 822], [1256, 860]]),
    makePoly('plaza-east-suyuan', '三教前与苏园中心广场', [[1456, 588], [1698, 545], [1728, 718], [1484, 762]]),
    makePoly('plaza-east-south-w', '综合体育馆南停车广场', [[1264, 886], [1448, 842], [1456, 874], [1272, 918]]),
    makePoly('plaza-east-south-e', '东区图书馆南停车广场', [[1614, 764], [1768, 734], [1782, 796], [1628, 826]]),
    makePoly('plaza-east-outer', '东区东侧外广场', [[1694, 444], [1728, 450], [1874, 464], [1890, 412], [1936, 420], [1866, 560], [1822, 584], [1732, 548], [1707, 478]]),
  ];

  // Add the 3 exact verified named plazas directly from campus.json (already in world coords!)
  for (const name of ['第二教学楼前广场', '第二教学楼东侧P2停车区', '石头楼中心方场']) {
    const ring = campusPavedByName.get(name);
    if (ring) plazas.push(makeWorldPoly(`campus-${name}`, name, ring));
  }

  // 4. Clean Geometric Accent Lawns on Top of Plazas (e.g. 苏园 triangular lawn & concentric fan lawn rings)
  const accentLawns = [
    // Iconic triangular green garden south of Teach 3
    makePoly('suyuan-tri-lawn', '苏园三角绿地', [[1518, 610], [1640, 588], [1600, 672]]),
    // Concentric semicircular fan garden lawn strips west of East Library (centered at [1518, 706])
    makePoly('suyuan-fan-1', '苏园扇形绿带1', annularSector(1518, 706, 15, 23, -86, 62, 10)),
    makePoly('suyuan-fan-2', '苏园扇形绿带2', annularSector(1518, 706, 29, 37, -86, 62, 12)),
    makePoly('suyuan-fan-3', '苏园扇形绿带3', annularSector(1518, 706, 43, 51, -86, 62, 14)),
    // West Campus Teach 2 Forecourt crisp square planter beds (6 symmetric beds)
    ...([0, 1, 2].flatMap((col) => [0, 1].map((row) => {
      const cx = 746 + col * 24 + row * 7;
      const cy = 788 - col * 8.5 + row * 18;
      return makePoly(`t2-bed-${col}-${row}`, '二教广场花坛', obliqueRect(cx, cy, 0.944, -0.330, 5, 5));
    }))),
  ];

  // 5. Natural Organic Water Ponds (ONLY the 3 real campus ponds + 1 courtyard pool, smooth curves!)
  const ponds = [
    makePoly('pond-xiyuan', '犀园池塘', smoothClosedCurve([
      [674, 926], [684, 916], [702, 912], [718, 908], [730, 914],
      [734, 926], [724, 935], [706, 932], [690, 934], [676, 933],
    ], 6)),
    makePoly('pond-xinyuan', '芯园池塘', smoothClosedCurve([
      [852, 834], [866, 824], [879, 834], [883, 854], [876, 871],
      [860, 870], [850, 856],
    ], 6)),
    makePoly('pond-suyuan', '苏园水池', smoothClosedCurve([
      [1586, 624], [1597, 618], [1602, 634], [1598, 651], [1587, 646], [1583, 634],
    ], 6)),
    makePoly('pond-computer', '计算机楼内院小池', smoothClosedCurve([
      [970, 868], [982, 862], [994, 864], [992, 873], [978, 875],
    ], 5)),
  ];

  // East Campus Ice Rink (冰场, crisp chamfered quad just north of east-track-basket)
  const iceRink = makePoly('east-ice-rink', '东区冰场', [
    [1358, 536], [1403, 528], [1410, 566], [1365, 574],
  ]);

  function isPointInWater(wx, wy) {
    for (let i = 0; i < ponds.length; i++) {
      const p = ponds[i];
      if (wx < p.x0 || wx > p.x1 || wy < p.y0 || wy > p.y1) continue;
      if (pointInRing(wx, wy, p.pts)) return true;
    }
    return false;
  }

  // Classify any world point into surface kind: 4=water, 3=road, 2=paver, 1=grass, 0=city
  function classifyPoint(wx, wy) {
    if (isPointInWater(wx, wy)) return 4;
    for (let i = 0; i < medians.length; i++) {
      const m = medians[i];
      if (wx >= m.x0 && wx <= m.x1 && wy >= m.y0 && wy <= m.y1 && pointInRing(wx, wy, m.pts)) return 1;
    }
    for (let i = 0; i < accentLawns.length; i++) {
      const a = accentLawns[i];
      if (wx >= a.x0 && wx <= a.x1 && wy >= a.y0 && wy <= a.y1 && pointInRing(wx, wy, a.pts)) return 1;
    }
    for (let i = 0; i < roundabouts.length; i++) {
      const rb = roundabouts[i];
      const d = Math.hypot(wx - rb.center[0], wy - rb.center[1]);
      if (d <= rb.innerR) return 1;
      if (d <= rb.outerR) return 3;
    }
    for (let i = 0; i < roads.length; i++) {
      const r = roads[i];
      if (wx < r.x0 || wx > r.x1 || wy < r.y0 || wy > r.y1) continue;
      const half = r.width * 0.5;
      if (distSqPointToPolyline(wx, wy, r.pts) <= half * half) return 3;
    }
    for (let i = 0; i < plazas.length; i++) {
      const p = plazas[i];
      if (wx >= p.x0 && wx <= p.x1 && wy >= p.y0 && wy <= p.y1 && pointInRing(wx, wy, p.pts)) return 2;
    }
    for (let i = 0; i < regions.length; i++) {
      const rg = regions[i];
      if (wx >= rg.x0 && wx <= rg.x1 && wy >= rg.y0 && wy <= rg.y1 && pointInRing(wx, wy, rg.pts)) return 1;
    }
    return 0;
  }

  return Object.freeze({
    regions,
    wallSegments,
    gates,
    roads,
    roundabouts,
    medians,
    plazas,
    accentLawns,
    ponds,
    iceRink,
    isPointInWater,
    classifyPoint,
  });
}
