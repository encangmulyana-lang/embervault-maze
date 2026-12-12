// Run state: levels, keys, wraiths, the explored map, timer and counters.
import { LEVELS, KEYS_PER_LEVEL, WRAITH_PENALTY_SECONDS, HINT_COST_SECONDS } from "./config.js";
import { generateMaze, placeSpread, cellKey, openNeighbours } from "./maze-generator.js";
import { findPath, distancesFrom } from "./pathfinding.js";
import { makeRng, rngInt } from "./random.js";

export function createRun(seed) {
  return {
    seed, levelIndex: 0, phase: "playing", paused: false,
    totalSeconds: 0, totalSteps: 0, score: 0, shardsFound: 0,
    level: null, toast: "", toastUntil: 0, flashUntil: 0, hintPath: [], hintUntil: 0,
  };
}

export function startLevel(run, levelIndex) {
  const spec = LEVELS[levelIndex];
  const maze = generateMaze(spec.cols, spec.rows, run.seed + levelIndex * 7919, spec.braid);
  const start = { x: 0, y: spec.rows - 1 };
  const dist = distancesFrom(maze, start);
  let exit = { x: spec.cols - 1, y: 0 }, best = -1;
  for (const [k, d] of dist) {
    if (d > best) { best = d; const [x, y] = k.split(",").map(Number); exit = { x, y }; }
  }
  const avoid = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);
  const keys = placeSpread(maze, KEYS_PER_LEVEL, avoid, Math.floor(spec.cols / 3))
    .map((p) => ({ ...p, taken: false }));
  keys.forEach((k) => avoid.add(cellKey(k.x, k.y)));
  const shards = placeSpread(maze, spec.shards, avoid, 3).map((p) => ({ ...p, taken: false }));
  const rng = makeRng(run.seed * 31 + levelIndex * 104729);
  const wraiths = [];
  for (let i = 0; i < spec.wraiths; i++) {
    let at = exit, guard = 0;
    while (guard++ < 200) {
      const c = { x: rngInt(rng, spec.cols), y: rngInt(rng, spec.rows) };
      if ((dist.get(cellKey(c.x, c.y)) || 0) > spec.cols * 0.7) { at = c; break; }
    }
    wraiths.push({ x: at.x, y: at.y, px: at.x, py: at.y, path: [], rng: makeRng(run.seed + i * 613 + levelIndex) });
  }
  run.levelIndex = levelIndex;
  run.phase = "playing";
  run.hintPath = [];
  run.level = {
    spec, maze, start, exit, keys, shards, wraiths,
    player: { x: start.x, y: start.y, px: start.x, py: start.y, facing: 1 },
    queue: [], keysHeld: 0, steps: 0, seconds: 0,
    explored: new Set(), trail: [cellKey(start.x, start.y)], invulnerableUntil: 0,
  };
  revealAround(run, start.x, start.y);
  return run.level;
}

export function revealAround(run, cx, cy) {
  const { maze, explored } = run.level;
  for (let y = Math.max(0, cy - 3); y <= Math.min(maze.rows - 1, cy + 3); y++) {
    for (let x = Math.max(0, cx - 3); x <= Math.min(maze.cols - 1, cx + 3); x++) {
      if (Math.hypot(x - cx, y - cy) <= 3.2) explored.add(cellKey(x, y));
    }
  }
}

export function exploredPercent(run) {
  const { maze, explored } = run.level;
  return Math.round((explored.size / (maze.cols * maze.rows)) * 100);
}

export function gateOpen(run) { return run.level.keysHeld >= KEYS_PER_LEVEL; }

function say(run, text, now) { run.toast = text; run.toastUntil = now + 2600; }

// One player step into an adjacent cell. Returns an event name for sound/UI.
export function stepPlayer(run, dx, dy, now) {
  const lv = run.level;
  const cell = lv.maze.cells[lv.player.y][lv.player.x];
  const wall = dy < 0 ? "n" : dy > 0 ? "s" : dx > 0 ? "e" : "w";
  if (cell.walls[wall]) return "bump";
  lv.player.x += dx; lv.player.y += dy;
  if (dx) lv.player.facing = dx;
  lv.steps++; run.totalSteps++;
  lv.trail.push(cellKey(lv.player.x, lv.player.y));
  if (lv.trail.length > 900) lv.trail.shift();
  revealAround(run, lv.player.x, lv.player.y);
  const key = lv.keys.find((k) => !k.taken && k.x === lv.player.x && k.y === lv.player.y);
  if (key) {
    key.taken = true; lv.keysHeld++; run.score += 250;
    say(run, gateOpen(run) ? "Last Ember Key! The Sun Gate is OPEN" : `Ember Key ${lv.keysHeld} of ${KEYS_PER_LEVEL}`, now);
    return gateOpen(run) ? "gate" : "key";
  }
  const shard = lv.shards.find((s) => !s.taken && s.x === lv.player.x && s.y === lv.player.y);
  if (shard) { shard.taken = true; run.shardsFound++; run.score += 40; return "shard"; }
  if (lv.player.x === lv.exit.x && lv.player.y === lv.exit.y) {
    if (gateOpen(run)) { run.phase = run.levelIndex >= LEVELS.length - 1 ? "won" : "level-done"; return "win"; }
    say(run, `The Sun Gate is sealed — ${KEYS_PER_LEVEL - lv.keysHeld} Ember Key(s) still missing`, now);
    return "locked";
  }
  return "step";
}

export function queueWalkTo(run, target) {
  const lv = run.level;
  lv.queue = findPath(lv.maze, lv.player, target);
  return lv.queue.length;
}

export function showHint(run, now) {
  const lv = run.level;
  const targets = gateOpen(run)
    ? [lv.exit]
    : lv.keys.filter((k) => !k.taken);
  let bestPath = [];
  for (const t of targets) {
    const p = findPath(lv.maze, lv.player, t);
    if (p.length && (!bestPath.length || p.length < bestPath.length)) bestPath = p;
  }
  run.hintPath = bestPath;
  run.hintUntil = now + 4200;
  run.totalSeconds += HINT_COST_SECONDS;
  lv.seconds += HINT_COST_SECONDS;
  say(run, gateOpen(run) ? "Hint: the golden trail leads to the Sun Gate" : "Hint: the golden trail leads to the nearest Ember Key", now);
  return bestPath.length;
}

// Wraiths drift along corridors toward random far cells; a touch costs time.
export function stepWraiths(run, now) {
  const lv = run.level;
  for (const w of lv.wraiths) {
    if (!w.path.length) {
      const target = { x: rngInt(w.rng, lv.maze.cols), y: rngInt(w.rng, lv.maze.rows) };
      w.path = findPath(lv.maze, w, target);
    }
    const next = w.path.shift();
    if (next) { w.x = next.x; w.y = next.y; }
    if (w.x === lv.player.x && w.y === lv.player.y && now > lv.invulnerableUntil && run.phase === "playing") {
      lv.invulnerableUntil = now + 3000;
      run.totalSeconds += WRAITH_PENALTY_SECONDS;
      lv.seconds += WRAITH_PENALTY_SECONDS;
      run.flashUntil = now + 450;
      lv.player.x = lv.start.x; lv.player.y = lv.start.y;
      lv.player.px = lv.start.x; lv.player.py = lv.start.y;
      lv.queue = [];
      revealAround(run, lv.start.x, lv.start.y);
      say(run, `A wraith caught you! +${WRAITH_PENALTY_SECONDS}s — back to the stair`, now);
      return "wraith";
    }
  }
  return null;
}

export function neighboursOf(run, x, y) { return openNeighbours(run.level.maze, x, y); }
export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
