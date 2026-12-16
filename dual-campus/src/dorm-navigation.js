const GRID = 12;
const FOOT = 7;
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const inRect = ([x, y], [left, top, width, height], pad = 0) =>
  x >= left - pad && y >= top - pad && x < left + width + pad && y < top + height + pad;

function inPolygon([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function createNavigation(room) {
  const [x0, y0, width, height] = room.crop;
  const cols = Math.ceil(width / GRID);
  const rows = Math.ceil(height / GRID);
  const point = id => [x0 + (id % cols + .5) * GRID, y0 + (Math.floor(id / cols) + .5) * GRID];
  function canStand(position) {
    const [x, y] = position;
    return !room.solids.some(rect => inRect(position, rect, FOOT)) &&
      [[x - FOOT, y], [x + FOOT, y], [x, y - FOOT], [x, y + FOOT]].every(p => inPolygon(p, room.floor));
  }
  const walkable = new Uint8Array(cols * rows);
  walkable.forEach((_, index) => { walkable[index] = Number(canStand(point(index))); });

  function clear(a, b) {
    const count = Math.max(1, Math.ceil(distance(a, b) / 6));
    for (let i = 1; i <= count; i++) {
      const t = i / count;
      if (!canStand([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) return false;
    }
    return true;
  }

  function nearest(position) {
    let shortest = Infinity;
    let match = -1;
    for (let i = 0; i < walkable.length; i++) {
      if (!walkable[i]) continue;
      const length = distance(position, point(i));
      if (length < shortest && clear(position, point(i))) {
        match = i;
        shortest = length;
      }
    }
    return match;
  }

  function route(from, target, snap = 58) {
    if (canStand(target) && clear(from, target)) return [target];
    const start = nearest(from);
    if (start < 0) return null;
    const parents = new Int32Array(walkable.length).fill(-1);
    const queue = [start];
    parents[start] = start;
    let closest = -1;
    let gap = Infinity;
    for (let i = 0; i < queue.length; i++) {
      const here = queue[i];
      const location = point(here);
      const length = distance(location, target);
      if (length < gap) {
        closest = here;
        gap = length;
        if (length <= GRID / 2 && canStand(target) && clear(location, target)) break;
      }
      const column = here % cols;
      const next = [column > 0 ? here - 1 : -1, column + 1 < cols ? here + 1 : -1, here - cols, here + cols];
      for (const cell of next) {
        if (walkable[cell] && parents[cell] === -1 && clear(location, point(cell))) {
          parents[cell] = here;
          queue.push(cell);
        }
      }
    }
    if (gap > snap || closest < 0) return null;
    const chain = [point(closest)];
    for (let node = closest; node !== start;) {
      node = parents[node];
      chain.push(point(node));
    }
    chain.reverse();
    if (canStand(target) && clear(chain[chain.length - 1], target)) chain.push(target);

    const result = [];
    let head = from;
    for (let i = 0; i < chain.length; i++) {
      let j = i + 1;
      while (j < chain.length && clear(head, chain[j])) j++;
      head = chain[j - 1];
      result.push(head);
      i = j - 1;
    }
    return result;
  }
  return { canStand, route };
}

export {createNavigation, distance, inRect};
