// Breadth-first paths through open corridors: click-to-walk, hints, wraith patrols.
import { openNeighbours, cellKey } from "./maze-generator.js";

export function findPath(maze, from, to) {
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Map([[cellKey(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length) {
    const cur = queue.shift();
    for (const n of openNeighbours(maze, cur.x, cur.y)) {
      const k = cellKey(n.x, n.y);
      if (prev.has(k)) continue;
      prev.set(k, cur);
      if (n.x === to.x && n.y === to.y) {
        const path = [];
        let at = { x: n.x, y: n.y };
        while (at && !(at.x === from.x && at.y === from.y)) {
          path.unshift(at);
          at = prev.get(cellKey(at.x, at.y));
        }
        return path;
      }
      queue.push({ x: n.x, y: n.y });
    }
  }
  return [];
}

export function distancesFrom(maze, from) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [{ x: from.x, y: from.y }];
  while (queue.length) {
    const cur = queue.shift();
    const d = dist.get(cellKey(cur.x, cur.y));
    for (const n of openNeighbours(maze, cur.x, cur.y)) {
      const k = cellKey(n.x, n.y);
      if (!dist.has(k)) { dist.set(k, d + 1); queue.push(n); }
    }
  }
  return dist;
}
