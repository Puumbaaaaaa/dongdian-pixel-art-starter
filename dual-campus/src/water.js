function smoothMin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0.0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

export function localLake(wx, wy) {
  if (wx < 1130 || wx > 1600 || wy < 190 || wy > 640) return 999;

  const wobble = Math.sin(wy * 0.036 + 0.6) * 5.2 + Math.cos(wx * 0.031 - wy * 0.018) * 4.4;
  const dNorth = (Math.hypot((wx - 1352) / 154, (wy - 310) / 76) - 1.0) * 76;
  const dSouth = (Math.hypot((wx - 1352) / 158, (wy - 522) / 78) - 1.0) * 78;
  const dWaist = (Math.hypot((wx - 1352) / 42, (wy - 416) / 108) - 1.0) * 42;

  const dLobes = smoothMin(dNorth, dSouth, 18);
  return smoothMin(dLobes, dWaist, 22) + wobble;
}

// =========================================================================
