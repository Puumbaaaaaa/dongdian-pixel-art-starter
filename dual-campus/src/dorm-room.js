const room = (id, name, details) => ({ id, name, image: './assets/' + id + '.png', ...details });
const spot = (id, name, kind, hit, approach, description) => ({ id, name, kind, hit, approach, description });
const rectangle = (left, top, right, bottom) => [left, top, right - left, bottom - top];
const feature = (id, name, kind, bounds, approach, description) => spot(id, name, kind, rectangle(...bounds), approach, description);

function withBunks(data) {
  const bunkSpots = [];
  const bunkSolids = [];
  for (const [side, edge] of data.sides.entries()) {
    const [left, right, approachX] = edge;
    for (const [row, limits] of data.rows.entries()) {
      const [top, divide, bottom, approachY] = limits;
      const number = side * 3 + row + 1;
      bunkSolids.push(rectangle(left, top + 22, right, bottom - 5));
      const deskY = data.deskApproach?.[row] ?? approachY;
      bunkSpots.push(
        feature('bed-' + number, number + '号床', 'bed', [left, top, right, divide], data.bedApproach?.[number] || [approachX, approachY - 46], '爬上床铺休息。'),
        feature('desk-' + number, number + '号书桌', 'desk', [left, divide, right, bottom], [approachX, deskY], '看书、做笔记，完成一次学习。'),
      );
    }
  }
  return { ...data, spots: [...bunkSpots, ...data.spots], solids: [...bunkSolids, ...data.solids] };
}

export const timber = withBunks(room('timber', '暖木', {
    coins: 2740, energy: 84,
    crop: [255, 129, 936, 910],
    outline: [[266, 161], [291, 139], [1154, 139], [1180, 162], [1183, 921], [1142, 966], [806, 966], [806, 1009], [787, 1029], [649, 1029], [627, 1009], [627, 966], [305, 966], [267, 923]],
    floor: [[302, 399], [1144, 399], [1144, 927], [786, 927], [786, 1011], [653, 1011], [653, 927], [302, 927]],
    spawn: [722, 963], sides: [[312, 533, 558], [914, 1137, 891]],
    rows: [[280, 369, 488, 472], [497, 578, 690, 653], [699, 779, 899, 864]],
    solids: [[566, 435, 37, 70], [814, 453, 79, 51], [622, 429, 186, 71], [580, 579, 281, 256]],
    spots: [
      feature('shelf', '木书架', 'books', [607, 308, 820, 398], [713, 524], '借一本窗下木书架里的书。'),
      feature('hearth', '暖风炉', 'warm', [815, 433, 898, 505], [854, 524], '在炉边暖一会儿，恢复精力。'),
      feature('coat', '外套架', 'locker', [625, 403, 805, 513], [710, 522], '查看挂着外套的公共收纳区。'),
      feature('table', '公共桌', 'table', [572, 551, 873, 827], [720, 851], '在公共桌边坐一会儿。'),
      feature('tea', '桌上的热茶', 'drink', [634, 626, 797, 704], [726, 854], '喝杯热茶，恢复一点精力。'),
      feature('window', '窗边', 'window', [597, 175, 865, 302], [710, 522], '隔着玻璃，看看校园里的天色。'),
    ],
  }));
