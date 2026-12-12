// Deterministic screenshot scenes (?shot=cover|hint|gate|win): real game state,
// walked part-way along real paths so the map, keys and counters tell the story.
import { startLevel, revealAround, stepPlayer, showHint, gateOpen } from "./game-state.js";
import { findPath } from "./pathfinding.js";

function walkAlong(run, target, fraction, now) {
  const lv = run.level;
  const path = findPath(lv.maze, lv.player, target);
  const steps = Math.max(0, Math.floor(path.length * fraction));
  for (let i = 0; i < steps; i++) {
    const next = path[i];
    stepPlayer(run, next.x - lv.player.x, next.y - lv.player.y, now);
    if (run.phase !== "playing") break;
  }
  lv.player.px = lv.player.x; lv.player.py = lv.player.y;
}

function collectKeys(run, count, now) {
  for (let i = 0; i < count; i++) {
    const key = run.level.keys.find((k) => !k.taken);
    if (!key) break;
    walkAlong(run, key, 1, now);
  }
}

function settleWraiths(run) {
  for (const w of run.level.wraiths) { w.px = w.x; w.py = w.y; }
}

export function applyShotScene(run, shot, now) {
  if (shot === "cover") {
    startLevel(run, 1);
    collectKeys(run, 2, now);
    walkAlong(run, run.level.exit, 0.45, now);
    run.totalSeconds = 187; run.level.seconds = 96; run.score += 180;
    run.toast = "Ember Key 2 of 3 — one more, then the Sun Gate";
    run.toastUntil = now + 60000;
  } else if (shot === "hint") {
    startLevel(run, 0);
    walkAlong(run, run.level.keys[0], 0.45, now);
    showHint(run, now);
    run.hintUntil = now + 60000;
    run.totalSeconds = 74; run.level.seconds = 74;
    run.toast = "Hint: the golden trail leads to the nearest Ember Key";
    run.toastUntil = now + 60000;
  } else if (shot === "gate") {
    startLevel(run, 2);
    collectKeys(run, 3, now);
    walkAlong(run, run.level.exit, 0.82, now);
    run.totalSeconds = 431; run.level.seconds = 168; run.score += 320;
    run.toast = gateOpen(run) ? "The Sun Gate is OPEN — run for the light!" : "";
    run.toastUntil = now + 60000;
  } else if (shot === "win") {
    startLevel(run, 2);
    collectKeys(run, 3, now);
    walkAlong(run, run.level.exit, 0.55, now);
    run.totalSeconds = 512; run.level.seconds = 201; run.score += 640;
    run.toast = ""; run.toastUntil = 0;
    run.phase = "won";
  } else {
    return false;
  }
  const lv = run.level;
  revealAround(run, lv.player.x, lv.player.y);
  settleWraiths(run);
  return true;
}
