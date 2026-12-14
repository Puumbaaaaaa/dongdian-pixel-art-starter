export const TILE_PX = 16;
export const TILE_METERS = 2;
export const PX_PER_METER = TILE_PX / TILE_METERS; // 8 game px = 1 meter
export const WALL_FOOT_INSET_M = 0.5;
export const ALLOWED_ZOOMS = Object.freeze([1, 2, 3, 4]);
export const DEFAULT_ZOOM = 2;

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
