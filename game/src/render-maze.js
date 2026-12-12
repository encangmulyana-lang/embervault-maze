// Drawing the vault: stone walls, lantern light, keys, wraiths and the Sun Gate.
import { cellKey } from "./maze-generator.js";
import { gateOpen } from "./game-state.js";
import { cellHash } from "./random.js";

export function mazeGeometry(canvas, maze) {
  const pad = 26;
  const cell = Math.min((canvas.width - pad * 2) / maze.cols, (canvas.height - pad * 2) / maze.rows);
  return {
    cell, pad,
    ox: (canvas.width - cell * maze.cols) / 2,
    oy: (canvas.height - cell * maze.rows) / 2,
  };
}
export function cellCenter(geo, x, y) {
  return { cx: geo.ox + (x + 0.5) * geo.cell, cy: geo.oy + (y + 0.5) * geo.cell };
}

function drawFloor(ctx, run, geo) {
  const { maze, spec, explored } = run.level;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const seen = explored.has(cellKey(x, y));
      ctx.fillStyle = (x + y) % 2 ? spec.floor : spec.floorAlt;
      ctx.globalAlpha = seen ? 1 : 0.55;
      ctx.fillRect(geo.ox + x * geo.cell, geo.oy + y * geo.cell, geo.cell + 1, geo.cell + 1);
      if (seen && cellHash(x, y, 7) > 0.72) {
        ctx.fillStyle = spec.moss; ctx.globalAlpha = 0.5;
        const px = geo.ox + (x + 0.2 + cellHash(x, y, 8) * 0.6) * geo.cell;
        const py = geo.oy + (y + 0.2 + cellHash(x, y, 9) * 0.6) * geo.cell;
        ctx.beginPath(); ctx.arc(px, py, geo.cell * 0.09, 0, 7); ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawTrailAndHint(ctx, run, geo, now) {
  const lv = run.level;
  ctx.fillStyle = "#ffe66d";
  lv.trail.forEach((k, i) => {
    if (i % 2) return;
    const [x, y] = k.split(",").map(Number);
    const { cx, cy } = cellCenter(geo, x, y);
    ctx.globalAlpha = 0.16 + 0.3 * (i / Math.max(1, lv.trail.length));
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, geo.cell * 0.09), 0, 7); ctx.fill();
  });
  ctx.globalAlpha = 1;
  if (run.hintPath.length && now < run.hintUntil) {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = Math.max(3, geo.cell * 0.16);
    ctx.lineCap = "round"; ctx.setLineDash([geo.cell * 0.34, geo.cell * 0.24]);
    ctx.shadowColor = "#fb8500"; ctx.shadowBlur = 12;
    ctx.beginPath();
    const start = cellCenter(geo, lv.player.px, lv.player.py);
    ctx.moveTo(start.cx, start.cy);
    for (const p of run.hintPath) { const c = cellCenter(geo, p.x, p.y); ctx.lineTo(c.cx, c.cy); }
    ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;
  }
}

function drawWalls(ctx, run, geo) {
  const { maze, spec, explored } = run.level;
  const t = Math.max(4, geo.cell * 0.20);
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const cell = maze.cells[y][x];
      const seen = explored.has(cellKey(x, y));
      const left = geo.ox + x * geo.cell, top = geo.oy + y * geo.cell;
      const segs = [];
      if (cell.walls.n) segs.push([left, top, geo.cell, t]);
      if (cell.walls.s) segs.push([left, top + geo.cell - t, geo.cell, t]);
      if (cell.walls.w) segs.push([left, top, t, geo.cell]);
      if (cell.walls.e) segs.push([left + geo.cell - t, top, t, geo.cell]);
      for (const [sx, sy, sw, sh] of segs) {
        ctx.globalAlpha = seen ? 1 : 0.62;
        ctx.fillStyle = spec.stone;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = spec.stoneTop;
        if (sw > sh) ctx.fillRect(sx, sy, sw, Math.max(2, t * 0.42));
        else ctx.fillRect(sx, sy, Math.max(2, t * 0.42), sh);
        if (cellHash(x, y, sx > left ? 3 : 4) > 0.8) {
          ctx.fillStyle = spec.moss; ctx.globalAlpha = seen ? 0.75 : 0.4;
          ctx.fillRect(sx + sw * 0.3, sy + sh * 0.3, Math.max(2, sw * 0.24), Math.max(2, sh * 0.24));
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}

function drawGate(ctx, run, geo, now) {
  const lv = run.level;
  const { cx, cy } = cellCenter(geo, lv.exit.x, lv.exit.y);
  const s = geo.cell;
  const open = gateOpen(run);
  const pulse = 0.75 + 0.25 * Math.sin(now / 280);
  const beam = ctx.createLinearGradient(cx, cy - s * 2.4, cx, cy);
  beam.addColorStop(0, "rgba(255,209,102,0)");
  beam.addColorStop(1, `rgba(255,183,3,${0.30 * pulse})`);
  ctx.fillStyle = beam;
  ctx.fillRect(cx - s * 0.34, cy - s * 2.4, s * 0.68, s * 2.4);
  ctx.shadowColor = "#ffb703"; ctx.shadowBlur = 20 * pulse;
  ctx.fillStyle = open ? "#ffd166" : "#b08968";
  ctx.fillRect(cx - s * 0.40, cy - s * 0.44, s * 0.16, s * 0.88);
  ctx.fillRect(cx + s * 0.24, cy - s * 0.44, s * 0.16, s * 0.88);
  ctx.beginPath(); ctx.arc(cx, cy - s * 0.30, s * 0.40, Math.PI, 0); ctx.lineTo(cx + s * 0.40, cy - s * 0.30);
  ctx.lineWidth = s * 0.16; ctx.strokeStyle = open ? "#ffd166" : "#b08968"; ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = open ? "#fff3b0" : "#3a2a18";
  ctx.beginPath(); ctx.arc(cx, cy + s * 0.02, s * 0.24, 0, 7); ctx.fill();
  if (!open) {
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.arc(cx, cy - s * 0.02, s * 0.09, 0, 7); ctx.fill();
    ctx.fillRect(cx - s * 0.035, cy + s * 0.02, s * 0.07, s * 0.16);
  }
  ctx.font = `800 ${Math.max(11, s * 0.34)}px Verdana, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineWidth = 4; ctx.strokeStyle = "#1d1204";
  const label = open ? "EXIT — OPEN" : "EXIT";
  const ly = Math.max(18, cy - s * 0.78);
  const lx = Math.min(ctx.canvas.width - 78, Math.max(78, cx));
  ctx.strokeText(label, lx, ly);
  ctx.fillStyle = "#ffd166"; ctx.fillText(label, lx, ly);
}

function drawKey(ctx, x, y, s, now) {
  const bob = Math.sin(now / 320 + x) * s * 0.05;
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(-0.6);
  ctx.shadowColor = "#fb8500"; ctx.shadowBlur = 14;
  ctx.strokeStyle = "#ffb703"; ctx.lineWidth = s * 0.11; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(-s * 0.16, 0, s * 0.17, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.34, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.24, 0); ctx.lineTo(s * 0.24, s * 0.15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.36, 0); ctx.lineTo(s * 0.36, s * 0.19); ctx.stroke();
  ctx.restore();
}

function drawShard(ctx, x, y, s, now) {
  const tw = 0.8 + 0.2 * Math.sin(now / 240 + x * 3 + y);
  ctx.save(); ctx.translate(x, y); ctx.scale(tw, tw);
  ctx.shadowColor = "#4cc9f0"; ctx.shadowBlur = 10;
  ctx.fillStyle = "#90e0ef";
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.20); ctx.lineTo(s * 0.13, 0); ctx.lineTo(0, s * 0.20); ctx.lineTo(-s * 0.13, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawWraith(ctx, x, y, s, now) {
  const bob = Math.sin(now / 260 + x * 2) * s * 0.06;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.shadowColor = "#9d4edd"; ctx.shadowBlur = 16;
  ctx.fillStyle = "rgba(157,78,221,0.88)";
  ctx.beginPath();
  ctx.arc(0, -s * 0.08, s * 0.30, Math.PI, 0);
  ctx.lineTo(s * 0.30, s * 0.30);
  for (let i = 0; i < 4; i++) ctx.lineTo(s * (0.15 - i * 0.15), s * (i % 2 ? 0.18 : 0.34));
  ctx.lineTo(-s * 0.30, s * 0.30);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#f3e8ff";
  ctx.beginPath(); ctx.arc(-s * 0.11, -s * 0.12, s * 0.055, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.11, -s * 0.12, s * 0.055, 0, 7); ctx.fill();
  ctx.fillStyle = "#2a0a4a";
  ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.07, s * 0.11, 0, 0, 7); ctx.fill();
  ctx.restore();
}

function drawLanternKeeper(ctx, run, geo, now) {
  const p = run.level.player;
  const { cx, cy } = cellCenter(geo, p.px, p.py);
  const s = geo.cell;
  const glow = ctx.createRadialGradient(cx, cy, s * 0.2, cx, cy, s * 3.4);
  glow.addColorStop(0, "rgba(255,214,120,0.34)");
  glow.addColorStop(0.55, "rgba(251,133,0,0.13)");
  glow.addColorStop(1, "rgba(251,133,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy, s * 3.4, 0, 7); ctx.fill();
  const blink = now < run.level.invulnerableUntil && Math.floor(now / 140) % 2 === 0;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(p.facing, 1);
  ctx.globalAlpha = blink ? 0.45 : 1;
  ctx.fillStyle = "#14532d";
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, s * 0.38); ctx.quadraticCurveTo(-s * 0.30, -s * 0.10, 0, -s * 0.34);
  ctx.quadraticCurveTo(s * 0.30, -s * 0.10, s * 0.24, s * 0.38);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2cc8f";
  ctx.beginPath(); ctx.arc(0, -s * 0.13, s * 0.17, 0, 7); ctx.fill();
  ctx.fillStyle = "#1b4332";
  ctx.beginPath(); ctx.arc(0, -s * 0.20, s * 0.20, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#22223b";
  ctx.beginPath(); ctx.arc(s * 0.06, -s * 0.13, s * 0.035, 0, 7); ctx.fill();
  const swing = Math.sin(now / 220) * s * 0.04;
  ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = Math.max(2, s * 0.06); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(s * 0.16, s * 0.02); ctx.lineTo(s * 0.36, s * 0.16 + swing); ctx.stroke();
  ctx.shadowColor = "#ffb703"; ctx.shadowBlur = 18;
  ctx.fillStyle = "#ffe66d";
  ctx.fillRect(s * 0.28, s * 0.14 + swing, s * 0.17, s * 0.22);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#7f4f24"; ctx.lineWidth = Math.max(1.5, s * 0.04);
  ctx.strokeRect(s * 0.28, s * 0.14 + swing, s * 0.17, s * 0.22);
  ctx.restore();
}

export function drawMaze(ctx, run, now) {
  const geo = mazeGeometry(ctx.canvas, run.level.maze);
  const lv = run.level;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const bg = ctx.createRadialGradient(450, 280, 80, 450, 300, 640);
  bg.addColorStop(0, "#241b3d"); bg.addColorStop(1, "#100c1c");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  drawFloor(ctx, run, geo);
  drawTrailAndHint(ctx, run, geo, now);
  drawGate(ctx, run, geo, now);
  for (const shard of lv.shards) {
    if (shard.taken) continue;
    const c = cellCenter(geo, shard.x, shard.y);
    drawShard(ctx, c.cx, c.cy, geo.cell, now);
  }
  for (const key of lv.keys) {
    if (key.taken) continue;
    const c = cellCenter(geo, key.x, key.y);
    drawKey(ctx, c.cx, c.cy, geo.cell, now);
  }
  drawWalls(ctx, run, geo);
  const startC = cellCenter(geo, lv.start.x, lv.start.y);
  ctx.font = `800 ${Math.max(10, geo.cell * 0.30)}px Verdana, sans-serif`;
  ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "#1d1204";
  ctx.strokeText("START", startC.cx, startC.cy + geo.cell * 0.62);
  ctx.fillStyle = "#95d5b2"; ctx.fillText("START", startC.cx, startC.cy + geo.cell * 0.62);
  for (const w of lv.wraiths) {
    const c = cellCenter(geo, w.px, w.py);
    drawWraith(ctx, c.cx, c.cy, geo.cell, now);
  }
  drawLanternKeeper(ctx, run, geo, now);
  if (now < run.flashUntil) {
    ctx.fillStyle = "rgba(157,78,221,0.30)";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  if (run.paused) {
    ctx.fillStyle = "rgba(10,8,18,0.66)"; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.font = "800 56px Verdana, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "#ffd166"; ctx.fillText("PAUSED", 450, 292);
    ctx.font = "600 20px Verdana, sans-serif"; ctx.fillStyle = "#f4ead2";
    ctx.fillText("Press P or the Pause button to keep exploring", 450, 330);
  }
  return geo;
}
