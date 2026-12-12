// Embervault boot and loop: smooth stepping, HUD sync, level flow, best time.
import { LEVELS, KEYS_PER_LEVEL, PLAYER_STEP_MS, WRAITH_STEP_MS } from "./config.js";
import { createRun, startLevel, stepPlayer, stepWraiths, queueWalkTo, showHint, exploredPercent, gateOpen, formatTime } from "./game-state.js";
import { drawMaze } from "./render-maze.js";
import { drawMinimap } from "./render-minimap.js";
import { bindInput, KEY_DIRS } from "./input.js";
import { applyShotScene } from "./shots.js";
import { findPath } from "./pathfinding.js";
import { sfx, toggleSound } from "./audio.js";

const $ = (id) => document.getElementById(id);
const mazeCtx = $("maze").getContext("2d");
const mapCtx = $("minimap").getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 20261212;
let run = createRun(seed);
startLevel(run, 0);
const shot = params.get("shot");
if (shot) applyShotScene(run, shot, performance.now());

const held = [];
let sprinting = false;
window.addEventListener("keydown", (e) => { if (e.code.startsWith("Shift")) sprinting = true; });
window.addEventListener("keyup", (e) => { if (e.code.startsWith("Shift")) sprinting = false; });
let lastStepAt = 0, lastWraithAt = 0, lastTick = performance.now(), bannerShownFor = "";

function bestText() {
  try {
    const best = Number(localStorage.getItem("embervault-best"));
    return best ? `Best full run: ${formatTime(best)}` : "Finish all 3 vaults to set a best time.";
  } catch { return ""; }
}
$("best").textContent = bestText();

function announce(event) {
  if (event && sfx[event]) sfx[event]();
  if (event === "win") sfx.win();
}

function doStep(dx, dy, now) {
  const event = stepPlayer(run, dx, dy, now);
  announce(event === "locked" ? "bump" : event);
  return event;
}

function onAction(action, arg) {
  const now = performance.now();
  if (action === "walk" && run.phase === "playing" && !run.paused) {
    queueWalkTo(run, arg);
  } else if (action === "hint" && run.phase === "playing" && !run.paused) {
    showHint(run, now); sfx.shard();
  } else if (action === "pause" && run.phase === "playing") {
    run.paused = !run.paused;
    $("btn-pause").textContent = run.paused ? "Resume" : "Pause";
  } else if (action === "restart") {
    const keep = { totalSeconds: run.totalSeconds, totalSteps: run.totalSteps, score: run.score };
    startLevel(run, run.levelIndex);
    Object.assign(run, keep);
    run.paused = false; $("btn-pause").textContent = "Pause";
  } else if (action === "confirm") {
    if (!$("banner").hidden) $("banner-button").click();
  }
}
bindInput({ canvas: $("maze"), held, onAction, getRun: () => run });
$("btn-hint").addEventListener("click", () => onAction("hint"));
$("btn-pause").addEventListener("click", () => onAction("pause"));
$("btn-new").addEventListener("click", () => {
  run = createRun((Math.random() * 1e9) | 0);
  startLevel(run, 0);
  bannerShownFor = "";
});
$("btn-sound").addEventListener("click", (e) => {
  e.target.textContent = "Sound: " + (toggleSound() ? "on" : "off");
});
$("banner-button").addEventListener("click", () => {
  $("banner").hidden = true;
  bannerShownFor = "";
  if (run.phase === "level-done") startLevel(run, run.levelIndex + 1);
  else if (run.phase === "won") { run = createRun((Math.random() * 1e9) | 0); startLevel(run, 0); }
});

function showBannerIfNeeded() {
  const key = run.phase + ":" + run.levelIndex + ":" + run.totalSteps;
  if ((run.phase !== "level-done" && run.phase !== "won") || bannerShownFor === key) return;
  bannerShownFor = key;
  const lv = run.level;
  if (run.phase === "level-done") {
    $("banner-title").textContent = "The Sun Gate Opens!";
    $("banner-text").textContent =
      `${lv.spec.name} cleared in ${formatTime(lv.seconds)} with ${lv.steps} steps.\n` +
      `Next: ${LEVELS[run.levelIndex + 1].name} — bigger, darker, more wraiths.`;
    $("banner-button").textContent = "Enter level " + (run.levelIndex + 2);
  } else {
    const timeBonus = Math.max(0, 900 - Math.floor(run.totalSeconds)) * 2;
    $("banner-title").textContent = "You Carry the Sun Out!";
    $("banner-text").textContent =
      `All 3 vaults escaped in ${formatTime(run.totalSeconds)} · ${run.totalSteps} steps · ${run.shardsFound} star shards.\n` +
      `Score ${run.score + timeBonus} (time bonus +${timeBonus}). The lantern keeper wins.`;
    $("banner-button").textContent = "Play a new vault";
    try {
      const best = Number(localStorage.getItem("embervault-best")) || Infinity;
      if (run.totalSeconds < best) localStorage.setItem("embervault-best", String(Math.floor(run.totalSeconds)));
    } catch { /* private mode: best time is a nicety */ }
    $("best").textContent = bestText();
  }
  $("banner").hidden = false;
}

function syncHud(now) {
  const lv = run.level;
  $("hud-time").textContent = formatTime(run.totalSeconds);
  $("hud-steps").textContent = String(run.totalSteps);
  $("hud-keys").innerHTML = "&#128273; " + lv.keysHeld + "/" + KEYS_PER_LEVEL;
  $("hud-level").textContent = (run.levelIndex + 1) + " / " + LEVELS.length;
  $("hud-score").textContent = String(run.score);
  $("map-pct").textContent = exploredPercent(run) + "%";
  $("goal-title").textContent = `Level ${run.levelIndex + 1} · ${lv.spec.name}`;
  document.querySelectorAll(".keyslot").forEach((el, i) => {
    el.classList.toggle("held", i < lv.keysHeld);
  });
  // Lantern compass: bearing and corridor distance to the next objective.
  const targets = gateOpen(run) ? [lv.exit] : lv.keys.filter((k) => !k.taken);
  let nearest = null, nearestPath = Infinity;
  for (const t of targets) {
    const len = findPath(lv.maze, lv.player, t).length;
    if (len < nearestPath) { nearestPath = len; nearest = t; }
  }
  if (nearest) {
    const dx = nearest.x - lv.player.x, dy = nearest.y - lv.player.y;
    const arrow = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? "→" : "←") : (dy >= 0 ? "↓" : "↑");
    $("compass").textContent =
      `Compass ${arrow} ${gateOpen(run) ? "Sun Gate EXIT" : "Ember Key"} · ${nearestPath} corridors`;
  }
  const gate = $("gate-state");
  gate.textContent = gateOpen(run) ? "SUN GATE OPEN" : "SUN GATE LOCKED";
  gate.classList.toggle("open", gateOpen(run));
  const toast = $("toast");
  if (run.toast && now < run.toastUntil) { toast.textContent = run.toast; toast.hidden = false; }
  else toast.hidden = true;
}

function frame(now) {
  const dt = Math.min(100, now - lastTick);
  lastTick = now;
  const lv = run.level;
  if (run.phase === "playing" && !run.paused && !shot) {
    run.totalSeconds += dt / 1000;
    lv.seconds += dt / 1000;
    if (now - lastStepAt >= (sprinting ? PLAYER_STEP_MS * 0.52 : PLAYER_STEP_MS)) {
      let moved = false;
      if (lv.queue.length) {
        const next = lv.queue.shift();
        doStep(next.x - lv.player.x, next.y - lv.player.y, now);
        moved = true;
      } else if (held.length) {
        const [dx, dy] = KEY_DIRS[held[held.length - 1]];
        doStep(dx, dy, now);
        moved = true;
      }
      if (moved) lastStepAt = now;
    }
    if (now - lastWraithAt >= WRAITH_STEP_MS) {
      lastWraithAt = now;
      const event = stepWraiths(run, now);
      if (event) announce(event);
    }
  }
  // Glide sprites toward their cells so movement reads smooth, not teleporting.
  const ease = Math.min(1, dt / 90);
  lv.player.px += (lv.player.x - lv.player.px) * ease;
  lv.player.py += (lv.player.y - lv.player.py) * ease;
  for (const w of lv.wraiths) {
    w.px += (w.x - w.px) * Math.min(1, dt / 300);
    w.py += (w.y - w.py) * Math.min(1, dt / 300);
  }
  drawMaze(mazeCtx, run, now);
  drawMinimap(mapCtx, run, now);
  syncHud(now);
  showBannerIfNeeded();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for automated playtests; harmless in normal play.
window.__embervault = { get run() { return run; }, onAction };
