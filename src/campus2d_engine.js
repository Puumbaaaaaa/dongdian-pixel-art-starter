/* 云上东电 · 原版斜 15° 全校纯 HTML5 Canvas 2D 引擎 (src/campus2d_engine.js)
 * - 纯矢量直边全校地图框架（彻底脱离 terrain.png 栅格放大锯齿/波浪路沿，严格还原原版平面图正常视态几何）
 * - 默认开启「阶段一：地图框架模式（52 栋楼宇位置先留空虚线标位）」；2.5D 楼宇与树群模块保留可一键切换
 * - 支持「🗺️ 全图鸟瞰 (M)」全局直边检视（点击任意位置直达）与 1×/2×/3× 整数像素漫步
 */
import { createCampusWorld } from './campus_world.js';
import {
  DEFAULT_CAMPUS_ZOOM,
  computeCampusZoom,
  createVectorTerrainField,
  drawReservedBuildingLots,
  drawVectorOverview,
} from './terrain_baker.js';
import {
  collectVisibleBuildings,
  drawBuildings25D,
  drawBuildingGlow,
} from './campus_buildings_25d.js';
import { createAtmosphereSystem } from './campus_atmosphere.js';
import { buildCampusTreesAndLamps } from './campus_props_trees.js';
import { buildPlayerSprites } from './tiles_props.js';

const CHUNK_SIZE = 512;
const MAX_CACHED_CHUNKS = 36;

async function boot() {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('hud-status');
  const zoomEl = document.getElementById('hud-zoom');
  const coordEl = document.getElementById('hud-coord');
  const loadEl = document.getElementById('loading-overlay');

  const campusJson = await fetch('./assets/map-v19/campus.json').then((r) => {
    if (!r.ok) throw new Error('Failed to load campus.json');
    return r.json();
  });

  const world = createCampusWorld(campusJson);
  const terrain = createVectorTerrainField(campusJson, world);
  world.setWaterProbe(terrain.isWater);

  const playerSprites = buildPlayerSprites();
  const atmosphere = createAtmosphereSystem(world.width, world.height);

  // Lazy-build trees/lamps only when user toggles 2.5D preview ON so Step 1 map framework boots instantaneously
  let propsTrees = null;
  function getPropsTrees() {
    if (!propsTrees) propsTrees = buildCampusTreesAndLamps(world, terrain);
    return propsTrees;
  }

  // Separate LRU 512x512 chunk caches for summer & winter pure-vector ground
  const chunkCaches = { summer: new Map(), winter: new Map() };
  const maxChunkX = Math.ceil(world.width / CHUNK_SIZE) - 1;
  const maxChunkY = Math.ceil(world.height / CHUNK_SIZE) - 1;

  function getChunk(cx, cy, isWinter) {
    const cache = isWinter ? chunkCaches.winter : chunkCaches.summer;
    const key = `${cx},${cy}`;
    if (cache.has(key)) {
      const hit = cache.get(key);
      cache.delete(key);
      cache.set(key, hit);
      return hit;
    }
    const c = document.createElement('canvas');
    c.width = CHUNK_SIZE;
    c.height = CHUNK_SIZE;
    const g = c.getContext('2d');
    terrain.bakeChunkToCanvas(g, world, cx, cy, CHUNK_SIZE, isWinter);
    cache.set(key, c);
    while (cache.size > MAX_CACHED_CHUNKS) {
      cache.delete(cache.keys().next().value);
    }
    return c;
  }

  const QUICK_SPOTS = [
    { id: 'spawn', label: '🏛️ 西区起点', x: world.spawn.x, y: world.spawn.y },
    { id: 'living', label: '🏠 生活区', x: 1680, y: 4520 },
    { id: 'west-track', label: '🏃 西区操场', x: world.tracks[0].center[0], y: world.tracks[0].center[1] },
    { id: 'west-courts', label: '🏀 西区球场', x: world.courts[1].center[0], y: world.courts[1].center[1] },
    { id: 'west-xiyuan', label: '💧 犀园/石头楼', x: 5400, y: 5400 },
    { id: 'east-track', label: '🏟️ 东区操场', x: world.tracks[1].center[0], y: world.tracks[1].center[1] },
    { id: 'east-suyuan', label: '🌿 苏园广场', x: 11880, y: 3680 },
    { id: 'west-gate', label: '⛩️ 西区西门', x: world.pois[0].x, y: world.pois[0].y },
    { id: 'east-gate', label: '⛩️ 东区南门', x: world.pois[2].x, y: world.pois[2].y },
  ];

  const state = {
    mode: 'day',
    zoom: DEFAULT_CAMPUS_ZOOM,
    showGrid: false,
    showBuildings: false, // Step 1 default: leave 52 building lots cleanly empty/marked!
    showOverview: false,
    overviewTransform: null,
    player: {
      x: world.spawn.x,
      y: world.spawn.y,
      dir: world.spawn.dir || 'down',
      walkPhase: 0,
      moving: false,
      target: null,
    },
    cam: { x: world.spawn.x, y: world.spawn.y },
  };

  let viewW = 640, viewH = 400;
  function resize() {
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    if (state.showOverview) {
      viewW = cssW;
      viewH = cssH;
    } else {
      viewW = Math.max(240, Math.floor(cssW / state.zoom));
      viewH = Math.max(180, Math.floor(cssH / state.zoom));
    }
    canvas.width = viewW;
    canvas.height = viewH;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    ctx.imageSmoothingEnabled = state.showOverview;
  }
  window.addEventListener('resize', resize);
  resize();

  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
      if (state.showOverview) {
        state.showOverview = false;
        resize(); syncHud();
      }
      keys.add(k);
      state.player.target = null;
    } else if (e.key === '=' || e.key === '+') {
      state.showOverview = false;
      state.zoom = computeCampusZoom(state.zoom, 'in');
      resize(); syncHud();
    } else if (e.key === '-' || e.key === '_') {
      state.showOverview = false;
      state.zoom = computeCampusZoom(state.zoom, 'out');
      resize(); syncHud();
    } else if (k === 'g') {
      state.showGrid = !state.showGrid;
      syncHud();
    } else if (k === 'm') {
      state.showOverview = !state.showOverview;
      resize(); syncHud();
    } else if (k === 'b') {
      state.showBuildings = !state.showBuildings;
      syncHud();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    if (state.showOverview && state.overviewTransform) {
      const { scale, ox, oy } = state.overviewTransform;
      const wx = Math.max(32, Math.min(world.width - 32, (e.clientX - rect.left - ox) / scale));
      const wy = Math.max(32, Math.min(world.height - 32, (e.clientY - rect.top - oy) / scale));
      state.player.x = wx;
      state.player.y = wy;
      state.cam.x = wx;
      state.cam.y = wy;
      state.player.target = null;
      state.showOverview = false;
      resize();
      syncHud('已从全图鸟瞰跳转至目标点');
      return;
    }
    const sx = (e.clientX - rect.left) / state.zoom;
    const sy = (e.clientY - rect.top) / state.zoom;
    const wx = state.cam.x - viewW / 2 + sx;
    const wy = state.cam.y - viewH / 2 + sy;
    state.player.target = {
      x: Math.max(16, Math.min(world.width - 16, wx)),
      y: Math.max(16, Math.min(world.height - 16, wy)),
    };
  });

  function teleportTo(spot) {
    state.showOverview = false;
    state.player.x = spot.x;
    state.player.y = spot.y;
    state.player.target = null;
    state.cam.x = spot.x;
    state.cam.y = spot.y;
    resize();
    syncHud(spot.label);
  }

  const jumpBar = document.getElementById('hud-jumps');
  if (jumpBar) {
    for (const spot of QUICK_SPOTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn';
      btn.textContent = spot.label;
      btn.addEventListener('click', () => teleportTo(spot));
      jumpBar.appendChild(btn);
    }
  }

  function syncHud(placeNote = null) {
    if (zoomEl) zoomEl.textContent = state.showOverview ? '全图' : `${state.zoom}×`;
    document.getElementById('btn-grid')?.classList.toggle('active', state.showGrid);
    document.getElementById('btn-overview')?.classList.toggle('active', state.showOverview);
    const bldgBtn = document.getElementById('btn-buildings');
    if (bldgBtn) {
      bldgBtn.classList.toggle('active', state.showBuildings);
      bldgBtn.textContent = state.showBuildings ? '🏛️ 楼宇/树: 显示' : '📐 楼宇: 留空标位';
    }
    document.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === state.mode);
    });
    if (statusEl && placeNote) statusEl.textContent = placeNote;
  }

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      syncHud();
    });
  });

  document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
    state.showOverview = false;
    state.zoom = computeCampusZoom(state.zoom, 'out');
    resize(); syncHud();
  });
  document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
    state.showOverview = false;
    state.zoom = computeCampusZoom(state.zoom, 'in');
    resize(); syncHud();
  });
  document.getElementById('btn-grid')?.addEventListener('click', () => {
    state.showGrid = !state.showGrid;
    syncHud();
  });
  document.getElementById('btn-overview')?.addEventListener('click', () => {
    state.showOverview = !state.showOverview;
    resize(); syncHud(state.showOverview ? '🗺️ 全图鸟瞰（点击任意处直达近景）' : '已返回近景漫步');
  });
  document.getElementById('btn-buildings')?.addEventListener('click', () => {
    state.showBuildings = !state.showBuildings;
    syncHud(state.showBuildings ? '🏛️ 已临时开启 2.5D 楼宇与树群预览' : '📐 地图框架模式（52 栋楼宇位置留空）');
  });

  syncHud('📐 纯矢量直边地图框架（52 栋楼宇位置留空 · 按 M 看全图鸟瞰）');
  if (loadEl) loadEl.remove();

  window.__campus2d = { world, terrain, atmosphere, state, teleportTo };

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    const isWinter = state.mode === 'winter';

    // Overview mode: crisp full-campus vector blueprint view
    if (state.showOverview) {
      state.overviewTransform = drawVectorOverview(
        ctx,
        terrain.vectorMap,
        world,
        viewW,
        viewH,
        isWinter,
        state.player
      );
      if (coordEl) coordEl.textContent = '全校 15840×8400 · 点击任意处跳转';
      requestAnimationFrame(frame);
      return;
    }

    // 1. Player movement with smooth wall sliding
    let dx = 0, dy = 0;
    if (keys.has('w') || keys.has('arrowup')) dy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) dy += 1;
    if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
    if (keys.has('d') || keys.has('arrowright')) dx += 1;

    if (dx === 0 && dy === 0 && state.player.target) {
      const tx = state.player.target.x - state.player.x;
      const ty = state.player.target.y - state.player.y;
      const dist = Math.hypot(tx, ty);
      if (dist < 4) state.player.target = null;
      else { dx = tx / dist; dy = ty / dist; }
    }

    const speed = keys.has('shift') ? 280 : 136;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy) || 1;
      const vx = (dx / len) * speed * dt;
      const vy = (dy / len) * speed * dt;
      if (Math.abs(vx) >= Math.abs(vy)) state.player.dir = vx < 0 ? 'left' : 'right';
      else state.player.dir = vy < 0 ? 'up' : 'down';

      const nx = state.player.x + vx;
      const ny = state.player.y + vy;
      const canWalk = (x, y) => state.showBuildings
        ? world.isWalkable(x, y)
        : (x >= 16 && y >= 16 && x <= world.width - 16 && y <= world.height - 16 && !terrain.isWater(x, y));

      if (canWalk(nx, ny)) {
        state.player.x = nx; state.player.y = ny;
      } else if (canWalk(nx, state.player.y)) {
        state.player.x = nx;
      } else if (canWalk(state.player.x, ny)) {
        state.player.y = ny;
      } else {
        state.player.target = null;
      }
      state.player.moving = true;
      state.player.walkPhase += dt * (keys.has('shift') ? 11 : 7.5);
    } else {
      state.player.moving = false;
      state.player.walkPhase = 0;
    }

    atmosphere.update(dt);

    // 2. Smooth camera follow clamped to world bounds
    state.cam.x += (state.player.x - state.cam.x) * Math.min(1, dt * 10);
    state.cam.y += (state.player.y - state.cam.y) * Math.min(1, dt * 10);
    state.cam.x = Math.max(viewW / 2, Math.min(world.width - viewW / 2, state.cam.x));
    state.cam.y = Math.max(viewH / 2, Math.min(world.height - viewH / 2, state.cam.y));

    const camX0 = Math.round(state.cam.x - viewW / 2);
    const camY0 = Math.round(state.cam.y - viewH / 2);

    // 3. Draw pure-vector straight-edge 512x512 ground chunks
    ctx.fillStyle = isWinter ? '#c7d6e4' : '#728679';
    ctx.fillRect(0, 0, viewW, viewH);

    const cx0 = Math.max(0, Math.floor(camX0 / CHUNK_SIZE));
    const cy0 = Math.max(0, Math.floor(camY0 / CHUNK_SIZE));
    const cx1 = Math.min(maxChunkX, Math.floor((camX0 + viewW) / CHUNK_SIZE));
    const cy1 = Math.min(maxChunkY, Math.floor((camY0 + viewH) / CHUNK_SIZE));

    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const ch = getChunk(cx, cy, isWinter);
        if (ch) ctx.drawImage(ch, cx * CHUNK_SIZE - camX0, cy * CHUNK_SIZE - camY0);
      }
    }

    // 4. Optional 16px alignment grid
    if (state.showGrid) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      const gx0 = Math.floor(camX0 / 16) * 16;
      const gy0 = Math.floor(camY0 / 16) * 16;
      ctx.beginPath();
      for (let x = gx0; x <= camX0 + viewW; x += 16) {
        ctx.moveTo(x - camX0 + 0.5, 0);
        ctx.lineTo(x - camX0 + 0.5, viewH);
      }
      for (let y = gy0; y <= camY0 + viewH; y += 16) {
        ctx.moveTo(0, y - camY0 + 0.5);
        ctx.lineTo(viewW, y - camY0 + 0.5);
      }
      ctx.stroke();
    }

    // 5. Click-to-walk destination marker
    if (state.player.target) {
      const tx = Math.round(state.player.target.x - camX0);
      const ty = Math.round(state.player.target.y - camY0);
      ctx.strokeStyle = 'rgba(244, 241, 228, 0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx - 4.5, ty - 2.5, 9, 5);
    }

    const px = Math.round(state.player.x - camX0);
    const py = Math.round(state.player.y - camY0);
    const frames = playerSprites[state.player.dir] || playerSprites.down;
    const fIdx = state.player.moving ? (1 + (Math.floor(state.player.walkPhase) % 2)) : 0;
    const spr = frames[fIdx] || frames[0];

    // 6. Step 1 Map Framework Mode (reserved empty building lots) vs Optional 2.5D Preview Mode
    if (!state.showBuildings) {
      drawReservedBuildingLots(ctx, world, camX0, camY0, viewW, viewH, state.mode);
      ctx.drawImage(spr, px - 8, py - 28);
      if (state.mode !== 'day') {
        atmosphere.renderOverlay(ctx, camX0, camY0, viewW, viewH, state.mode, []);
      }
    } else {
      const pt = getPropsTrees();
      const visibleBldgs = collectVisibleBuildings(world, camX0, camY0, viewW, viewH);
      const northBldgs = [];
      const southBldgs = [];
      for (let i = 0; i < visibleBldgs.length; i++) {
        const b = visibleBldgs[i];
        if (b.y1 <= state.player.y) northBldgs.push(b);
        else southBldgs.push(b);
      }
      pt.drawVisibleBeforePlayer(ctx, camX0, camY0, viewW, viewH, state.mode, state.player.y);
      if (northBldgs.length > 0) {
        drawBuildings25D(ctx, { ...world, buildings: northBldgs }, camX0, camY0, viewW, viewH, state.mode);
      }
      ctx.drawImage(spr, px - 8, py - 28);
      if (southBldgs.length > 0) {
        drawBuildings25D(ctx, { ...world, buildings: southBldgs }, camX0, camY0, viewW, viewH, state.mode);
      }
      pt.drawVisibleAfterPlayer(ctx, camX0, camY0, viewW, viewH, state.mode, state.player.y);
      const lights = pt.getVisibleLights(camX0, camY0, viewW, viewH);
      atmosphere.renderOverlay(ctx, camX0, camY0, viewW, viewH, state.mode, lights);
      if (state.mode === 'night' || state.mode === 'dusk') {
        drawBuildingGlow(ctx, world, camX0, camY0, viewW, viewH);
      }
    }

    // Overhead "我" tag
    ctx.font = 'bold 9px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(18, 22, 34, 0.85)';
    ctx.fillText('我', px + 1, py - 31);
    ctx.fillStyle = '#fff9e6';
    ctx.fillText('我', px, py - 32);

    if (coordEl) {
      const hitB = world.hitBuilding(state.player.x, state.player.y);
      coordEl.textContent = `(${Math.round(state.player.x)}, ${Math.round(state.player.y)})` +
        (hitB ? ` · 预留地块: ${hitB.name}` : '');
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot().catch((err) => {
  console.error(err);
  const el = document.getElementById('loading-overlay');
  if (el) el.textContent = '加载失败：' + err.message;
});
