/* 云上东电 · Eastward 四态氛围层 (src/campus_atmosphere.js)
 * - 纯 HTML5 Canvas 2D，零 Phaser / 零外部依赖，仅在 renderOverlay 内创建离屏 canvas（Node 下可安全 import）
 * - day   ：柔和飘动云影（multiply）+ 左上暖金柔光（lighter）+ 稀疏空气浮尘
 * - dusk  ：离屏暗场 #c8927c（multiply）+ lightSources 处 destination-out 光洞 + lighter 暖金光晕
 * - night ：离屏暗场 #353e72（multiply）+ lightSources 处 destination-out 光洞 + lighter 暖金光晕
 * - winter：柔和冰蓝调（multiply）+ 冰面斜光（lighter）+ 暖色灯晕 + 三层视差飘雪
 * - 接口：createAtmosphereSystem(worldW, worldH) → { update(dt), renderOverlay(ctx, camX0, camY0, viewW, viewH, mode, lightSources) }
 */

const TAU = Math.PI * 2;
const EMPTY = Object.freeze([]);

/** Eastward 暗场色（multiply 前先画进离屏暗场画布） */
const DARK_FIELD = Object.freeze({ dusk: '#c8927c', night: '#353e72' });
/** 暖金灯池 / 光晕（lighter） */
const WARM_GLOW = 'rgba(255, 182, 74, 0.38)';
/** 大雪态冰蓝调（multiply） */
const ICE_TINT = '#e2edf8';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mod = (v, m) => ((v % m) + m) % m;

/** 可平铺的柔和云影贴图（透明底 + 冷蓝紫柔团，multiply 时只压暗不遮色） */
function buildCloudTile(size, seed, blobs, alpha) {
  const { c, ctx } = makeCanvas(size, size);
  const rnd = mulberry32(seed);
  for (let i = 0; i < blobs; i++) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const rx = size * (0.12 + rnd() * 0.2);
    const ry = rx * (0.42 + rnd() * 0.32);
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        ctx.save();
        ctx.translate(cx + ox, cy + oy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, `rgba(40, 54, 104, ${alpha})`);
        g.addColorStop(0.55, `rgba(40, 54, 104, ${(alpha * 0.6).toFixed(3)})`);
        g.addColorStop(1, 'rgba(40, 54, 104, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  return c;
}

function buildParticles(n, tile, rnd, sizeMin, sizeMax) {
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const s = new Uint8Array(n);
  const ph = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    x[i] = Math.floor(rnd() * tile);
    y[i] = Math.floor(rnd() * tile);
    s[i] = sizeMin + Math.floor(rnd() * (sizeMax - sizeMin + 1));
    ph[i] = rnd() * TAU;
  }
  return { n, x, y, s, ph };
}

export function createAtmosphereSystem(worldW, worldH) {
  const W = Math.max(1, worldW | 0);
  const H = Math.max(1, worldH | 0);
  const canDraw = typeof document !== 'undefined';

  let time = 0;
  let cloudA = null;
  let cloudB = null;
  let dark = null;

  const rnd = mulberry32(0x5eed2d13);

  // ---- 三层视差飘雪（远 / 中 / 近） ----
  const SNOW_TILE = 1024;
  const snowLayers = [
    { p: buildParticles(120, SNOW_TILE, rnd, 1, 1), fall: 15, wind: -5, parallax: 0.55, alpha: 0.42, sway: 2, swayF: 0.6, color: '#eaf3ff' },
    { p: buildParticles(70, SNOW_TILE, rnd, 1, 2), fall: 29, wind: -10, parallax: 0.8, alpha: 0.68, sway: 3, swayF: 0.9, color: '#f5faff' },
    { p: buildParticles(32, SNOW_TILE, rnd, 2, 3), fall: 50, wind: -17, parallax: 1.15, alpha: 0.92, sway: 5, swayF: 1.25, color: '#ffffff' },
  ];

  // ---- 午后稀疏空气浮尘 ----
  const DUST_TILE = 768;
  const dust = buildParticles(46, DUST_TILE, rnd, 1, 1);

  function ensureClouds() {
    if (cloudA || !canDraw) return;
    cloudA = buildCloudTile(512, 0x51ab7, 15, 0.26);
    cloudB = buildCloudTile(512, 0x77c31, 10, 0.18);
  }

  function getDark(viewW, viewH) {
    if (!dark || dark.c.width !== viewW || dark.c.height !== viewH) {
      dark = makeCanvas(viewW, viewH);
    }
    return dark;
  }

  function drawTiled(ctx, tile, viewW, viewH, offX, offY) {
    const size = tile.width;
    const ox = mod(offX, size);
    const oy = mod(offY, size);
    for (let y = oy - size; y < viewH; y += size) {
      for (let x = ox - size; x < viewW; x += size) {
        ctx.drawImage(tile, Math.round(x), Math.round(y));
      }
    }
  }

  function drawParticles(ctx, parts, tile, viewW, viewH, offX, offY, sway, swayF) {
    const ox = mod(offX, tile);
    const oy = mod(offY, tile);
    for (let ty = oy - tile; ty < viewH; ty += tile) {
      for (let tx = ox - tile; tx < viewW; tx += tile) {
        for (let i = 0; i < parts.n; i++) {
          const sw = sway ? Math.sin(time * swayF + parts.ph[i]) * sway : 0;
          const x = Math.round(tx + parts.x[i] + sw);
          const y = Math.round(ty + parts.y[i]);
          if (x < -3 || y < -3 || x > viewW + 3 || y > viewH + 3) continue;
          const s = parts.s[i];
          ctx.fillRect(x, y, s, s);
        }
      }
    }
  }

  function forEachLight(lights, camX0, camY0, viewW, viewH, fn) {
    for (let i = 0; i < lights.length; i++) {
      const L = lights[i];
      if (!L) continue;
      const r = Math.max(1, L.r || 0);
      const sx = L.x - camX0;
      const sy = L.y - camY0;
      if (sx + r < 0 || sx - r > viewW || sy + r < 0 || sy - r > viewH) continue;
      fn(sx, sy, r);
    }
  }

  // ---------------------------------------------------------------------
  // day：云影 + 左上暖金柔光 + 浮尘
  // ---------------------------------------------------------------------
  function renderDay(ctx, camX0, camY0, viewW, viewH) {
    ensureClouds();
    if (cloudA) {
      ctx.globalCompositeOperation = 'multiply';
      drawTiled(ctx, cloudA, viewW, viewH, camX0 * 0.85 + time * 9, camY0 * 0.85 + time * 3.5);
      drawTiled(ctx, cloudB, viewW, viewH, camX0 * 1.15 + time * 17, camY0 * 1.15 + time * 6);
    }

    // 左上暖金阳光柔洗
    ctx.globalCompositeOperation = 'lighter';
    const sun = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(viewW, viewH) * 0.95);
    sun.addColorStop(0, 'rgba(255, 206, 128, 0.20)');
    sun.addColorStop(0.5, 'rgba(255, 196, 120, 0.085)');
    sun.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, viewW, viewH);

    // 稀疏空气浮尘（暖白微光）
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff3d2';
    const ox = mod(-camX0 + time * -3, DUST_TILE);
    const oy = mod(-camY0 + time * 2, DUST_TILE);
    for (let ty = oy - DUST_TILE; ty < viewH; ty += DUST_TILE) {
      for (let tx = ox - DUST_TILE; tx < viewW; tx += DUST_TILE) {
        for (let i = 0; i < dust.n; i++) {
          const x = Math.round(tx + dust.x[i] + Math.sin(time * 0.5 + dust.ph[i]) * 3);
          const y = Math.round(ty + dust.y[i] + Math.cos(time * 0.37 + dust.ph[i]) * 2);
          if (x < -1 || y < -1 || x > viewW + 1 || y > viewH + 1) continue;
          ctx.globalAlpha = 0.22 + 0.34 * (0.5 + 0.5 * Math.sin(time * 1.3 + dust.ph[i]));
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------------------------------------------------------------------
  // dusk / night：离屏暗场 + destination-out 光洞 + lighter 暖金光晕
  // ---------------------------------------------------------------------
  function renderDark(ctx, camX0, camY0, viewW, viewH, mode, lights) {
    const d = getDark(viewW, viewH);
    const dc = d.ctx;

    dc.globalAlpha = 1;
    dc.globalCompositeOperation = 'source-over';
    dc.fillStyle = DARK_FIELD[mode];
    dc.fillRect(0, 0, viewW, viewH);

    // 在每个光源处挖出柔和光洞（destination-out）
    dc.globalCompositeOperation = 'destination-out';
    forEachLight(lights, camX0, camY0, viewW, viewH, (sx, sy, r) => {
      const g = dc.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, 'rgba(0, 0, 0, 0.97)');
      g.addColorStop(0.4, 'rgba(0, 0, 0, 0.8)');
      g.addColorStop(0.75, 'rgba(0, 0, 0, 0.34)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      dc.fillStyle = g;
      dc.beginPath();
      dc.arc(sx, sy, r, 0, TAU);
      dc.fill();
    });
    dc.globalCompositeOperation = 'source-over';

    // 暗场 multiply 叠回主画布
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(d.c, 0, 0);

    // 暖金光晕 lighter
    ctx.globalCompositeOperation = 'lighter';
    forEachLight(lights, camX0, camY0, viewW, viewH, (sx, sy, r) => {
      const gr = Math.max(1, r * 0.62);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, gr);
      g.addColorStop(0, WARM_GLOW);
      g.addColorStop(0.5, 'rgba(255, 182, 74, 0.14)');
      g.addColorStop(1, 'rgba(255, 182, 74, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, gr, 0, TAU);
      ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------------------------------------------------------------------
  // winter：柔和冰蓝调 + 冰面斜光 + 暖色灯晕 + 三层飘雪
  // ---------------------------------------------------------------------
  function renderWinter(ctx, camX0, camY0, viewW, viewH, lights) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = ICE_TINT;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.globalCompositeOperation = 'lighter';
    const sheen = ctx.createLinearGradient(0, 0, viewW * 0.8, viewH);
    sheen.addColorStop(0, 'rgba(208, 230, 255, 0.18)');
    sheen.addColorStop(0.55, 'rgba(208, 230, 255, 0.05)');
    sheen.addColorStop(1, 'rgba(208, 230, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, viewW, viewH);

    // 大雪态路灯 / 门厅暖色光晕（比夜晚更克制）
    forEachLight(lights, camX0, camY0, viewW, viewH, (sx, sy, r) => {
      const gr = Math.max(1, r * 0.6);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, gr);
      g.addColorStop(0, 'rgba(255, 182, 74, 0.24)');
      g.addColorStop(0.5, 'rgba(255, 182, 74, 0.09)');
      g.addColorStop(1, 'rgba(255, 182, 74, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, gr, 0, TAU);
      ctx.fill();
    });

    // 三层视差飘雪
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < snowLayers.length; i++) {
      const L = snowLayers[i];
      ctx.globalAlpha = L.alpha;
      ctx.fillStyle = L.color;
      drawParticles(
        ctx,
        L.p,
        SNOW_TILE,
        viewW,
        viewH,
        -camX0 * L.parallax + time * L.wind,
        -camY0 * L.parallax + time * L.fall,
        L.sway,
        L.swayF,
      );
    }
    ctx.globalAlpha = 1;
  }

  return {
    update(dt) {
      const step = Number.isFinite(dt) ? Math.min(0.1, Math.max(0, dt)) : 0;
      time += step;
      if (time > 1e6) time = mod(time, 4096);
      void W;
      void H;
    },

    renderOverlay(ctx, camX0, camY0, viewW, viewH, mode, lightSources) {
      if (!ctx || !canDraw) return;
      const vw = Math.max(1, viewW | 0);
      const vh = Math.max(1, viewH | 0);
      const lights = Array.isArray(lightSources) ? lightSources : EMPTY;
      const m = mode === 'dusk' || mode === 'night' || mode === 'winter' ? mode : 'day';

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      if (m === 'day') renderDay(ctx, camX0, camY0, vw, vh);
      else if (m === 'winter') renderWinter(ctx, camX0, camY0, vw, vh, lights);
      else renderDark(ctx, camX0, camY0, vw, vh, m, lights);
      ctx.restore();
    },
  };
}
