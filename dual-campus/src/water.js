// 芯园北湖。相对原点 (3760,1488)，岸线同时供绘制、水波和碰撞使用。
export function localLake(wx, wy) {
  if (wx < 1130 || wx > 1600 || wy < 190 || wy > 400) return 999;

  const wobble = Math.sin(wy * 0.036 + 0.6) * 5.2 + Math.cos(wx * 0.031 - wy * 0.018) * 4.4;
  const dNorth = (Math.hypot((wx - 1352) / 154, (wy - 310) / 76) - 1.0) * 76;

  // 南岸闭合在横路以北，岸边留出抛网落脚处。
  const rim=Math.min(1,Math.max(0,(Math.abs(wx-1352)-64)/70));
  const intoBank=rim*(3.8*Math.sin(wy*.087)+2.3*Math.cos(wx*.07)+3.2*Math.sin((wx+wy)*.055));
  return dNorth + wobble + intoBank;
}

