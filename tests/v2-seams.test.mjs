import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

import {
  ALLOWED_ZOOMS,
  DEFAULT_ZOOM,
  TILE_PX,
  TILE_METERS,
  PX_PER_METER,
  WALL_FOOT_INSET_M,
  V2_WEST_CORE_ANCHOR,
  createZoneTransform,
  snapBuildingToGrid,
  roofRectToFootprintCollider,
  computeZoom,
} from '../src/coords.js';

import {
  WORLD_COLS,
  WORLD_ROWS,
  WORLD_W,
  WORLD_H,
  WORLD_LOCAL_ANCHOR_PX,
  BASKETBALL_COURT_RECT,
  TENNIS_COURT_RECT,
  LANDMARKS,
  BUILDING_INSTANCES,
  BRIDGE_INSTANCE,
  TREE_PLACEMENTS,
  PROP_PLACEMENTS,
  buildWestCoreGrid,
  lakeSdf,
  isWalkable,
  getZoneIdAt,
  getZoneLabelAt,
} from '../src/world_west_core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const spritesDir = path.resolve(__dirname, '../assets/sprites');

function inspectPngRgba(filePath) {
  const buf = fs.readFileSync(filePath);
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${filePath} must be valid PNG`);
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  assert.equal(buf[24], 8, `${filePath} expected 8-bit PNG`);
  assert.equal(buf[25], 6, `${filePath} expected RGBA PNG`);

  const idatChunks = [];
  let off = 8;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.subarray(off + 4, off + 8).toString('ascii');
    if (type === 'IDAT') idatChunks.push(buf.subarray(off + 8, off + 8 + len));
    if (type === 'IEND') break;
    off += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = w * 4;
  const pixels = new Uint8Array(h * stride);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  let magentaCount = 0;
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)];
    const rowOff = y * stride;
    const srcOff = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i++) {
      const xByte = raw[srcOff + i];
      const a = i >= 4 ? pixels[rowOff + i - 4] : 0;
      const b = y > 0 ? pixels[rowOff - stride + i] : 0;
      const c = i >= 4 && y > 0 ? pixels[rowOff - stride + i - 4] : 0;
      let val = xByte;
      if (filter === 1) val = (xByte + a) & 255;
      else if (filter === 2) val = (xByte + b) & 255;
      else if (filter === 3) val = (xByte + ((a + b) >> 1)) & 255;
      else if (filter === 4) val = (xByte + paeth(a, b, c)) & 255;
      pixels[rowOff + i] = val;
    }
    for (let x = 0; x < w; x++) {
      const p = rowOff + x * 4;
      const r = pixels[p], g = pixels[p + 1], b = pixels[p + 2], a = pixels[p + 3];
      if (a > 32 && r > 200 && b > 200 && g < 70 && Math.abs(r - b) < 50) {
        magentaCount++;
      }
    }
  }
  return { w, h, magentaCount };
}

test('S1: Zone transform anchors to v2_west_core 0.0deg north-up raster & WGS84 lon/lat with 1 tile = 2m = 16px', () => {
  assert.equal(TILE_PX, 16);
  assert.equal(TILE_METERS, 2);
  assert.equal(PX_PER_METER, 8);
  assert.equal(WALL_FOOT_INSET_M, 0.5);
  assert.equal(V2_WEST_CORE_ANCHOR.rotationDeg, 0.0);
  assert.equal(V2_WEST_CORE_ANCHOR.mPerPx, 0.5);

  const tr = createZoneTransform({ localAnchorPx: WORLD_LOCAL_ANCHOR_PX });
  const northPx = tr.localPxToNorthUpOrtho(WORLD_LOCAL_ANCHOR_PX[0], WORLD_LOCAL_ANCHOR_PX[1]);
  const back = tr.northUpOrthoToLocalPx(northPx[0], northPx[1]);
  assert.ok(Math.abs(back[0] - WORLD_LOCAL_ANCHOR_PX[0]) < 1e-6);
  assert.ok(Math.abs(back[1] - WORLD_LOCAL_ANCHOR_PX[1]) < 1e-6);

  const p0 = tr.localPxToNorthUpOrtho(0, 0);
  const p1 = tr.localPxToNorthUpOrtho(16, 0);
  assert.ok(Math.abs(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) - 4.0) < 1e-6);

  const [latMin, lonMin, latMax, lonMax] = V2_WEST_CORE_ANCHOR.bboxLl;
  for (const lm of Object.values(LANDMARKS)) {
    const [lat, lon] = tr.localPxToLatLon(lm.spawn.x, lm.spawn.y);
    assert.ok(lat > latMin && lat < latMax, `Landmark ${lm.id} lat out of v2_west_core bbox`);
    assert.ok(lon > lonMin && lon < lonMax, `Landmark ${lm.id} lon out of v2_west_core bbox`);
  }
});

test('S1: Plan A grid snap aligns buildings to 16px tiles and wall-foot collider insets roof by 0.5m (4px)', () => {
  const snapped = snapBuildingToGrid(44.3, 18.6);
  assert.equal(snapped.widthPx % 16, 0);
  assert.equal(snapped.depthPx % 16, 0);
  assert.equal(snapped.tilesW, 22);
  assert.equal(snapped.tilesD, 9);

  const roof = { x: 160, y: 128, w: 352, h: 96 };
  assert.deepEqual(roofRectToFootprintCollider(roof), { x: 164, y: 132, w: 344, h: 88 });
});

test('S1: Integer zoom defaults to 3x and steps strictly within [2, 3, 4]', () => {
  assert.deepEqual(ALLOWED_ZOOMS, [2, 3, 4]);
  assert.equal(DEFAULT_ZOOM, 3);
  assert.equal(computeZoom(undefined, null), 3);
  assert.equal(computeZoom(3, 'in'), 4);
  assert.equal(computeZoom(4, 'in'), 4);
  assert.equal(computeZoom(3, 'out'), 2);
  assert.equal(computeZoom(2, 'out'), 2);
});

test('S2: All 8 West Campus Ring landmark sprites + bridge align on 16px grid with ZERO magenta residue', () => {
  const fourLayerAssets = [
    { prefix: 'B144_stone_main', minGlow: 2000, minSnow: 1500 },
    { prefix: 'stone_wing_west', minGlow: 1200, minSnow: 6000 },
    { prefix: 'stone_wing_east', minGlow: 1200, minSnow: 6000 },
    { prefix: 'teach2_main', minGlow: 4000, minSnow: 6000 },
    { prefix: 'xin_pavilion', minGlow: 400, minSnow: 800 },
    { prefix: 'teach1_main', minGlow: 8000, minSnow: 8000 },
    { prefix: 'west_library', minGlow: 4000, minSnow: 8000 },
    { prefix: 'computer_bldg', minGlow: 3000, minSnow: 4000 },
  ];

  for (const spec of fourLayerAssets) {
    const body = inspectPngRgba(path.join(spritesDir, `${spec.prefix}.png`));
    const winter = inspectPngRgba(path.join(spritesDir, `${spec.prefix}_winter.png`));
    const shadow = inspectPngRgba(path.join(spritesDir, `${spec.prefix}_shadow.png`));
    const glow = inspectPngRgba(path.join(spritesDir, `${spec.prefix}_glow.png`));

    assert.equal(winter.w, body.w);
    assert.equal(winter.h, body.h);
    assert.equal(shadow.w, body.w);
    assert.equal(shadow.h, body.h);
    assert.equal(glow.w, body.w);
    assert.equal(glow.h, body.h);
    assert.equal(body.w % 16, 0, `${spec.prefix} width must be 16px multiple`);
    assert.equal(body.h % 16, 0, `${spec.prefix} height must be 16px multiple`);
    assert.equal(body.magentaCount, 0, `${spec.prefix}.png must have zero magenta residue`);
    assert.equal(winter.magentaCount, 0, `${spec.prefix}_winter.png must have zero magenta residue`);

    const meta = JSON.parse(fs.readFileSync(path.join(spritesDir, `${spec.prefix}.meta.json`), 'utf8'));
    assert.ok(meta.glow_pixels >= spec.minGlow);
    assert.ok(meta.winter_snow_pixels >= spec.minSnow);
  }

  const westMeta = JSON.parse(fs.readFileSync(path.join(spritesDir, 'stone_wing_west.meta.json'), 'utf8'));
  const eastMeta = JSON.parse(fs.readFileSync(path.join(spritesDir, 'stone_wing_east.meta.json'), 'utf8'));
  assert.ok(westMeta.canvas_px[1] > westMeta.canvas_px[0]);
  assert.ok(eastMeta.canvas_px[1] > eastMeta.canvas_px[0]);
  assert.equal(westMeta.courtyard_facing, 'east');
  assert.equal(eastMeta.courtyard_facing, 'west');

  const brBody = inspectPngRgba(path.join(spritesDir, 'xin_bridge.png'));
  const brWinter = inspectPngRgba(path.join(spritesDir, 'xin_bridge_winter.png'));
  assert.equal(brWinter.w, brBody.w);
  assert.equal(brWinter.h, brBody.h);
  assert.equal(brBody.magentaCount, 0);
  assert.equal(brWinter.magentaCount, 0);
});

test('S3: Expanded 140x100 West Campus Ring layout, 8 buildings, sports courts, bridge & zero lake-clipping props', () => {
  assert.equal(WORLD_COLS, 140);
  assert.equal(WORLD_ROWS, 100);
  assert.equal(WORLD_W, 140 * 16);
  assert.equal(WORLD_H, 100 * 16);
  assert.equal(buildWestCoreGrid().length, WORLD_COLS * WORLD_ROWS);
  assert.ok(BASKETBALL_COURT_RECT.w > 0 && TENNIS_COURT_RECT.w > 0);
  assert.ok(TENNIS_COURT_RECT.x + TENNIS_COURT_RECT.w < BASKETBALL_COURT_RECT.x, 'Tennis courts sit cleanly west of basketball courts');

  assert.equal(BUILDING_INSTANCES.length, 8);
  for (const b of BUILDING_INSTANCES) {
    assert.equal(b.x % 16, 0, `Building ${b.id} x must align to 16px grid`);
    assert.equal(b.y % 16, 0, `Building ${b.id} y must align to 16px grid`);
    for (let i = 0; i < b.roofRects.length; i++) {
      assert.deepEqual(b.colliders[i], roofRectToFootprintCollider(b.roofRects[i]));
    }
  }

  // Front walkable steps on B144, Teach 2, Teach 1 & West Library sort cleanly in front of doorways
  for (const [id, sx, sy] of [
    ['B144_main', 832, 622],
    ['B114_teach2', 368, 304],
    ['teach1_main', 832, 1368],
    ['west_library', 1888, 374],
  ]) {
    const b = BUILDING_INSTANCES.find((item) => item.id === id);
    assert.ok(b, `Missing building ${id}`);
    assert.equal(isWalkable(sx, sy), true, `${id} front steps at (${sx},${sy}) must be walkable`);
    assert.ok(sy > b.sortY, `${id} front steps must sort in front of building`);
  }

  for (const key of ['stone-plaza', 'teach2', 'xin-garden', 'teach1', 'library']) {
    const lm = LANDMARKS[key];
    assert.ok(lm, `Missing landmark ${key}`);
    assert.equal(isWalkable(lm.spawn.x, lm.spawn.y), true, `Landmark ${key} spawn must be walkable`);
    assert.equal(getZoneIdAt(lm.spawn.x, lm.spawn.y), key);
    assert.ok(getZoneLabelAt(lm.spawn.x, lm.spawn.y).length > 0);
  }

  const midX = BRIDGE_INSTANCE.deckRect.x + BRIDGE_INSTANCE.deckRect.w / 2;
  const midY = BRIDGE_INSTANCE.deckRect.y + BRIDGE_INSTANCE.deckRect.h / 2;
  assert.ok(lakeSdf(midX, midY) < 0);
  for (let x = BRIDGE_INSTANCE.deckRect.x - 12; x <= BRIDGE_INSTANCE.deckRect.x + BRIDGE_INSTANCE.deckRect.w + 12; x += 8) {
    assert.equal(isWalkable(x, midY), true);
  }
  assert.equal(isWalkable(1304, 394), false);
  assert.equal(isWalkable(1304, 434), false);
  assert.equal(isWalkable(1352, 316), false);
  assert.equal(isWalkable(1352, 514), false);

  for (const t of TREE_PLACEMENTS) {
    assert.ok(lakeSdf(t.x, t.y) >= 2, `Tree ${t.kind} at (${t.x},${t.y}) clips lake`);
  }
  for (const p of PROP_PLACEMENTS) {
    const col = p.col || [-4, -4, 8, 6];
    for (const [cx, cy] of [
      [p.x + col[0], p.y + col[1]],
      [p.x + col[0] + col[2], p.y + col[1]],
      [p.x + col[0], p.y + col[1] + col[3]],
      [p.x + col[0] + col[2], p.y + col[1] + col[3]],
    ]) {
      assert.ok(lakeSdf(cx, cy) >= 2, `Prop ${p.kind} at (${p.x},${p.y}) clips lake`);
    }
  }
});
