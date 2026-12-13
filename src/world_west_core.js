/* 云上东电 v2 · 西区核心校园完整环网布局与纯碰撞模块 (src/world_west_core.js)
 * 140 x 100 格（2240 x 1600 px = 280 m x 200 m），严格沿用原版 -1111 真实校园骨架 + v2 实体素材重做：
 * - 中南核心：石头楼三合院（主楼正朝南 + 西/东配楼竖向侧朝广场）+ 中央石板广场与圆心砖
 * - 南侧合围：第一教学楼（teach1_main）+ 南广场与主干道林荫大道
 * - 西北片区：第二教学楼（B114）+ 树池松广场
 * - 中西运动区：3 联/双联蓝色硬地网球场 + 红绿双联室外篮球场
 * - 东北园林与东侧学术翼：芯园多叶翡翠大湖/青石拱桥/八角水榭亭 + 西区图书馆 + 计算机楼
 */
import { TILE_PX, roofRectToFootprintCollider } from './coords.js';

export const WORLD_COLS = 140;
export const WORLD_ROWS = 100;
export const WORLD_W = WORLD_COLS * TILE_PX; // 2240 px = 280 m
export const WORLD_H = WORLD_ROWS * TILE_PX; // 1600 px = 200 m

// Anchor B144 Stone Building main entrance center (832, 640) directly to v2_west_core ortho [448, 396]
export const WORLD_LOCAL_ANCHOR_PX = Object.freeze([832, 640]);

// Authentic West Campus Sports Complex (matching native-gardens-study.png & ortho_west_core_grid2m.png)
export const TENNIS_COURT_RECT = Object.freeze({
  x: 16,  // col 1
  y: 624, // row 39
  w: 144, // 9 tiles = 18m (2 crisp sky-blue hard-surface tennis courts)
  h: 240, // 15 tiles = 30m
});

export const BASKETBALL_COURT_RECT = Object.freeze({
  x: 192, // col 12
  y: 624, // row 39
  w: 224, // 14 tiles = 28m (2 side-by-side full terracotta/emerald basketball courts)
  h: 240, // 15 tiles = 30m
});

// =========================================================================
// ORGANIC MULTI-LOBE XIN GARDEN LAKE SDF (< 0 water, 0..10 mossy stone bank)
// =========================================================================
function smoothMin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0.0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

export function lakeSdf(wx, wy) {
  if (wx < 1130 || wx > 1600 || wy < 190 || wy > 640) return 999;

  const wobble = Math.sin(wy * 0.036 + 0.6) * 5.2 + Math.cos(wx * 0.031 - wy * 0.018) * 4.4;
  const dNorth = (Math.hypot((wx - 1352) / 154, (wy - 310) / 76) - 1.0) * 76;
  const dSouth = (Math.hypot((wx - 1352) / 158, (wy - 522) / 78) - 1.0) * 78;
  const dWaist = (Math.hypot((wx - 1352) / 42, (wy - 416) / 108) - 1.0) * 42;

  const dLobes = smoothMin(dNorth, dSouth, 18);
  return smoothMin(dLobes, dWaist, 22) + wobble;
}

// =========================================================================
// TERRAIN TILE GRID (0=lawn, 1=plaza, 2=plazaBorder, 3=cobble, 4=asphalt)
// =========================================================================
export function buildWestCoreGrid() {
  const grid = new Uint8Array(WORLD_COLS * WORLD_ROWS);
  const setTile = (c, r, t) => {
    if (c >= 0 && c < WORLD_COLS && r >= 0 && r < WORLD_ROWS) {
      grid[r * WORLD_COLS + c] = t;
    }
  };
  const fillRect = (c0, r0, c1, r1, t) => {
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) setTile(c, r, t);
    }
  };
  const framePlaza = (c0, r0, c1, r1) => {
    fillRect(c0, r0, c1, r1, 1);
    for (let c = c0; c <= c1; c++) {
      setTile(c, r0, 2);
      setTile(c, r1, 2);
    }
    for (let r = r0; r <= r1; r++) {
      setTile(c0, r, 2);
      setTile(c1, r, 2);
    }
  };

  grid.fill(0);

  // 1. Central East-West Campus Main Asphalt Avenue (rows 65..70) + cobblestone sidewalks (rows 63..64 & 71)
  fillRect(0, 65, WORLD_COLS - 1, 70, 4);
  fillRect(0, 63, WORLD_COLS - 1, 64, 3);
  fillRect(0, 71, WORLD_COLS - 1, 71, 3);

  // 2. Zone 1: Stone Building U-Courtyard Central Square Plaza (cols 38..65, rows 40..57)
  framePlaza(38, 40, 65, 57);
  fillRect(48, 38, 55, 40, 1); // Flush granite apron beneath B144 steps
  fillRect(49, 57, 54, 63, 3); // Axial south promenade to main avenue
  fillRect(36, 25, 37, 63, 3); // West courtyard lane
  fillRect(66, 25, 67, 63, 3); // East courtyard lane
  fillRect(36, 25, 67, 26, 3); // North walkway behind Main Stone Building

  // Aprons around vertical West & East Stone Wings
  fillRect(28, 56, 37, 58, 3);
  fillRect(28, 58, 31, 63, 3);
  fillRect(66, 56, 77, 58, 3);
  fillRect(72, 58, 75, 63, 3);

  // Walkways framing the West Sports Complex (Blue Tennis Courts + Red/Green Basketball Courts)
  fillRect(10, 35, 11, 63, 3); // Promenade separating Blue Tennis Courts & Basketball Courts!
  fillRect(10, 56, 27, 57, 3);
  fillRect(26, 35, 27, 57, 3);

  // 3. Zone 2: Second Teaching Building (B114) Grand South Tree-Planter Plaza (cols 8..35, rows 20..33)
  framePlaza(8, 20, 35, 33);
  fillRect(19, 19, 26, 20, 1);
  fillRect(20, 20, 25, 33, 3);
  fillRect(35, 25, 37, 28, 3);
  fillRect(5, 20, 6, 35, 3);
  fillRect(5, 34, 36, 35, 3);

  // 4. Zone 3: Xin Garden Cobblestone Lakeside Paths & Pavilion Granite Terrace
  fillRect(67, 25, 81, 27, 3);
  framePlaza(88, 23, 100, 29);
  fillRect(87, 25, 89, 27, 3);
  fillRect(67, 12, 104, 13, 3);
  fillRect(101, 12, 103, 63, 3); // East Garden Avenue separating Xin Garden & East Academic Wing!
  fillRect(67, 40, 103, 41, 3);
  fillRect(84, 41, 85, 63, 3);

  // 5. Zone 4 (South Closing Landmark): First Teaching Building (一教) South Monumental Forecourt Plaza
  framePlaza(35, 86, 68, 96);
  fillRect(48, 84, 55, 86, 1); // Flush granite apron beneath Teach 1 front steps
  fillRect(49, 96, 54, 99, 3); // South campus axial gate promenade
  // West & east loop avenues connecting Main Campus Avenue (row 70) around Teach 1 down to South Forecourt!
  fillRect(33, 71, 35, 96, 3);
  fillRect(68, 71, 70, 96, 3);

  // 6. Zone 5 (East Academic Wing): West Campus Library Plaza & Computer Building Courtyard
  // West Library Reading Plaza (cols 106..131, rows 24..34)
  framePlaza(106, 24, 131, 34);
  fillRect(114, 22, 121, 24, 1); // Flush granite apron beneath Library broad steps
  fillRect(100, 25, 106, 27, 3); // Direct promenade linking Xin Garden Pavilion Terrace -> West Library!
  fillRect(116, 34, 119, 41, 3); // Axial north-south walkway between West Library & Computer Building
  fillRect(103, 38, 132, 39, 3); // Cross garden lane

  // Computer Science Building Courtyard Plaza (cols 108..128, rows 52..62)
  framePlaza(108, 52, 128, 62);
  fillRect(115, 51, 120, 52, 1); // Flush granite apron beneath Computer Bldg steps
  fillRect(116, 62, 119, 64, 3); // Direct entrance onto Campus Main Avenue
  fillRect(103, 55, 108, 57, 3); // West connector toward East Stone Wing & Xin Garden

  return grid;
}

// =========================================================================
// HERO LANDMARK BUILDINGS (8 landmarks, Plan A 16px aligned + 0.5m inset)
// =========================================================================
function makeBuilding({ id, spriteKey, name, x, y, baselineOffsetY, sortY, roofRects, extraColliders = [], porchLights = [] }) {
  const colliders = Object.freeze(roofRects.map((r) => Object.freeze(roofRectToFootprintCollider(r))));
  return Object.freeze({
    id,
    spriteKey,
    name,
    x,
    y,
    baselineY: y + baselineOffsetY,
    sortY,
    roofRects: Object.freeze(roofRects.map((r) => Object.freeze({ ...r }))),
    colliders,
    extraColliders: Object.freeze(extraColliders.map((c) => Object.freeze({ ...c }))),
    porchLights: Object.freeze(porchLights.map((p) => Object.freeze({ ...p }))),
  });
}

export const BUILDING_INSTANCES = Object.freeze([
  // 1. 石头楼群·主楼 (B144, front-facing south, 384x208 -> col 40, row 28)
  makeBuilding({
    id: 'B144_main',
    spriteKey: 'B144_stone_main',
    name: '石头楼群·主楼',
    x: 640,
    y: 448,
    baselineOffsetY: 192,
    sortY: 608,
    roofRects: [
      { x: 640 + 16, y: 448 + 104, w: 132, h: 98 },
      { x: 640 + 148, y: 448 + 96, w: 88, h: 72 },
      { x: 640 + 236, y: 448 + 104, w: 132, h: 98 },
    ],
    extraColliders: [
      { x: 640 + 144, y: 448 + 166, w: 12, h: 40 },
      { x: 640 + 228, y: 448 + 166, w: 12, h: 40 },
    ],
    porchLights: [
      { x: 640 + 150, y: 448 + 162, r: 74 },
      { x: 640 + 234, y: 448 + 162, r: 74 },
    ],
  }),

  // 2. 石头楼群·西配楼 (VERTICAL side-facing EAST, 128x240 -> col 29, row 41)
  makeBuilding({
    id: 'stone_wing_west',
    spriteKey: 'stone_wing_west',
    name: '石头楼群·西配楼',
    x: 464,
    y: 656,
    baselineOffsetY: 232,
    sortY: 874,
    roofRects: [
      { x: 464 + 12, y: 656 + 132, w: 88, h: 100 },
      { x: 464 + 12, y: 656 + 44, w: 88, h: 92 },
    ],
    extraColliders: [
      { x: 464 + 100, y: 656 + 90, w: 12, h: 36 },
    ],
    porchLights: [
      { x: 464 + 114, y: 656 + 108, r: 72 },
    ],
  }),

  // 3. 石头楼群·东配楼 (VERTICAL side-facing WEST, 128x240 -> col 68, row 41)
  makeBuilding({
    id: 'stone_wing_east',
    spriteKey: 'stone_wing_east',
    name: '石头楼群·东配楼',
    x: 1088,
    y: 656,
    baselineOffsetY: 232,
    sortY: 874,
    roofRects: [
      { x: 1088 + 28, y: 656 + 132, w: 88, h: 100 },
      { x: 1088 + 28, y: 656 + 44, w: 88, h: 92 },
    ],
    extraColliders: [
      { x: 1088 + 16, y: 656 + 90, w: 12, h: 36 },
    ],
    porchLights: [
      { x: 1088 + 14, y: 656 + 108, r: 72 },
    ],
  }),

  // 4. 第二教学楼 (B114, 448x240 -> col 9, row 6)
  makeBuilding({
    id: 'B114_teach2',
    spriteKey: 'teach2_main',
    name: '第二教学楼',
    x: 144,
    y: 96,
    baselineOffsetY: 222,
    sortY: 294,
    roofRects: [
      { x: 144 + 18, y: 96 + 112, w: 96, h: 112 },
      { x: 144 + 114, y: 96 + 96, w: 220, h: 110 },
      { x: 144 + 334, y: 96 + 112, w: 96, h: 112 },
    ],
    extraColliders: [
      { x: 144 + 160, y: 96 + 204, w: 10, h: 20 },
      { x: 144 + 280, y: 96 + 204, w: 10, h: 20 },
    ],
    porchLights: [
      { x: 144 + 224, y: 96 + 196, r: 108 },
      { x: 144 + 178, y: 96 + 210, r: 64 },
      { x: 144 + 270, y: 96 + 210, r: 64 },
    ],
  }),

  // 5. 芯园·八角水榭亭 (96x112 -> col 93, row 20)
  makeBuilding({
    id: 'xin_pavilion',
    spriteKey: 'xin_pavilion',
    name: '芯园·八角水榭亭',
    x: 1488,
    y: 320,
    baselineOffsetY: 102,
    sortY: 414,
    roofRects: [
      { x: 1488 + 16, y: 320 + 62, w: 64, h: 36 },
    ],
    porchLights: [
      { x: 1488 + 48, y: 320 + 74, r: 92 },
    ],
  }),

  // 6. 第一教学楼 (South closing monumental hall aligned dead-center on Stone Courtyard axis x=832! 480x256 -> col 37, row 71)
  makeBuilding({
    id: 'teach1_main',
    spriteKey: 'teach1_main',
    name: '第一教学楼',
    x: 592,
    y: 1136,
    baselineOffsetY: 244,
    sortY: 1356, // North of walkable front granite steps (y=1360..1384)
    roofRects: [
      { x: 592 + 12, y: 1136 + 88, w: 174, h: 142 },  // Left wing body
      { x: 592 + 186, y: 1136 + 76, w: 108, h: 144 }, // Central portico (leaves front steps walkable!)
      { x: 592 + 294, y: 1136 + 88, w: 174, h: 142 }, // Right wing body
    ],
    extraColliders: [
      { x: 592 + 176, y: 1136 + 216, w: 14, h: 28 },  // Left portico stair cheek
      { x: 592 + 290, y: 1136 + 216, w: 14, h: 28 },  // Right portico stair cheek
    ],
    porchLights: [
      { x: 592 + 240, y: 1136 + 224, r: 96 },
      { x: 592 + 188, y: 1136 + 224, r: 64 },
      { x: 592 + 292, y: 1136 + 224, r: 64 },
    ],
  }),

  // 7. 西区图书馆 (East Academic Wing north anchor, 352x224 -> col 107, row 11, center x=1888)
  makeBuilding({
    id: 'west_library',
    spriteKey: 'west_library',
    name: '西区图书馆',
    x: 1712,
    y: 176,
    baselineOffsetY: 212,
    sortY: 364, // North of broad walkable granite steps (y=368..392)
    roofRects: [
      { x: 1712 + 18, y: 176 + 84, w: 106, h: 120 },  // Left terracotta + cream wing
      { x: 1712 + 124, y: 176 + 76, w: 104, h: 112 }, // Central columned glass atrium
      { x: 1712 + 228, y: 176 + 84, w: 106, h: 120 }, // Right terracotta + cream wing
    ],
    extraColliders: [
      { x: 1712 + 114, y: 176 + 184, w: 14, h: 30 },  // Left stair balustrade
      { x: 1712 + 224, y: 176 + 184, w: 14, h: 30 },  // Right stair balustrade
    ],
    porchLights: [
      { x: 1712 + 176, y: 176 + 176, r: 104 },        // Monumental glowing library glass portal!
    ],
  }),

  // 8. 计算机楼 (East Academic Wing south anchor, directly south of West Library, 256x192 -> col 110, row 41)
  makeBuilding({
    id: 'computer_bldg',
    spriteKey: 'computer_bldg',
    name: '计算机楼',
    x: 1760,
    y: 656,
    baselineOffsetY: 182,
    sortY: 822,
    roofRects: [
      { x: 1760 + 6, y: 656 + 68, w: 72, h: 106 },
      { x: 1760 + 78, y: 656 + 62, w: 100, h: 102 },
      { x: 1760 + 178, y: 656 + 68, w: 72, h: 106 },
    ],
    porchLights: [
      { x: 1760 + 128, y: 656 + 162, r: 80 },
    ],
  }),
]);

export const BRIDGE_INSTANCE = Object.freeze({
  id: 'xin_bridge',
  spriteKey: 'xin_bridge',
  x: 1296,
  y: 384,
  w: 112,
  h: 64,
  deckRect: Object.freeze({ x: 1284, y: 406, w: 136, h: 20 }),
  balustradeColliders: Object.freeze([
    Object.freeze({ x: 1298, y: 386, w: 108, h: 16 }),
    Object.freeze({ x: 1298, y: 429, w: 108, h: 14 }),
  ]),
});

// =========================================================================
// TREES & HIGH-DENSITY CAMPUS STREET PROPS ACROSS ALL 5 DISTRICTS
// =========================================================================
export const TREE_PLACEMENTS = Object.freeze([
  // Stone Courtyard framing trees
  { kind: 'tree_elm', x: 556, y: 548 },
  { kind: 'tree_poplar', x: 604, y: 522 },
  { kind: 'tree_pine', x: 548, y: 626 },
  { kind: 'tree_elm', x: 1108, y: 556 },
  { kind: 'tree_poplar', x: 1064, y: 522 },
  { kind: 'tree_pine', x: 1116, y: 624 },
  // Flanking park groves beside West Sports Complex & East Stone Wing
  { kind: 'tree_elm', x: 1264, y: 748 },
  { kind: 'tree_poplar', x: 1244, y: 846 },
  { kind: 'tree_pine', x: 1292, y: 924 },
  // Main Campus Avenue shade trees
  { kind: 'tree_poplar', x: 112, y: 992 },
  { kind: 'tree_elm', x: 352, y: 992 },
  { kind: 'tree_poplar', x: 624, y: 992 },
  { kind: 'tree_elm', x: 1036, y: 992 },
  { kind: 'tree_poplar', x: 1244, y: 992 },
  { kind: 'tree_elm', x: 1472, y: 992 },
  { kind: 'tree_poplar', x: 1680, y: 992 },
  { kind: 'tree_elm', x: 2096, y: 992 },

  // Second Teaching Building (B114) woods & 4 pitted pines
  { kind: 'tree_elm', x: 66, y: 208 },
  { kind: 'tree_poplar', x: 106, y: 152 },
  { kind: 'tree_pine', x: 84, y: 312 },
  { kind: 'tree_elm', x: 656, y: 196 },
  { kind: 'tree_poplar', x: 624, y: 144 },
  { kind: 'tree_pine', x: 652, y: 304 },
  { kind: 'tree_pine', x: 208, y: 382 },
  { kind: 'tree_pine', x: 208, y: 468 },
  { kind: 'tree_pine', x: 528, y: 382 },
  { kind: 'tree_pine', x: 528, y: 468 },
  { kind: 'tree_elm', x: 642, y: 486 },
  { kind: 'tree_poplar', x: 688, y: 462 },

  // Xin Garden Jiangnan weeping willows & northern park woods
  { kind: 'tree_willow', x: 1184, y: 316 },
  { kind: 'tree_willow', x: 1218, y: 254 },
  { kind: 'tree_willow', x: 1492, y: 242 },
  { kind: 'tree_willow', x: 1178, y: 504 },
  { kind: 'tree_willow', x: 1236, y: 586 },
  { kind: 'tree_willow', x: 1496, y: 572 },
  { kind: 'tree_willow', x: 1554, y: 492 },
  { kind: 'tree_elm', x: 1140, y: 168 },
  { kind: 'tree_poplar', x: 1352, y: 156 },
  { kind: 'tree_pine', x: 1598, y: 256 },
  { kind: 'tree_pine', x: 1588, y: 614 },

  // First Teaching Building (South Ring) framing park groves
  { kind: 'tree_elm', x: 468, y: 1244 },
  { kind: 'tree_poplar', x: 492, y: 1344 },
  { kind: 'tree_pine', x: 472, y: 1446 },
  { kind: 'tree_elm', x: 1196, y: 1244 },
  { kind: 'tree_poplar', x: 1168, y: 1348 },
  { kind: 'tree_pine', x: 1188, y: 1446 },
  { kind: 'tree_elm', x: 280, y: 1320 },
  { kind: 'tree_poplar', x: 1396, y: 1316 },

  // West Campus Library & Computer Building (East Academic Wing) park trees
  { kind: 'tree_elm', x: 1684, y: 278 },
  { kind: 'tree_poplar', x: 1708, y: 144 },
  { kind: 'tree_elm', x: 2112, y: 274 },
  { kind: 'tree_poplar', x: 2088, y: 148 },
  { kind: 'tree_pine', x: 2136, y: 416 },
  { kind: 'tree_elm', x: 2124, y: 544 },
  { kind: 'tree_pine', x: 1692, y: 744 },
  { kind: 'tree_elm', x: 2094, y: 752 },
  { kind: 'tree_poplar', x: 2116, y: 868 },
]);

export const PROP_PLACEMENTS = Object.freeze([
  // --- Zone 1: Stone Building U-Courtyard & Central Square ---
  { kind: 'streetlamp', x: 728, y: 688, light: true },
  { kind: 'streetlamp', x: 936, y: 688, light: true },
  { kind: 'streetlamp', x: 728, y: 880, light: true },
  { kind: 'streetlamp', x: 936, y: 880, light: true },
  { kind: 'streetlamp', x: 636, y: 924, light: true },
  { kind: 'streetlamp', x: 1028, y: 924, light: true },
  { kind: 'streetlamp', x: 452, y: 912, light: true },
  { kind: 'streetlamp', x: 1208, y: 912, light: true },
  { kind: 'streetlamp', x: 760, y: 1018, light: true },
  { kind: 'streetlamp', x: 904, y: 1018, light: true },

  { kind: 'planter', x: 684, y: 688, col: [-16, -8, 32, 10] },
  { kind: 'planter', x: 980, y: 688, col: [-16, -8, 32, 10] },
  { kind: 'planter', x: 684, y: 880, col: [-16, -8, 32, 10] },
  { kind: 'planter', x: 980, y: 880, col: [-16, -8, 32, 10] },
  { kind: 'bench', x: 662, y: 784, col: [-14, -6, 28, 8] },
  { kind: 'bench', x: 1002, y: 784, col: [-14, -6, 28, 8] },
  { kind: 'bench', x: 778, y: 896, col: [-14, -6, 28, 8] },
  { kind: 'bench', x: 886, y: 896, col: [-14, -6, 28, 8] },
  { kind: 'noticeboard', x: 664, y: 652, col: [-18, -6, 36, 8] },
  { kind: 'bikerack', x: 996, y: 654, col: [-22, -6, 44, 10] },
  { kind: 'trashbin', x: 706, y: 652, col: [-5, -5, 10, 7] },
  { kind: 'trashbin', x: 958, y: 896, col: [-5, -5, 10, 7] },
  { kind: 'sculpture', x: 664, y: 734, col: [-12, -10, 24, 14] },

  // --- Zone 2: Second Teaching Building (B114) Grand South Plaza ---
  { kind: 'streetlamp', x: 278, y: 368, light: true },
  { kind: 'streetlamp', x: 458, y: 368, light: true },
  { kind: 'streetlamp', x: 278, y: 492, light: true },
  { kind: 'streetlamp', x: 458, y: 492, light: true },
  { kind: 'streetlamp', x: 596, y: 444, light: true },
  { kind: 'planter', x: 248, y: 356, col: [-16, -8, 32, 10] },
  { kind: 'planter', x: 488, y: 356, col: [-16, -8, 32, 10] },
  { kind: 'planter', x: 248, y: 504, col: [-16, -8, 32, 10] },
  { kind: 'planter', x: 488, y: 504, col: [-16, -8, 32, 10] },
  { kind: 'bench', x: 282, y: 430, col: [-14, -6, 28, 8] },
  { kind: 'bench', x: 454, y: 430, col: [-14, -6, 28, 8] },
  { kind: 'noticeboard', x: 170, y: 492, col: [-18, -6, 36, 8] },
  { kind: 'bikerack', x: 548, y: 510, col: [-22, -6, 44, 10] },
  { kind: 'trashbin', x: 298, y: 368, col: [-5, -5, 10, 7] },
  { kind: 'trashbin', x: 438, y: 492, col: [-5, -5, 10, 7] },

  // --- Zone 3: Xin Garden Classical Lakeside Promenade ---
  { kind: 'streetlamp', x: 1244, y: 394, light: true },
  { kind: 'streetlamp', x: 1452, y: 394, light: true },
  { kind: 'streetlamp', x: 1126, y: 418, light: true },
  { kind: 'streetlamp', x: 1352, y: 632, light: true },
  { kind: 'streetlamp', x: 1352, y: 204, light: true },
  { kind: 'bench', x: 1152, y: 386, col: [-14, -6, 28, 8] },
  { kind: 'bench', x: 1478, y: 456, col: [-14, -6, 28, 8] },
  { kind: 'bench', x: 1352, y: 652, col: [-14, -6, 28, 8] },
  { kind: 'planter', x: 1574, y: 444, col: [-16, -8, 32, 10] },
  { kind: 'trashbin', x: 1226, y: 444, col: [-5, -5, 10, 7] },

  // --- Zone 4: First Teaching Building (一教) South Forecourt Plaza ---
  { kind: 'streetlamp', x: 744, y: 1412, light: true },
  { kind: 'streetlamp', x: 920, y: 1412, light: true },
  { kind: 'streetlamp', x: 640, y: 1496, light: true },
  { kind: 'streetlamp', x: 1024, y: 1496, light: true },
  { kind: 'planter', x: 694, y: 1412, col: [-16, -8, 32, 10] },
  { kind: 'planter', x: 970, y: 1412, col: [-16, -8, 32, 10] },
  { kind: 'bench', x: 702, y: 1496, col: [-14, -6, 28, 8] },
  { kind: 'bench', x: 962, y: 1496, col: [-14, -6, 28, 8] },
  { kind: 'noticeboard', x: 616, y: 1404, col: [-18, -6, 36, 8] },
  { kind: 'bikerack', x: 1036, y: 1408, col: [-22, -6, 44, 10] },
  { kind: 'trashbin', x: 766, y: 1496, col: [-5, -5, 10, 7] },

  // --- Zone 5: West Campus Library & Computer Building (East Academic Wing) ---
  { kind: 'streetlamp', x: 1804, y: 422, light: true },
  { kind: 'streetlamp', x: 1972, y: 422, light: true },
  { kind: 'streetlamp', x: 1804, y: 516, light: true },
  { kind: 'streetlamp', x: 1972, y: 516, light: true },
  { kind: 'streetlamp', x: 1808, y: 882, light: true },
  { kind: 'streetlamp', x: 1968, y: 882, light: true },
  { kind: 'planter', x: 1756, y: 424, col: [-16, -8, 32, 10] },
  { kind: 'planter', x: 2020, y: 424, col: [-16, -8, 32, 10] },
  { kind: 'bench', x: 1764, y: 500, col: [-14, -6, 28, 8] },
  { kind: 'bench', x: 2012, y: 500, col: [-14, -6, 28, 8] },
  { kind: 'bikerack', x: 2036, y: 454, col: [-22, -6, 44, 10] },
  { kind: 'noticeboard', x: 1760, y: 874, col: [-18, -6, 36, 8] },
  { kind: 'bench', x: 1994, y: 944, col: [-14, -6, 28, 8] },
  { kind: 'trashbin', x: 1834, y: 516, col: [-5, -5, 10, 7] },
]);

// =========================================================================
// LANDMARK TELEPORT / QUICK-JUMP DESTINATIONS (5 Core Campus Landmarks)
// =========================================================================
export const LANDMARKS = Object.freeze({
  'stone-plaza': Object.freeze({
    id: 'stone-plaza',
    label: '石头楼群 · 三合院广场',
    shortLabel: '🏛️ 石头楼',
    spawn: Object.freeze({ x: 832, y: 706 }),
    camOffsetY: -54,
  }),
  teach2: Object.freeze({
    id: 'teach2',
    label: '第二教学楼 · 树池广场',
    shortLabel: '🏫 二教',
    spawn: Object.freeze({ x: 368, y: 356 }),
    camOffsetY: -66,
  }),
  'xin-garden': Object.freeze({
    id: 'xin-garden',
    label: '芯园 · 水榭拱桥',
    shortLabel: '🌿 芯园',
    spawn: Object.freeze({ x: 1266, y: 416 }),
    camOffsetY: -36,
  }),
  teach1: Object.freeze({
    id: 'teach1',
    label: '第一教学楼 · 南广场',
    shortLabel: '🎓 一教',
    spawn: Object.freeze({ x: 832, y: 1418 }),
    camOffsetY: -76, // Frames full monumental 5-story First Teaching Building + granite steps!
  }),
  library: Object.freeze({
    id: 'library',
    label: '西区图书馆 · 阅览广场',
    shortLabel: '📚 图书馆',
    spawn: Object.freeze({ x: 1888, y: 432 }),
    camOffsetY: -68, // Frames full columned glass portal + terracotta reading wings!
  }),
});

export function getZoneIdAt(wx, wy) {
  if (wx >= 1648) return 'library';
  if (wy >= 1112) return 'teach1';
  if (wx >= 1096 && wy <= 664) return 'xin-garden';
  if (wx <= 632 && wy <= 568) return 'teach2';
  return 'stone-plaza';
}

export function getZoneLabelAt(wx, wy) {
  if (wx >= 1648 && wy >= 640) return '计算机楼 · 东侧学术翼';
  if (wx >= 1648) return '西区图书馆 · 阅览广场';
  if (wy >= 1112) return '第一教学楼 · 南广场';
  if (wx >= 1096 && wy <= 664) return '芯园 · 水榭拱桥';
  if (wx <= 632 && wy <= 568) return '第二教学楼 · 树池广场';
  if (wx <= 430 && wy >= 610 && wy <= 880) return '西校区 · 网球与篮球场';
  if (wy >= 1016 && wy < 1112) return '西校区 · 中心林荫大道';
  return '石头楼群 · 三合院广场';
}

// =========================================================================
// UNIFIED SOLID COLLIDERS & WALKABILITY CHECK
// =========================================================================
const _colliders = [];

for (const b of BUILDING_INSTANCES) {
  for (const c of b.colliders) _colliders.push(c);
  for (const c of b.extraColliders) _colliders.push(c);
}
for (const c of BRIDGE_INSTANCE.balustradeColliders) {
  _colliders.push(c);
}
for (const t of TREE_PLACEMENTS) {
  _colliders.push(Object.freeze({ x: t.x - 7, y: t.y - 6, w: 14, h: 8 }));
}
for (const p of PROP_PLACEMENTS) {
  if (p.col) {
    _colliders.push(Object.freeze({ x: p.x + p.col[0], y: p.y + p.col[1], w: p.col[2], h: p.col[3] }));
  } else if (p.kind === 'streetlamp') {
    _colliders.push(Object.freeze({ x: p.x - 4, y: p.y - 4, w: 8, h: 6 }));
  }
}

export const solidColliders = Object.freeze(_colliders);

export function isOnBridgeDeck(wx, wy) {
  const d = BRIDGE_INSTANCE.deckRect;
  return wx >= d.x && wx <= d.x + d.w && wy >= d.y && wy <= d.y + d.h;
}

export function isWalkable(wx, wy) {
  const halfW = 5;
  const halfH = 3;
  if (wx - halfW < 8 || wx + halfW > WORLD_W - 8 || wy - halfH < 12 || wy + halfH > WORLD_H - 8) {
    return false;
  }
  if (!isOnBridgeDeck(wx, wy)) {
    if (
      lakeSdf(wx, wy) < 2 ||
      lakeSdf(wx - halfW, wy - halfH) < 2 ||
      lakeSdf(wx + halfW, wy - halfH) < 2 ||
      lakeSdf(wx - halfW, wy + halfH) < 2 ||
      lakeSdf(wx + halfW, wy + halfH) < 2
    ) {
      return false;
    }
  }
  for (const box of solidColliders) {
    if (wx + halfW > box.x && wx - halfW < box.x + box.w && wy + halfH > box.y && wy - halfH < box.y + box.h) {
      return false;
    }
  }
  return true;
}
