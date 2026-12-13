import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createCampusWorld } from '../src/campus_world.js';
import { buildCampusVectorMap } from '../src/campus_vector_map.js';
import {
  CAMPUS2D_PALETTE,
  ALLOWED_CAMPUS_ZOOMS,
  DEFAULT_CAMPUS_ZOOM,
  T_GRASS,
  T_PAVER,
  T_ROAD,
  T_WATER,
  computeCampusZoom,
  filterSmallWaterComponents,
  filterSmallComponents,
  extractCrispPolygons,
  createTerrainField,
  createVectorTerrainField,
} from '../src/terrain_baker.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const campusJsonPath = path.resolve(__dirname, '../assets/map-v19/campus.json');
const campusJson = JSON.parse(fs.readFileSync(campusJsonPath, 'utf8'));

test('C1A: createCampusWorld preserves original 15840x8400 15-deg layout, 52 buildings, 7 walkable openings, spawn & 19 POIs', () => {
  const world = createCampusWorld(campusJson);
  assert.equal(world.width, 15840);
  assert.equal(world.height, 8400);
  assert.equal(world.buildings.length, 52);
  assert.equal(world.openings.length, 7);
  assert.equal(world.pois.length, 19);

  // Original spawn point must be walkable and inside world bounds
  assert.deepEqual(world.spawn, { x: 5840, y: 4416, dir: 'down' });
  assert.equal(world.isWalkable(world.spawn.x, world.spawn.y), true);

  // All 19 POIs inside world bounds
  for (const poi of world.pois) {
    assert.ok(poi.x >= 0 && poi.x <= world.width, `POI ${poi.name} x out of bounds`);
    assert.ok(poi.y >= 0 && poi.y <= world.height, `POI ${poi.name} y out of bounds`);
  }

  // Every building centroid (when not inside an opening) must block walking
  let blockedCount = 0;
  for (const b of world.buildings) {
    const cx = b.centroid[0];
    const cy = b.centroid[1];
    if (world.hitBuilding(cx, cy) && !world.isInsideOpening(cx, cy)) {
      assert.equal(world.isWalkable(cx, cy), false, `Building ${b.id} interior at (${cx},${cy}) must block walking`);
      blockedCount++;
    }
  }
  assert.ok(blockedCount >= 40, `Expected at least 40 solid building interiors checked, got ${blockedCount}`);

  // All 7 architectural openings centers must be walkable and flagged as openings
  for (const op of world.openings) {
    const [ox, oy] = op.center;
    assert.equal(world.isInsideOpening(ox, oy), true, `Opening ${op.id} center must be inside opening ring`);
    assert.equal(world.isWalkable(ox, oy), true, `Opening ${op.id} center (${ox},${oy}) must be walkable`);
  }

  // Both 400m athletics tracks (west & east) and all 9 court groups return valid pixels & remain walkable
  assert.equal(world.tracks.length, 2);
  assert.equal(world.courts.length, 9);
  for (const trk of world.tracks) {
    const px = world.sampleSportsPixel(trk.center[0], trk.center[1]);
    assert.ok(px !== 0, `Track ${trk.id} center must sample valid sports pixel`);
    assert.equal(world.isWalkable(trk.center[0], trk.center[1]), true, `Track ${trk.id} infield must stay open`);
  }
  for (const crt of world.courts) {
    const px = world.sampleCourtPixel(crt.center[0], crt.center[1]);
    assert.ok(px !== 0, `Court group ${crt.id} center must sample valid court pixel`);
  }
});

test('C1B: terrain_baker enforces integer zoom, strips <300 fake water specks, maps #e7ecd9 to granite paver & renders dongdian-v2 palette', () => {
  assert.deepEqual(ALLOWED_CAMPUS_ZOOMS, [1, 2, 3]);
  assert.equal(DEFAULT_CAMPUS_ZOOM, 2);
  assert.equal(computeCampusZoom(undefined), 2);
  assert.equal(computeCampusZoom(2, 'in'), 3);
  assert.equal(computeCampusZoom(3, 'in'), 3);
  assert.equal(computeCampusZoom(2, 'out'), 1);
  assert.equal(computeCampusZoom(1, 'out'), 1);
  assert.ok(CAMPUS2D_PALETTE.grass.length >= 3 && CAMPUS2D_PALETTE.water.length === 4);

  // Synthetic 40x30 grid: one tiny 12-texel fake water puddle + one 350-texel real pond
  const gw = 40, gh = 30;
  const grid = new Uint8Array(gw * gh).fill(T_GRASS);
  for (let y = 2; y < 5; y++) for (let x = 2; x < 6; x++) grid[y * gw + x] = T_WATER;      // 12 texels -> must vanish
  for (let y = 10; y < 24; y++) for (let x = 10; x < 35; x++) grid[y * gw + x] = T_WATER;  // 350 texels -> must survive
  filterSmallWaterComponents(grid, gw, gh, 300);
  assert.equal(grid[3 * gw + 3], T_GRASS, 'Tiny 12-texel water speck must be absorbed into surrounding grass');
  assert.equal(grid[15 * gw + 20], T_WATER, 'Real 350-texel pond must remain water');

  // Synthetic 16x16 terrain RGBA: top-left grass (#7fa16e), top-right off-white (#e7ecd9 -> paver), bottom road (#b4baad)
  const tw = 16, th = 16;
  const rgba = new Uint8ClampedArray(tw * th * 4);
  const put = (x, y, r, g, b) => {
    const i = (y * tw + x) * 4;
    rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = 255;
  };
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      if (y < 8 && x < 8) put(x, y, 0x7f, 0xa1, 0x6e);
      else if (y < 8) put(x, y, 0xe7, 0xec, 0xd9);
      else put(x, y, 0xb4, 0xba, 0xad);
    }
  }
  const field = createTerrainField(rgba, null, tw, th, { worldPixelsPerTexel: 4 });
  assert.equal(field.getTypeAtTexel(2, 2), T_GRASS);
  assert.equal(field.getTypeAtTexel(12, 2), T_PAVER, '#e7ecd9 must classify as warm granite paver, not red brick');
  assert.equal(field.getTypeAtTexel(8, 12), T_ROAD);
  assert.equal(field.isWater(8, 8), false);

  const world = createCampusWorld(campusJson);
  const chunk = field.bakeChunkPixels(world, 0, 0, 64);
  assert.equal(chunk.length, 64 * 64);
  assert.ok((chunk[0] >>> 24) === 255, 'Baked chunk pixel must be opaque');
});

test('C1C: terrain_baker strips stray paver crumbs inside roads and builds smooth paver-to-road transitions', () => {
  // Stray 6-texel paver crumb inside asphalt road must be absorbed into T_ROAD
  const gw = 24, gh = 24;
  const grid = new Uint8Array(gw * gh).fill(T_ROAD);
  for (let y = 10; y < 12; y++) for (let x = 10; x < 13; x++) grid[y * gw + x] = T_PAVER; // 6 texels
  filterSmallComponents(grid, gw, gh, T_PAVER, 64);
  assert.equal(grid[10 * gw + 10], T_ROAD, 'Stray 6-texel paver speck inside asphalt road must vanish');

  // Diagonal paver/road boundary must render smooth transition curb pixels (no raw 4px stair-stepping)
  const tw = 32, th = 32;
  const rgba = new Uint8ClampedArray(tw * th * 4);
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const i = (y * tw + x) * 4;
      const isPaver = x > y + 2;
      rgba[i] = isPaver ? 0xdc : 0xb4;
      rgba[i + 1] = isPaver ? 0xd8 : 0xba;
      rgba[i + 2] = isPaver ? 0xc8 : 0xad;
      rgba[i + 3] = 255;
    }
  }
  const field = createTerrainField(rgba, null, tw, th, { worldPixelsPerTexel: 4 });
  const world = createCampusWorld(campusJson);
  // Sample along a horizontal scan crossing the diagonal boundary: must encounter distinct transition trim color
  const seen = new Set();
  for (let wx = 40; wx < 96; wx++) {
    seen.add(field.renderPixel(world, wx, 64));
  }
  assert.ok(seen.size >= 4, 'Diagonal paver-to-road boundary must include smooth granite trim transition');
});

test('C1D: extractCrispPolygons collapses 19-deg staircases into razor-straight segments & clears court outer collar', () => {
  // Build a 60x40 binary grid containing a tilted 19-deg rectangle (slope ~1/3)
  const w = 60, h = 40;
  const bin = new Uint8Array(w * h);
  const cos = Math.cos(0.33), sin = Math.sin(0.33);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - 30, dy = y - 20;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if (Math.abs(u) <= 18 && Math.abs(v) <= 8) bin[y * w + x] = 1;
    }
  }
  const polys = extractCrispPolygons(bin, w, h, 4, 1.35);
  assert.equal(polys.length, 1, 'Tilted rectangle must extract as 1 closed polygon');
  // A straight tilted rectangle should collapse to ~4-8 vertices, NOT 60+ staircase/wave vertices!
  assert.ok(polys[0].length >= 4 && polys[0].length <= 10, `Expected crisp simplified rectangle (4..10 pts), got ${polys[0].length}`);

  // Verify court outer collar strips grass from protruding around basketball courts
  const world = createCampusWorld(campusJson);
  const crt = world.courts[1]; // west-north-basket
  const tw = 32, th = 32;
  const rgba = new Uint8ClampedArray(tw * th * 4);
  for (let i = 0; i < tw * th; i++) {
    rgba[i * 4] = 0x7f; rgba[i * 4 + 1] = 0xa1; rgba[i * 4 + 2] = 0x6e; rgba[i * 4 + 3] = 255; // all grass
  }
  const field = createTerrainField(rgba, null, tw, th, {
    worldPixelsPerTexel: 4,
    courtPolygons: [{ a: [32, 32], ux: 64, uy: 0, vx: 0, vy: 64, det: 4096, PL: 64, PW: 64 }],
  });
  // Texel right outside court border (collar ~12px = 3 texels) must be cleared from grass to road/paver
  assert.notEqual(field.getTypeAtTexel(7, 16), T_GRASS, 'Grass inside 12px outer collar of a court must be cleared');
  assert.equal(field.getTypeAtTexel(1, 1), T_GRASS, 'Grass far away from court stays grass');
  assert.ok(crt.id === 'west-north-basket');
});

test('C1E: pure-vector campus map framework builds 3 straight regions, 0 road-building collisions, and smooth ponds without terrain.png', () => {
  const world = createCampusWorld(campusJson);
  const vm = buildCampusVectorMap(campusJson);
  assert.equal(vm.regions.length, 3, 'Must preserve all 3 campus regions (living/west/east)');
  assert.ok(vm.roads.length >= 45, `Expected full straight road network (>=45 segments), got ${vm.roads.length}`);
  assert.ok(vm.plazas.length >= 18, `Expected clean architectural plazas (>=18), got ${vm.plazas.length}`);
  assert.equal(vm.ponds.length, 4, 'Must define the 4 smooth campus water ponds');

  // Verify ZERO road centerline points intersect any solid building footprint (outside architectural openings)
  for (const r of vm.roads) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, ay] = r.pts[i], [bx, by] = r.pts[i + 1];
      const steps = Math.max(4, Math.ceil(Math.hypot(bx - ax, by - ay) / 32));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
        const b = world.hitBuilding(x, y);
        if (b && !world.isInsideOpening(x, y)) {
          assert.fail(`Vector road ${r.id} collided with building ${b.id} (${b.name}) at (${Math.round(x)}, ${Math.round(y)})`);
        }
      }
    }
  }

  // Pure-vector terrain field requires ZERO terrain.png raster input
  const field = createVectorTerrainField(campusJson, world);
  world.setWaterProbe(field.isWater);
  assert.equal(field.isWater(world.spawn.x, world.spawn.y), false, 'Spawn must not be inside water');
  assert.equal(world.isWalkable(world.spawn.x, world.spawn.y), true, 'Spawn must remain walkable');
  // Pond centroid of 芯园 must register as water and block walking
  const xinyuan = vm.ponds.find((p) => p.id === 'pond-xinyuan');
  const px = (xinyuan.x0 + xinyuan.x1) * 0.5;
  const py = (xinyuan.y0 + xinyuan.y1) * 0.5;
  assert.equal(field.isWater(px, py), true, 'Xinyuan pond center must classify as water');
  assert.equal(world.isWalkable(px, py), false, 'Xinyuan pond center must block walking');
});
