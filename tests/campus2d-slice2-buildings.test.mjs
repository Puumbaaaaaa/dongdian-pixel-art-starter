import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createCampusWorld } from '../src/campus_world.js';
import {
  BUILDING_DOOR_DARK,
  BUILDING_GLOW_AMBER,
  BUILDING_GLOW_GOLD,
  BUILDING_HEIGHT_MAX,
  BUILDING_HEIGHT_MIN,
  BUILDING_SHADOW_COLOR,
  BUILDING_SNOW_LIGHT,
  BUILDING_SNOW_SHADE,
  buildingHeight,
  collectVisibleBuildings,
  drawBuildingGlow,
  drawBuildings25D,
} from '../src/campus_buildings_25d.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const campusJson = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../assets/map-v19/campus.json'), 'utf8'),
);
const world = createCampusWorld(campusJson);

const RING_SNAPSHOT = world.buildings.map((b) => JSON.stringify(b.rings));
const OPENING_SNAPSHOT = world.openings.map((o) => JSON.stringify(o.ring));
const MODES = ['day', 'dusk', 'night', 'winter'];

/**
 * Minimal strict Canvas 2D context: records every filled path, rejects NaN and
 * unsupported/missing path operations. This is intentionally not a rendering
 * engine — it is a contract probe for the renderer.
 */
class MockContext2D {
  constructor() {
    this.fillStyle = '#000000';
    this.strokeStyle = '#000000';
    this.lineWidth = 1;
    this.globalAlpha = 1;
    this.globalCompositeOperation = 'source-over';
    this.imageSmoothingEnabled = false;
    this.fills = [];
    this.strokes = 0;
    this.fillRects = [];
    this.ops = 0;
    this.path = [];
    this.stack = [];
  }

  _check(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error(`Non-finite canvas coordinate: (${x}, ${y})`);
    }
  }

  save() {
    this.stack.push({
      fillStyle: this.fillStyle,
      strokeStyle: this.strokeStyle,
      lineWidth: this.lineWidth,
      globalAlpha: this.globalAlpha,
      globalCompositeOperation: this.globalCompositeOperation,
    });
    this.ops++;
  }

  restore() {
    const state = this.stack.pop();
    if (!state) throw new Error('restore() without matching save()');
    Object.assign(this, state);
    this.ops++;
  }

  beginPath() {
    this.path = [];
    this.ops++;
  }

  moveTo(x, y) {
    this._check(x, y);
    this.path.push([x, y]);
    this.ops++;
  }

  lineTo(x, y) {
    this._check(x, y);
    this.path.push([x, y]);
    this.ops++;
  }

  closePath() {
    this.ops++;
  }

  fill(rule = 'nonzero') {
    if (this.path.length < 3) throw new Error('fill() with fewer than 3 path points');
    this.fills.push({
      style: this.fillStyle,
      rule,
      points: this.path.map((p) => p.slice()),
      composite: this.globalCompositeOperation,
    });
    this.ops++;
  }

  stroke() {
    if (this.path.length < 2) throw new Error('stroke() with fewer than 2 path points');
    this.strokes++;
    this.ops++;
  }

  fillRect(x, y, w, h) {
    this._check(x, y);
    this._check(x + w, y + h);
    this.fillRects.push({
      style: this.fillStyle,
      x,
      y,
      w,
      h,
      composite: this.globalCompositeOperation,
    });
    this.ops++;
  }

  rect(x, y, w, h) {
    this._check(x, y);
    this._check(x + w, y + h);
    this.path.push([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
    this.ops++;
  }

  arc(x, y, r) {
    this._check(x, y);
    this._check(r, 0);
    this.ops++;
  }

  ellipse(x, y, rx, ry) {
    this._check(x, y);
    this._check(rx, ry);
    this.ops++;
  }

  clip() {
    this.ops++;
  }

  translate(x, y) {
    this._check(x, y);
    this.ops++;
  }

  rotate(angle) {
    this._check(angle, 0);
    this.ops++;
  }

  scale(x, y) {
    this._check(x, y);
    this.ops++;
  }

  setTransform() {
    this.ops++;
  }

  drawImage() {
    this.ops++;
  }

  fillText() {
    this.ops++;
  }

  strokeText() {
    this.ops++;
  }

  measureText(text) {
    return { width: String(text).length * 6 };
  }

  createLinearGradient() {
    return { addColorStop() {} };
  }

  createRadialGradient() {
    return { addColorStop() {} };
  }

  createPattern() {
    return null;
  }
}

function render(mode, view = { x: 0, y: 0, w: world.width, h: world.height }) {
  const ctx = new MockContext2D();
  drawBuildings25D(ctx, world, view.x, view.y, view.w, view.h, mode);
  return ctx;
}

function assertFiniteFills(ctx) {
  assert.ok(ctx.fills.length > 0, 'expected at least one filled path');
  for (const fill of ctx.fills) {
    assert.equal(typeof fill.style, 'string');
    assert.ok(fill.points.length >= 3);
    for (const [x, y] of fill.points) {
      assert.ok(Number.isFinite(x) && Number.isFinite(y), `non-finite point (${x}, ${y})`);
    }
  }
}

function fillCountByStyle(ctx, style) {
  return ctx.fills.filter((fill) => fill.style === style).length;
}

test('S2A: buildingHeight clamps floors * 14 into [28, 120]', () => {
  assert.equal(BUILDING_HEIGHT_MIN, 28);
  assert.equal(BUILDING_HEIGHT_MAX, 120);
  assert.equal(buildingHeight(1), 28);
  assert.equal(buildingHeight(2), 28);
  assert.equal(buildingHeight(3), 42);
  assert.equal(buildingHeight(4), 56);
  assert.equal(buildingHeight(5), 70);
  assert.equal(buildingHeight(8), 112);
  assert.equal(buildingHeight(9), 120);
  assert.equal(buildingHeight(99), 120);
  assert.equal(buildingHeight(0), 28);
  assert.equal(buildingHeight(undefined), 42);

  for (const building of world.buildings) {
    const height = buildingHeight(building.floors);
    assert.ok(height >= 28 && height <= 120, `${building.id} height out of clamp`);
  }
});

test('S2B: viewport culling draws only intersecting buildings', () => {
  // Empty north-west ocean/grass corner: no building may be submitted.
  const empty = collectVisibleBuildings(world, 0, 0, 320, 240);
  assert.deepEqual(empty, []);
  const emptyCtx = render('day', { x: 0, y: 0, w: 320, h: 240 });
  assert.equal(emptyCtx.fills.length, 0);
  assert.equal(emptyCtx.strokes, 0);

  const dragon = world.buildings.find((b) => b.id === 'neepu-dragonboat');
  assert.ok(dragon, 'neepu-dragonboat must exist');
  const pad = 40;
  const camX0 = dragon.x0 - pad;
  const camY0 = dragon.y0 - pad;
  const viewW = dragon.x1 - dragon.x0 + pad * 2;
  const viewH = dragon.y1 - dragon.y0 + pad * 2;
  const visible = collectVisibleBuildings(world, camX0, camY0, viewW, viewH);
  assert.deepEqual(visible.map((b) => b.id), ['neepu-dragonboat']);

  const ctx = new MockContext2D();
  drawBuildings25D(ctx, world, camX0, camY0, viewW, viewH, 'day');
  assertFiniteFills(ctx);
  assert.equal(fillCountByStyle(ctx, BUILDING_SHADOW_COLOR), 1);
  for (const fill of ctx.fills) {
    for (const [sx, sy] of fill.points) {
      const wx = sx + camX0;
      const wy = sy + camY0;
      assert.ok(wx >= dragon.x0 - 30 && wx <= dragon.x1 + 30, `x escapes dragonboat: ${wx}`);
      assert.ok(wy >= dragon.y0 - 160 && wy <= dragon.y1 + 30, `y escapes dragonboat: ${wy}`);
    }
  }

  const all = collectVisibleBuildings(world, 0, 0, world.width, world.height);
  assert.equal(all.length, 52);
  assert.equal(new Set(all.map((b) => b.id)).size, 52);
});

test('S2C: Y-sort is strictly north-to-south by the southernmost footprint Y', () => {
  const all = collectVisibleBuildings(world, 0, 0, world.width, world.height);
  for (let i = 1; i < all.length; i++) {
    assert.ok(
      all[i - 1].y1 <= all[i].y1,
      `${all[i - 1].id}.y1=${all[i - 1].y1} must not exceed ${all[i].id}.y1=${all[i].y1}`,
    );
  }
  const expected = world.buildings
    .slice()
    .sort((a, b) => a.y1 - b.y1 || a.x0 - b.x0 || String(a.id).localeCompare(String(b.id)));
  assert.deepEqual(all.map((b) => b.id), expected.map((b) => b.id));

  // Actual draw order probe: shadows are emitted once per building, in Y-sort
  // order. Three deliberate y1 values prove the renderer (not just the helper)
  // follows the south-Y order.
  const box = (id, x0, y0, y1) => ({
    id,
    kind: 'dorm',
    floors: 2,
    rings: [
      [
        [x0, y0],
        [x0 + 100, y0],
        [x0 + 100, y1],
        [x0, y1],
      ],
    ],
  });
  const synthetic = {
    buildings: [box('a', 0, 0, 100), box('b', 0, 10, 60), box('c', 0, 20, 80)],
  };
  const ctx = new MockContext2D();
  drawBuildings25D(ctx, synthetic, 0, 0, 200, 260, 'day');
  const shadows = ctx.fills.filter((fill) => fill.style === BUILDING_SHADOW_COLOR);
  assert.equal(shadows.length, 3);
  const shadowMinY = shadows.map((fill) => Math.min(...fill.points.map((p) => p[1])));
  // b (south Y 60) -> 26, c (80) -> 36, a (100) -> 16.
  assert.deepEqual(shadowMinY, [26, 36, 16]);
});

test('S2D: day / dusk / night / winter all render without errors or NaN', () => {
  const view = { x: 5700, y: 4400, w: 1700, h: 1800 };
  const renders = {};
  for (const mode of MODES) {
    const ctx = render(mode, view);
    assertFiniteFills(ctx);
    assert.equal(fillCountByStyle(ctx, BUILDING_SHADOW_COLOR) > 0, true, `${mode}: missing shadow`);
    assert.ok(ctx.fills.length > 500, `${mode}: suspiciously few fills (${ctx.fills.length})`);
    renders[mode] = ctx;
  }

  assert.ok(
    fillCountByStyle(renders.day, BUILDING_SNOW_LIGHT) === 0,
    'day must not paint winter snow',
  );
  assert.ok(fillCountByStyle(renders.winter, BUILDING_SNOW_LIGHT) > 0, 'winter missing snow light');
  assert.ok(fillCountByStyle(renders.winter, BUILDING_SNOW_SHADE) > 0, 'winter missing snow shade');
  assert.ok(fillCountByStyle(renders.night, BUILDING_GLOW_AMBER) > 0, 'night missing warm lit windows');
  assert.ok(fillCountByStyle(renders.night, BUILDING_GLOW_GOLD) > 0, 'night missing gold window glint');
  assert.ok(fillCountByStyle(renders.day, BUILDING_GLOW_AMBER) === 0);

  const dayStyles = [...new Set(renders.day.fills.map((f) => f.style))].sort();
  const duskStyles = [...new Set(renders.dusk.fills.map((f) => f.style))].sort();
  assert.notDeepEqual(dayStyles, duskStyles, 'dusk should use a warmer palette than day');

  // Default mode and unknown mode must both fall back to day safely.
  const defaultCtx = new MockContext2D();
  drawBuildings25D(defaultCtx, world, view.x, view.y, view.w, view.h);
  assert.equal(defaultCtx.fills.length, renders.day.fills.length);
  const bogusCtx = new MockContext2D();
  drawBuildings25D(bogusCtx, world, view.x, view.y, view.w, view.h, 'blizzard');
  assert.equal(bogusCtx.fills.length, renders.day.fills.length);
});

test('S2E: all 7 world openings become dark through-arches on the matching facades', () => {
  const ctx = render('day');
  const doors = ctx.fills.filter((fill) => fill.style === BUILDING_DOOR_DARK);
  assert.equal(doors.length, 7, `expected exactly 7 door arches, got ${doors.length}`);

  for (const opening of world.openings) {
    const hit = doors.some((fill) => {
      const xs = fill.points.map((p) => p[0]);
      const ys = fill.points.map((p) => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      return Math.hypot(cx - opening.center[0], cy - opening.center[1]) < 220;
    });
    assert.ok(hit, `opening ${opening.id} has no dark arch nearby`);
  }

  const arches = world.openings.length;
  assert.equal(arches, 7);
  assert.equal(fillCountByStyle(render('winter'), BUILDING_DOOR_DARK), 7);
});

test('S2F: drawBuildingGlow paints transparent-background warm window light only', () => {
  const view = { x: 5700, y: 4400, w: 1700, h: 1800 };
  const ctx = new MockContext2D();
  drawBuildingGlow(ctx, world, view.x, view.y, view.w, view.h);

  assertFiniteFills(ctx);
  assert.equal(ctx.fillRects.length, 0, 'glow layer must not paint a background');
  assert.equal(ctx.globalCompositeOperation, 'source-over', 'restore must reset composite mode');

  const allowed = new Set([
    BUILDING_GLOW_AMBER,
    BUILDING_GLOW_GOLD,
    'rgba(255, 182, 74, 0.10)',
    'rgba(255, 182, 74, 0.22)',
    'rgba(255, 182, 74, 0.18)',
  ]);
  for (const fill of ctx.fills) {
    assert.ok(allowed.has(fill.style), `unexpected glow color ${fill.style}`);
    assert.equal(fill.composite, 'lighter', 'glow must use additive lighter compositing');
  }
  assert.ok(fillCountByStyle(ctx, BUILDING_GLOW_AMBER) > 0);
  assert.ok(fillCountByStyle(ctx, BUILDING_GLOW_GOLD) > 0);

  const empty = new MockContext2D();
  drawBuildingGlow(empty, world, 0, 0, 320, 240);
  assert.equal(empty.fills.length, 0);
  assert.equal(empty.fillRects.length, 0);
});

test('S2G: rendering never mutates footprint rings or opening rings', () => {
  render('winter', { x: 5700, y: 4400, w: 1700, h: 1800 });
  const glow = new MockContext2D();
  drawBuildingGlow(glow, world, 5700, 4400, 1700, 1800);

  assert.equal(world.buildings.length, 52);
  assert.deepEqual(world.buildings.map((b) => JSON.stringify(b.rings)), RING_SNAPSHOT);
  assert.equal(world.openings.length, 7);
  assert.deepEqual(world.openings.map((o) => JSON.stringify(o.ring)), OPENING_SNAPSHOT);
});
