import { progressRules } from "../platform/progress";
import { page } from "../game";
import { read, key, tone, $ } from "../base";
import {
  fresh,
  paddle,
  tick,
  bricks,
  width,
  height,
  barWidth,
  barY,
  radius,
  step,
  type Round,
} from "./rules";
import "./style.css";
const saved = read<Round | null>(key("breakout", "run"), null);
let run = saved ?? fresh(),
  frame = 0,
  previous = 0,
  elapsed = 0,
  finished = false;
const held = new Set<string>();
const ui = page(
  "breakout",
  "拖动挡板或按左右键，点击棋盘发球。",
  "共三条命，击碎一块砖得 10 分。用鼠标、手指或左右键移动挡板。点击棋盘或按空格发球。挡板两侧会让球斜着弹出。清空 40 块砖即可获胜。",
  restart,
  { suspend, resume },
);
ui.board.innerHTML =
  '<canvas width="800" height="880" aria-label="打砖块球场"></canvas><button id="serve">▶ 发球</button>';
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="hud"><span id="lives"></span><span id="bricks"></span></div>',
);
const canvas = $<HTMLCanvasElement>("canvas"),
  ctx = canvas.getContext("2d")!,
  serve = $("#serve");
ctx.scale(2, 2);
const ink = "#242033",
  colors = ["#ff806e", "#ffd74e", "#b298fa", "#ffaccd", "#79e1bf"];
function box(x: number, y: number, w: number, h: number, fill: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffffff88";
  ctx.fillRect(x + 4, y + 3, w - 8, 2);
}
function paint() {
  ctx.clearRect(0, 0, width, height);
  bricks.forEach(({ x, y, w, h }, i) => {
    if (run.remaining[i]) box(x, y, w, h, colors[Math.floor(i / 8)]);
  });
  box(run.bar - barWidth / 2, barY, barWidth, 14, "#fff7df");
  ctx.beginPath();
  ctx.arc(run.x, run.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#ff7260";
  ctx.fill();
  ctx.stroke();
}
function update() {
  $("#lives").textContent =
    "♥ ".repeat(run.lives) + "剩余 " + run.lives + " 次";
  $("#bricks").textContent =
    "砖块 " + run.remaining.filter(Boolean).length + " / 40";
  serve.hidden = run.active || finished;
  serve.textContent = run.lives === 3 ? "▶ 发球" : "▶ 再次发球";
  ui.update(
    run.score,
    finished || !progressRules.breakout.started(run) ? null : run,
    true,
  );
}
function suspend() {
  cancelAnimationFrame(frame);
  frame = 0;
  held.clear();
  if (!finished && progressRules.breakout.started(run)) update();
}
function resume() {
  if (frame || finished || ui.blocked() || (!run.active && !held.size)) return;
  previous = performance.now();
  frame = requestAnimationFrame(animate);
}
function restart() {
  suspend();
  run = fresh();
  finished = false;
  elapsed = 0;
  update();
  paint();
}
function animate(now: number) {
  frame = 0;
  elapsed += Math.min(0.1, Math.max(0, (now - previous) / 1000));
  previous = now;
  while (elapsed >= step) {
    elapsed -= step;
    const direction =
      Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
    if (direction) paddle(run, run.bar + direction * 420 * step);
    const event = tick(run);
    if (!event) continue;
    tone(event === "brick");
    if (event === "bounce") continue;
    finished = event === "win" || event === "loss";
    update();
    if (finished) {
      paint();
      ui.end(
        event === "win" ? "砖块清空啦！" : "游戏结束",
        `击碎 ${run.score / 10} 块砖 · 得分 ${run.score}`,
      );
      return;
    }
    if (event === "miss") {
      elapsed = 0;
      break;
    }
  }
  paint();
  if (run.active || held.size) frame = requestAnimationFrame(animate);
}
function launch() {
  if (ui.blocked() || finished || run.active) return;
  ui.start();
  run.active = true;
  update();
  resume();
}
serve.onclick = launch;
function aim(e: PointerEvent) {
  const r = canvas.getBoundingClientRect();
  paddle(run, ((e.clientX - r.left) * width) / r.width);
  paint();
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  aim(e);
  launch();
};
canvas.onpointermove = (e) => {
  if (
    e.isPrimary &&
    (e.pointerType === "mouse" || canvas.hasPointerCapture(e.pointerId))
  )
    aim(e);
};
window.onkeydown = (e) => {
  if (ui.blocked() || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault();
    launch();
  }
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    held.add(e.key);
    resume();
  }
};
window.onkeyup = (e) => held.delete(e.key);
window.onblur = () => held.clear();
update();
paint();
if (saved && progressRules.breakout.started(run)) ui.resume();
