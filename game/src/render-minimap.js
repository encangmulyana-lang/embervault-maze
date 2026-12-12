// The filling map: only corridors the lantern has reached are drawn bright.
import { cellKey } from "./maze-generator.js";
import { gateOpen } from "./game-state.js";

export function drawMinimap(ctx, run, now) {
  const lv = run.level;
  const { maze, explored } = lv;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#0d0a17"; ctx.fillRect(0, 0, W, H);
  const cell = Math.min((W - 16) / maze.cols, (H - 16) / maze.rows);
  const ox = (W - cell * maze.cols) / 2, oy = (H - cell * maze.rows) / 2;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const seen = explored.has(cellKey(x, y));
      ctx.fillStyle = seen ? "#8a744a" : "#1e1830";
      ctx.fillRect(ox + x * cell, oy + y * cell, cell - 0.6, cell - 0.6);
      if (seen) {
        ctx.fillStyle = "#e9d8a6";
        ctx.fillRect(ox + x * cell + cell * 0.22, oy + y * cell + cell * 0.22, cell * 0.56, cell * 0.56);
      }
    }
  }
  const dot = (x, y, color, r) => {
    ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 7;
    ctx.beginPath(); ctx.arc(ox + (x + 0.5) * cell, oy + (y + 0.5) * cell, r, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  };
  for (const key of lv.keys) if (!key.taken) dot(key.x, key.y, "#fb8500", Math.max(3, cell * 0.34));
  for (const w of lv.wraiths) {
    if (explored.has(cellKey(w.x, w.y))) dot(w.x, w.y, "#c77dff", Math.max(3, cell * 0.32));
  }
  // The Sun Gate beacon is always marked: the way out is worth finding.
  const gx = ox + (lv.exit.x + 0.5) * cell, gy = oy + (lv.exit.y + 0.5) * cell;
  ctx.fillStyle = gateOpen(run) ? "#95d5b2" : "#ffd166";
  ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 10;
  const r = Math.max(5, cell * 0.52) * (1 + 0.12 * Math.sin(now / 300));
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    const px = gx + Math.cos(a) * rr, py = gy + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  dot(lv.player.x, lv.player.y, "#ffe66d", Math.max(3.5, cell * 0.38));
  ctx.strokeStyle = "#1d1204"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(ox + (lv.player.x + 0.5) * cell, oy + (lv.player.y + 0.5) * cell, Math.max(3.5, cell * 0.38), 0, 7); ctx.stroke();
}
