// Maze generation: recursive backtracker, then a few walls braided away for loops.
import { makeRng, rngInt, shuffle } from "./random.js";

export const DIRS = [
  { dx: 0, dy: -1, wall: "n", opposite: "s" },
  { dx: 1, dy: 0, wall: "e", opposite: "w" },
  { dx: 0, dy: 1, wall: "s", opposite: "n" },
  { dx: -1, dy: 0, wall: "w", opposite: "e" },
];

export function cellKey(x, y) { return x + "," + y; }

export function generateMaze(cols, rows, seed, braid) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    const row = [];
    for (let x = 0; x < cols; x++) {
      row.push({ x, y, walls: { n: true, e: true, s: true, w: true }, visited: false });
    }
    cells.push(row);
  }
  const stack = [cells[0][0]];
  cells[0][0].visited = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, next: cells[cur.y + d.dy]?.[cur.x + d.dx] }))
      .filter((o) => o.next && !o.next.visited);
    if (!options.length) { stack.pop(); continue; }
    const { d, next } = options[rngInt(rng, options.length)];
    cur.walls[d.wall] = false;
    next.walls[d.opposite] = false;
    next.visited = true;
    stack.push(next);
  }
  // Braiding: knock out extra walls so chases and shortcuts exist, never on the rim.
  const extra = Math.floor(cols * rows * braid);
  for (let i = 0; i < extra; i++) {
    const x = 1 + rngInt(rng, cols - 2);
    const y = 1 + rngInt(rng, rows - 2);
    const d = DIRS[rngInt(rng, 4)];
    const next = cells[y + d.dy][x + d.dx];
    cells[y][x].walls[d.wall] = false;
    next.walls[d.opposite] = false;
  }
  return { cols, rows, cells, rng };
}

export function openNeighbours(maze, x, y) {
  const cell = maze.cells[y][x];
  const out = [];
  for (const d of DIRS) {
    if (!cell.walls[d.wall]) out.push({ x: x + d.dx, y: y + d.dy, dir: d });
  }
  return out;
}

export function deadEnds(maze) {
  const ends = [];
  for (const row of maze.cells) {
    for (const cell of row) {
      const open = Object.values(cell.walls).filter((w) => !w).length;
      if (open === 1) ends.push({ x: cell.x, y: cell.y });
    }
  }
  return ends;
}

// Spread pickups over far-apart dead ends so keys reward exploring, not luck.
export function placeSpread(maze, count, avoid, minGap) {
  const rng = maze.rng;
  const candidates = shuffle(rng, deadEnds(maze).filter((c) => !avoid.has(cellKey(c.x, c.y))));
  const picked = [];
  for (const c of candidates) {
    if (picked.length >= count) break;
    if (picked.every((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) >= minGap)) picked.push(c);
  }
  let guard = 0;
  while (picked.length < count && guard++ < 400) {
    const c = { x: rngInt(rng, maze.cols), y: rngInt(rng, maze.rows) };
    if (!avoid.has(cellKey(c.x, c.y)) && !picked.some((p) => p.x === c.x && p.y === c.y)) picked.push(c);
  }
  return picked;
}
