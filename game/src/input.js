// Keyboard and mouse: arrows/WASD step, clicking a corridor walks the path there.
import { mazeGeometry } from "./render-maze.js";

export const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function bindInput({ canvas, held, onAction, getRun }) {
  window.addEventListener("keydown", (event) => {
    if (KEY_DIRS[event.code]) {
      event.preventDefault();
      if (!held.includes(event.code)) held.push(event.code);
    } else if (event.code === "KeyH") onAction("hint");
    else if (event.code === "KeyP" || event.code === "Escape") onAction("pause");
    else if (event.code === "KeyR") onAction("restart");
    else if (event.code === "Enter" || event.code === "Space") onAction("confirm");
  });
  window.addEventListener("keyup", (event) => {
    const i = held.indexOf(event.code);
    if (i >= 0) held.splice(i, 1);
  });
  canvas.addEventListener("pointerdown", (event) => {
    const run = getRun();
    if (!run || run.phase !== "playing" || run.paused) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((event.clientY - rect.top) / rect.height) * canvas.height;
    const geo = mazeGeometry(canvas, run.level.maze);
    const x = Math.floor((px - geo.ox) / geo.cell);
    const y = Math.floor((py - geo.oy) / geo.cell);
    if (x >= 0 && y >= 0 && x < run.level.maze.cols && y < run.level.maze.rows) {
      onAction("walk", { x, y });
    }
  });
}
