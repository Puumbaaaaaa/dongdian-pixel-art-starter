/* 云上东电 v2 · 坐标系、16px 格取整对齐（方案 A）与墙脚内收 0.5m 碰撞核 (src/coords.js)
 * 严格锚定 D:\dsh\dongdian\pack\v2_west_core\transform_west_core.json（0.0° 正北, 0.5 m/px, 840x720）。
 * 严禁沿用旧 v1 +15° 偏移坐标或 _wip/ 文件。
 */

export const TILE_PX = 16;
export const TILE_METERS = 2;
export const PX_PER_METER = TILE_PX / TILE_METERS; // 8 game px = 1 meter
export const WALL_FOOT_INSET_M = 0.5;
export const ALLOWED_ZOOMS = Object.freeze([2, 3, 4]);
export const DEFAULT_ZOOM = 3;

// Anchored directly to D:\dsh\dongdian\pack\v2_west_core\transform_west_core.json
export const V2_WEST_CORE_ANCHOR = Object.freeze({
  rotationDeg: 0.0,
  mPerPx: 0.5,
  sizePx: [840, 720],
  sizeM: [420, 360],
  bboxLl: [43.81975163017912, 126.49457537977807, 43.823008369820876, 126.49980462022194],
  centerLl: [43.82138, 126.49719],
  // Measured directly on ortho_west_core_grid2m.png: Stone Building main entrance & south facade tilt (~23 deg CCW)
  stoneMainOrthoPx: [448, 396],
  westAxisDegFromNorthUp: -23.0,
});

export function createZoneTransform({
  orthoOriginPx = V2_WEST_CORE_ANCHOR.stoneMainOrthoPx,
  westAxisDegFromNorthUp = V2_WEST_CORE_ANCHOR.westAxisDegFromNorthUp,
  localAnchorPx = [832, 640],
} = {}) {
  const rad = (westAxisDegFromNorthUp * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const [ox, oy] = orthoOriginPx;
  const [ax, ay] = localAnchorPx;
  const orthoPxPerMeter = 1 / V2_WEST_CORE_ANCHOR.mPerPx; // 2.0 ortho px per meter
  const [latMin, lonMin, latMax, lonMax] = V2_WEST_CORE_ANCHOR.bboxLl;
  const [ow, oh] = V2_WEST_CORE_ANCHOR.sizePx;

  return {
    orthoOriginPx: [ox, oy],
    westAxisDegFromNorthUp,
    localAnchorPx: [ax, ay],
    localPxToNorthUpOrtho(lx, ly) {
      const dxM = (lx - ax) / PX_PER_METER;
      const dyM = (ly - ay) / PX_PER_METER;
      return [
        ox + (dxM * cos - dyM * sin) * orthoPxPerMeter,
        oy + (dxM * sin + dyM * cos) * orthoPxPerMeter,
      ];
    },
    northUpOrthoToLocalPx(px, py) {
      const rxM = (px - ox) / orthoPxPerMeter;
      const ryM = (py - oy) / orthoPxPerMeter;
      const dxM = rxM * cos + ryM * sin;
      const dyM = -rxM * sin + ryM * cos;
      return [
        ax + dxM * PX_PER_METER,
        ay + dyM * PX_PER_METER,
      ];
    },
    localPxToLatLon(lx, ly) {
      const [px, py] = this.localPxToNorthUpOrtho(lx, ly);
      const lon = lonMin + (px / ow) * (lonMax - lonMin);
      const lat = latMax - (py / oh) * (latMax - latMin);
      return [lat, lon];
    },
  };
}

export function snapBuildingToGrid(widthM, depthM, tileMeters = TILE_METERS, tilePx = TILE_PX) {
  const tilesW = Math.max(1, Math.round(widthM / tileMeters));
  const tilesD = Math.max(1, Math.round(depthM / tileMeters));
  return {
    tilesW,
    tilesD,
    widthPx: tilesW * tilePx,
    depthPx: tilesD * tilePx,
    widthM: tilesW * tileMeters,
    depthM: tilesD * tileMeters,
  };
}

export function roofRectToFootprintCollider(roofRectPx, insetMeters = WALL_FOOT_INSET_M, pxPerMeter = PX_PER_METER) {
  const insetPx = Math.round(insetMeters * pxPerMeter);
  return {
    x: roofRectPx.x + insetPx,
    y: roofRectPx.y + insetPx,
    w: Math.max(4, roofRectPx.w - insetPx * 2),
    h: Math.max(4, roofRectPx.h - insetPx * 2),
  };
}

export function computeZoom(currentZoom, dir = null) {
  let cur = ALLOWED_ZOOMS.includes(currentZoom) ? currentZoom : DEFAULT_ZOOM;
  if (dir === 'in') {
    const idx = ALLOWED_ZOOMS.indexOf(cur);
    return ALLOWED_ZOOMS[Math.min(ALLOWED_ZOOMS.length - 1, idx + 1)];
  }
  if (dir === 'out') {
    const idx = ALLOWED_ZOOMS.indexOf(cur);
    return ALLOWED_ZOOMS[Math.max(0, idx - 1)];
  }
  return cur;
}
