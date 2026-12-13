/* 云上东电 v2 · 16×16 像素地砖、高密度校园街景道具与 16×32 角色精灵生成器 (src/tiles_props.js)
 * 严格遵循 1×1 游戏像素（1 格 = 16px = 2m），深色相轮廓、冷暖受光、零模糊。
 */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
}

function hash(x, y) {
  let h = Math.imul(x | 0, 1597334677) ^ Math.imul(y | 0, 3812015801);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0);
}

// =========================================================================
// 1. 16x16 GROUND TILES (Chef RPG warm granite, tour_08 cobblestones, lush lawn, snow)
// =========================================================================

export function buildTileSet(snow = false) {
  const tiles = {};

  // A. Weathered Chef RPG Granite Plaza Slabs (8 rich organic variants — breaks mechanical grid repetition!)
  tiles.plaza = [0, 1, 2, 3, 4, 5, 6, 7].map((v) => {
    const { c, ctx } = makeCanvas(16, 16);
    const tones = snow
      ? ['#d7e2eb', '#d0dce6', '#dce6ef', '#c9d7e3']
      : ['#cec4b0', '#c7bda8', '#d4cab6', '#bfb5a1'];
    const lit = snow ? '#eef5fb' : '#e0d6c2';
    const seam = snow ? '#a5b7c8' : '#a19889';
    const deepSeam = snow ? '#8fa3b6' : '#857d71';
    px(ctx, 0, 0, 16, 16, tones[v & 3]);

    // Soft subtle 16x16 large stone flagstone (or offset 8x16 bond) so slabs don't look like tiny repetitive grids
    const bond = (v === 2 || v === 5);
    if (bond) {
      // Staggered wide architectural granite blocks (16x8)
      for (let r = 0; r < 2; r++) {
        const y0 = r * 8;
        const splitX = r === 0 ? 10 : 5;
        px(ctx, 0, y0, 16, 7, tones[(v + r) & 3]);
        px(ctx, 0, y0, 16, 1, lit);
        px(ctx, 0, y0 + 7, 16, 1, seam);
        px(ctx, splitX, y0, 1, 8, seam);
        if (splitX + 1 < 16) px(ctx, splitX + 1, y0 + 1, 1, 6, lit);
      }
    } else {
      // Large 16x16 weathered granite slab with soft subtle inner bevel & natural stone patina
      px(ctx, 0, 0, 16, 1, lit);
      px(ctx, 0, 0, 1, 16, lit);
      px(ctx, 0, 15, 16, 1, seam);
      px(ctx, 15, 0, 1, 16, seam);
      // Soft diagonal mineral grain / wear marks
      for (let i = 0; i < 7; i++) {
        const h = hash(i * 19 + v * 41, 73);
        const gx = 2 + (h % 11);
        const gy = 2 + ((h >>> 4) % 11);
        px(ctx, gx, gy, 2, 1, (i & 1) ? tones[(v + 2) & 3] : lit);
      }
      if (v === 3 || v === 6) {
        // Hairline weathered crack
        px(ctx, 4, 5, 3, 1, deepSeam);
        px(ctx, 7, 6, 2, 1, deepSeam);
      }
      if (!snow && v === 4) {
        // Tiny moss & grass blade sprouting at slab corner (Chef RPG lived-in charm)
        px(ctx, 13, 13, 2, 2, '#5c8252');
        px(ctx, 14, 12, 1, 2, '#86ab63');
      }
      if (!snow && v === 7) {
        // Two tiny fallen sunlit leaves on warm granite
        px(ctx, 5, 10, 2, 1, '#c9884a');
        px(ctx, 10, 4, 1, 1, '#b86842');
      }
      if (snow && (v === 1 || v === 6)) {
        // Soft wind-blown snow drift patch across stone corner
        px(ctx, 1, 1, 7, 4, '#eef5fc');
        px(ctx, 2, 5, 4, 2, '#e2edf7');
      }
    }
    return c;
  });

  // B. Dark Border Granite Trim Tile (frames the central Stone Building square like 144.jpg)
  {
    const { c, ctx } = makeCanvas(16, 16);
    px(ctx, 0, 0, 16, 16, snow ? '#b9cad8' : '#a8a095');
    px(ctx, 0, 0, 16, 1, snow ? '#dce8f2' : '#c6beaf');
    px(ctx, 0, 15, 16, 1, snow ? '#869bb0' : '#74706c');
    px(ctx, 0, 0, 1, 16, snow ? '#dce8f2' : '#c6beaf');
    px(ctx, 15, 0, 1, 16, snow ? '#869bb0' : '#74706c');
    px(ctx, 7, 0, 1, 16, snow ? '#95a9bc' : '#857f78');
    px(ctx, 0, 7, 16, 1, snow ? '#95a9bc' : '#857f78');
    tiles.plazaBorder = c;
  }

  // C. Authentic tour_08.jpg Weathered Grey-Blue Cobblestone Walkway (2 variants)
  tiles.cobble = [0, 1].map((v) => {
    const { c, ctx } = makeCanvas(16, 16);
    const mortar = snow ? '#8fa4b8' : '#535863';
    const stones = snow
      ? ['#cad7e3', '#dae5ef', '#b8c8d6']
      : ['#888e96', '#9a9fa6', '#787e88'];
    const hi = snow ? '#eff6fc' : '#b4b8bd';
    px(ctx, 0, 0, 16, 16, mortar);
    const rows = [
      [0, 5, [0, 5, 11]],
      [5, 5, [2, 8, 13]],
      [10, 6, [0, 6, 12]],
    ];
    for (let r = 0; r < rows.length; r++) {
      const [y0, rh, xs] = rows[r];
      for (let i = 0; i < xs.length; i++) {
        const x0 = xs[i];
        const nextX = i + 1 < xs.length ? xs[i + 1] : 16;
        const sw = nextX - x0 - 1;
        if (sw < 2) continue;
        const col = stones[(hash(x0 + v * 5, y0) % stones.length)];
        px(ctx, x0, y0, sw, rh - 1, col);
        px(ctx, x0, y0, sw, 1, hi);
      }
    }
    return c;
  });

  // D. Clean Slate-Violet Campus Asphalt Road (low-noise Chef RPG / Eastward style)
  tiles.asphalt = [0, 1].map((v) => {
    const { c, ctx } = makeCanvas(16, 16);
    px(ctx, 0, 0, 16, 16, snow ? '#90a0b2' : '#585e6c');
    for (let y = 0; y < 16; y += 2) {
      for (let x = 0; x < 16; x += 2) {
        const h = hash(x + v * 17, y + v * 31) & 15;
        if (h === 0) px(ctx, x, y, 2, 1, snow ? '#a8b8c8' : '#656c7a');
        else if (h === 1) px(ctx, x, y, 1, 1, snow ? '#7c8da0' : '#4d5361');
      }
    }
    return c;
  });

  // E. Seamless Painterly Campus Lawn / Snow Turf (4 organic variants — ZERO rectangular tile patches!)
  tiles.lawn = [0, 1, 2, 3].map((v) => {
    const { c, ctx } = makeCanvas(16, 16);
    const base = snow ? '#d3e1ec' : '#5f8750';
    const lit = snow ? '#e8f2fa' : '#779e5a';
    const shd = snow ? '#bed1e0' : '#4d7246';
    px(ctx, 0, 0, 16, 16, base);
    // Subtle organic 1px grass blades / snow wind ripples (no square blocks!)
    for (let i = 0; i < 9; i++) {
      const h = hash(i * 17 + v * 53, 97);
      const gx = h % 15;
      const gy = (h >>> 4) % 14;
      if (snow) {
        px(ctx, gx, gy, 2, 1, (i & 1) ? lit : shd);
      } else {
        px(ctx, gx, gy, 1, 2, (i & 1) ? lit : shd);
      }
    }
    if (!snow && v === 3) {
      px(ctx, 10, 5, 1, 1, '#f2e088');
      px(ctx, 5, 11, 1, 1, '#f7dce5');
    }
    return c;
  });

  return tiles;
}

// =========================================================================
// 2. CHEF RPG CIRCULAR GRANITE PLAZA MEDALLION (112x112 px centerpiece!)
// =========================================================================

export function buildPlazaMedallion(snow = false) {
  const size = 112;
  const { c, ctx } = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx + 0.5;
      const dy = y - cy + 0.5;
      const r = Math.hypot(dx, dy);
      if (r > 54) continue;
      const ang = Math.atan2(dy, dx);
      const ring = Math.floor(r / 9);
      const inRing = r - ring * 9;
      const spokeCount = ring <= 1 ? 8 : ring <= 3 ? 16 : 24;
      const spokePos = (((ang + Math.PI) / (Math.PI * 2)) * spokeCount) % 1;
      const isSeam = inRing < 1.1 || spokePos < 0.08;

      if (r < 11) {
        ctx.fillStyle = isSeam ? (snow ? '#8fa3b6' : '#857d72') : (snow ? '#e5eef5' : '#dfd5c0');
      } else if (ring === 5 || ring === 2) {
        ctx.fillStyle = isSeam ? (snow ? '#7b90a6' : '#6c6864') : (snow ? '#b7c8d8' : '#a8a093');
      } else {
        const checker = ((Math.floor(((ang + Math.PI) / (Math.PI * 2)) * spokeCount) + ring) & 1);
        ctx.fillStyle = isSeam
          ? (snow ? '#8ea2b5' : '#8d8578')
          : checker
            ? (snow ? '#d8e4ee' : '#d2c8b4')
            : (snow ? '#cddbe6' : '#c4ba9f');
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

// =========================================================================
// 3. HIGH-DENSITY CAMPUS STREET PROPS (Crisp 1x1 indie pixel craft)
// =========================================================================

export function buildStreetProps(snow = false) {
  const props = {};

  // 1. NEEPU Twin-Globe White-Post Streetlamp (snow_02.jpg authentic! 18x42, anchor 9,40)
  {
    const { c, ctx } = makeCanvas(18, 42);
    // Cast shadow base
    px(ctx, 6, 39, 8, 3, 'rgba(26,34,68,0.45)');
    // Dark metal plinth base
    px(ctx, 6, 36, 6, 4, '#363d4d');
    px(ctx, 7, 36, 3, 2, '#5a6378');
    // White fluted column
    px(ctx, 8, 13, 2, 23, '#e4e9ee');
    px(ctx, 9, 13, 1, 23, '#aeb8c4');
    // Crossbar & curved arms
    px(ctx, 3, 12, 12, 2, '#475062');
    px(ctx, 4, 11, 2, 2, '#737d91');
    px(ctx, 12, 11, 2, 2, '#737d91');
    // Twin milk-glass globes
    for (const gx of [3, 12]) {
      px(ctx, gx, 6, 4, 5, '#fff6d8');
      px(ctx, gx + 1, 5, 2, 1, '#fffdf2');
      px(ctx, gx + 3, 7, 1, 3, '#d9cfa8');
      px(ctx, gx, 10, 4, 1, '#475062');
    }
    // Center finial
    px(ctx, 8, 9, 2, 4, '#475062');
    px(ctx, 8, 8, 2, 1, '#d8c28a');
    props.streetlamp = { canvas: c, ax: 9, ay: 40 };
  }

  // 2. Wooden Campus Park Bench (32x18, anchor 16,16)
  {
    const { c, ctx } = makeCanvas(32, 18);
    px(ctx, 2, 14, 28, 3, 'rgba(26,34,68,0.38)');
    // Wrought-iron legs
    px(ctx, 4, 10, 2, 6, '#2f3545');
    px(ctx, 26, 10, 2, 6, '#2f3545');
    // Warm cedar backrest & seat slats
    px(ctx, 2, 3, 28, 3, '#a86b42');
    px(ctx, 2, 3, 28, 1, snow ? '#ebf3fa' : '#cf8e5c');
    px(ctx, 2, 7, 28, 3, '#8f5634');
    px(ctx, 2, 7, 28, 1, '#b8784a');
    // Seat surface
    px(ctx, 1, 10, 30, 3, '#b57648');
    px(ctx, 1, 10, 30, 1, snow ? '#f0f7fd' : '#daa06d');
    px(ctx, 1, 12, 30, 1, '#6e3f25');
    // Iron armrests
    px(ctx, 2, 6, 2, 6, '#394052');
    px(ctx, 28, 6, 2, 6, '#394052');
    props.bench = { canvas: c, ax: 16, ay: 16 };
  }

  // 3. Campus Noticeboard / Bulletin Pavilion (40x36, anchor 20,34)
  {
    const { c, ctx } = makeCanvas(40, 36);
    px(ctx, 3, 32, 35, 3, 'rgba(26,34,68,0.42)');
    // Dark steel posts
    px(ctx, 5, 11, 3, 23, '#3b4254');
    px(ctx, 32, 11, 3, 23, '#3b4254');
    px(ctx, 5, 11, 1, 23, '#636c82');
    px(ctx, 32, 11, 1, 23, '#636c82');
    // Glass-fronted corkboard frame
    px(ctx, 4, 10, 32, 16, '#463730');
    px(ctx, 6, 12, 28, 12, '#d9cdb4');
    // Colorful campus posters & notices (Eastward/Chef RPG storytelling!)
    px(ctx, 7, 13, 7, 9, '#c94c42');
    px(ctx, 8, 14, 5, 2, '#f7e5b7');
    px(ctx, 16, 13, 8, 6, '#3d799e');
    px(ctx, 17, 14, 6, 2, '#e8f5fa');
    px(ctx, 16, 20, 7, 3, '#e3b04b');
    px(ctx, 26, 13, 7, 10, '#f4efe2');
    px(ctx, 27, 15, 5, 1, '#5d6575');
    px(ctx, 27, 17, 4, 1, '#5d6575');
    px(ctx, 27, 19, 5, 1, '#5d6575');
    // Pitched slate-green awning roof
    px(ctx, 1, 5, 38, 6, '#34545c');
    px(ctx, 2, 3, 36, 3, '#4c737a');
    px(ctx, 4, 2, 32, 2, snow ? '#eef6fc' : '#7aa1a3');
    px(ctx, 1, 10, 38, 1, '#23363d');
    props.noticeboard = { canvas: c, ax: 20, ay: 34 };
  }

  // 4. Student Bicycle Rack with 3 Parked Pixel Bikes (48x24, anchor 24,22)
  {
    const { c, ctx } = makeCanvas(48, 24);
    px(ctx, 3, 19, 42, 4, 'rgba(26,34,68,0.36)');
    // Metal ground rail
    px(ctx, 2, 18, 44, 2, '#626b7d');
    const bikes = [
      [8, '#c94e46'],
      [21, '#3e84a8'],
      [34, '#d9a44a'],
    ];
    for (const [bx, frameCol] of bikes) {
      // Two wheels
      px(ctx, bx, 14, 5, 5, '#2b303d');
      px(ctx, bx + 1, 15, 3, 3, '#8891a3');
      px(ctx, bx + 2, 16, 1, 1, '#2b303d');
      px(ctx, bx + 6, 11, 4, 4, '#2b303d');
      px(ctx, bx + 7, 12, 2, 2, '#8891a3');
      // Colored frame + seat + handlebars
      px(ctx, bx + 2, 11, 6, 2, frameCol);
      px(ctx, bx + 4, 9, 2, 5, frameCol);
      px(ctx, bx + 2, 8, 3, 1, '#302b29'); // seat
      px(ctx, bx + 7, 7, 4, 1, '#cbd2dc'); // handlebars
      px(ctx, bx + 8, 8, 1, 4, '#8d96a6');
    }
    props.bikerack = { canvas: c, ax: 24, ay: 22 };
  }

  // 5. Authentic tour_08.jpg Red-Brown Campus Recycling Bin (14x18, anchor 7,16)
  {
    const { c, ctx } = makeCanvas(14, 18);
    px(ctx, 2, 14, 10, 3, 'rgba(26,34,68,0.42)');
    px(ctx, 2, 5, 10, 11, '#7a3f34');
    px(ctx, 3, 5, 4, 10, '#965142');
    px(ctx, 1, 3, 12, 3, '#c8c4b8');
    px(ctx, 1, 3, 12, 1, snow ? '#f0f7fc' : '#e6e1d3');
    px(ctx, 3, 7, 3, 2, '#3a7a5c'); // recyclable badge
    px(ctx, 8, 7, 3, 2, '#38404d'); // other badge
    props.trashbin = { canvas: c, ax: 7, ay: 16 };
  }

  // 6. Iconic tour_01.jpg NEEPU Silver-and-Gold Ring Sculpture (44x54, anchor 22,50)
  {
    const { c, ctx } = makeCanvas(44, 54);
    px(ctx, 9, 47, 28, 5, 'rgba(24,32,64,0.46)');
    // Polished black granite trapezoid plinth
    px(ctx, 13, 35, 18, 15, '#252934');
    px(ctx, 14, 35, 7, 14, '#3a4152');
    px(ctx, 12, 48, 20, 3, '#4c5466');
    px(ctx, 13, 35, 18, 1, '#7c879e');
    // Metallic circular steel ring
    for (let y = 2; y < 37; y++) {
      for (let x = 4; x < 40; x++) {
        const d = Math.hypot(x - 22, y - 19);
        if (d >= 12.2 && d <= 15.8) {
          const lit = (x - 22) + (y - 19) < 0;
          px(ctx, x, y, 1, 1, lit ? '#e5edf4' : '#7e8b9c');
        }
      }
    }
    // Sweeping horizontal gold electric-wave blades across the ring
    for (const [ry, x0, x1] of [[11, 5, 38], [16, 2, 42], [21, 3, 41], [26, 7, 36]]) {
      px(ctx, x0, ry, x1 - x0, 2, '#d4a648');
      px(ctx, x0 + 2, ry, x1 - x0 - 4, 1, '#f7df8c');
    }
    props.sculpture = { canvas: c, ax: 22, ay: 50 };
  }

  // 7. Granite Flower Planter Box with Trim Hedges (36x18, anchor 18,16)
  {
    const { c, ctx } = makeCanvas(36, 18);
    px(ctx, 2, 14, 33, 3, 'rgba(26,34,68,0.38)');
    // Carved stone box
    px(ctx, 2, 8, 32, 8, '#9e978b');
    px(ctx, 2, 8, 32, 2, '#d9d1c0');
    px(ctx, 2, 14, 32, 2, '#696662');
    // Lush layered shrubs + spring/summer accent blooms
    px(ctx, 4, 3, 28, 7, snow ? '#6c8794' : '#3d6b47');
    px(ctx, 5, 2, 26, 5, snow ? '#9eb6c4' : '#588c52');
    px(ctx, 7, 1, 22, 3, snow ? '#e8f3fa' : '#7fb060');
    if (!snow) {
      for (const [fx, fy, fc] of [[9, 3, '#f2b6c6'], [16, 2, '#ffe082'], [24, 4, '#f2b6c6'], [28, 2, '#fff1b8']]) {
        px(ctx, fx, fy, 2, 2, fc);
      }
    }
    props.planter = { canvas: c, ax: 18, ay: 16 };
  }

  return props;
}

// =========================================================================
// 4. 16x32 HAND-SCULPTED CHEF RPG / EASTWARD STUDENT AVATAR (4 dirs x 4 frames)
// =========================================================================

const AVATAR_PAL = {
  '.': null,
  'o': '#282233', // Deep plum-indigo pixel outline (never harsh black)
  'h': '#3a2c44', // Hair shadow
  'H': '#543f63', // Hair base
  'l': '#826496', // Hair sunlit sheen
  's': '#f7d5b4', // Warm skin
  'S': '#dfa986', // Skin cheek/chin shade
  'p': '#f09c96', // Soft warm cheek blush
  'e': '#221c2c', // Expressive eye
  'w': '#ffffff', // Eye sparkle / shirt collar
  'r': '#c94944', // Crimson knit scarf
  'R': '#942f34', // Scarf shade
  'c': '#f2e8d2', // Warm cream college duffle coat
  'C': '#d1c2a5', // Coat shadow fold
  'n': '#365278', // Navy uniform / skirt / trousers
  'N': '#243754', // Navy shade
  'b': '#a85f3e', // Leather satchel / backpack
  'B': '#753d28', // Satchel shade
  'g': '#ebc873', // Brass satchel buckle
  'k': '#3a3442', // Shoes
  'K': '#5c5468', // Shoe toe highlight
};

function drawGrid(ctx, rows, yOffset = 0) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const col = AVATAR_PAL[row[x]];
      if (col) ctx.fillStyle = col, ctx.fillRect(x, y + yOffset, 1, 1);
    }
  }
}

export function buildPlayerSprites() {
  const headDown = [
    '.....oooooo.....',
    '...ooHHllHHoo...',
    '..oHHHllllHHHo..',
    '..oHHHHHHHHHHo..',
    '.oHHHhHHHHhHHHo.',
    '.oHHhsssssshHHo.',
    '.oHhssewsewshHo.',
    '.oHhsseeseeshHo.',
    '.oHhspSSSSpshHo.',
    '..oHhoSSSSohHo..',
    '...oooorrrroo...',
  ];
  const headUp = [
    '.....oooooo.....',
    '...ooHHllHHoo...',
    '..oHHHllllHHHo..',
    '..oHHHHHHHHHHo..',
    '.oHHHHHHHHHHHHo.',
    '.oHHHhhhhhhHHHo.',
    '.oHHhhhhhhhhHHo.',
    '.oHhhhhhhhhhhHo.',
    '.oHhhhhhhhhhhHo.',
    '..oHhhhhhhhhHo..',
    '...oooorrrroo...',
  ];
  const headRight = [
    '.....oooooo.....',
    '...ooHHllHHoo...',
    '..oHHHllllHHHo..',
    '..oHHHHHHHHHHo..',
    '.oHHHHHHhssHHo..',
    '.oHHHHHhssssho..',
    '.oHHHHhssewsho..',
    '.oHHHHhsseesho..',
    '.oHHHhhspSSSho..',
    '..oHHhhhoSSoo...',
    '...oooorrrroo...',
  ];
  const headLeft = headRight.map((r) => r.split('').reverse().join(''));

  const torsoDown = [
    '...orRrwwrRro...',
    '..occrRnnrRcco..',
    '..occcrwnrCcco..',
    '..oCccCnnCCcCo..',
    '..oCccCnnCCcCo..',
    '..osCCCNNCCsso..',
    '...oCCNNNNCCo...',
    '....oNNNNNNo....',
  ];
  const torsoUp = [
    '...orRRRRRRro...',
    '..ocobbbbbboCo..',
    '..ocobBBBBboCo..',
    '..oCobbgBbboCo..',
    '..oCobBBBBboCo..',
    '..osCCooooCsso..',
    '...oCCNNNNCCo...',
    '....oNNNNNNo....',
  ];
  const torsoRight = [
    '...orRRRRRro....',
    '..obborrrccco...',
    '..obBorRccCco...',
    '..obBorccCCco...',
    '..obBoccCsCco...',
    '...ooCCnnsCoo...',
    '....oNNNNNNo....',
    '....oNNNNNNo....',
  ];
  const torsoLeft = torsoRight.map((r) => r.split('').reverse().join(''));

  const dirs = {
    down: [headDown, torsoDown],
    up: [headUp, torsoUp],
    left: [headLeft, torsoLeft],
    right: [headRight, torsoRight],
  };

  const sprites = {};
  for (const [dir, [head, torso]] of Object.entries(dirs)) {
    sprites[dir] = [0, 1, 2, 3].map((frame) => {
      const { c, ctx } = makeCanvas(16, 32);
      const bob = (frame === 1 || frame === 3) ? -1 : 0;
      const stepL = frame === 1 ? -1 : frame === 3 ? 1 : 0;
      const stepR = -stepL;

      // Layered soft grounding shadow (Chef RPG style)
      px(ctx, 3, 29, 10, 2, 'rgba(24, 30, 62, 0.36)');
      px(ctx, 4, 28, 8, 3, 'rgba(24, 30, 62, 0.28)');

      // Stepped legs & highlighted shoes
      px(ctx, 5, 24 + stepL, 2, 5, '#243754');
      px(ctx, 9, 24 + stepR, 2, 5, '#243754');
      px(ctx, 4, 28 + stepL, 3, 2, '#3a3442');
      px(ctx, 5, 28 + stepL, 2, 1, '#5c5468');
      px(ctx, 9, 28 + stepR, 3, 2, '#3a3442');
      px(ctx, 9, 28 + stepR, 2, 1, '#5c5468');

      // Sculpted torso & head
      drawGrid(ctx, torso, 16 + bob);
      drawGrid(ctx, head, 5 + bob);

      // Subtle fluttering scarf tail during walk stride
      if (dir !== 'up' && (frame === 1 || frame === 3)) {
        const sx = dir === 'left' ? 10 : 5;
        px(ctx, sx, 18 + bob, 2, 2, '#c94944');
      }

      return c;
    });
  }
  return sprites;
}
