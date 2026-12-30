import { hasShortcutModifier } from "../../shared/input/keyboard";
import { modeBar, selectMode, stagePicker } from "../../shared/ui/modes";
import { bonus, stages } from "./stages";
import { progressRules } from "../../platform/storage/progress";
import { page } from "../../shared/ui/game";
import { $, key, read, tone } from "../../shared/ui/base";
import {
  barY,
  bricks,
  fresh,
  height,
  paddle,
  radius,
  type Round,
  span,
  step,
  tick,
  width,
} from "./rules";
import { speedControl, training, trainingBar } from "../../shared/ui/training";
import "./style.css";
const mode = selectMode("breakout", training),
  campaign = mode === "stages";
const cleared = () => read(key("breakout", "best", mode), 0);
const saved = training
  ? null
  : read<Round | null>(key("breakout", "run", mode), null);
let level = campaign
  ? (saved?.stage?.level ?? Math.min(cleared(), stages.length - 1))
  : -1;
let run = saved ?? fresh(level),
  frame = 0,
  previous = 0,
  elapsed = 0,
  finished = false;
const held = new Set<string>();
const ui = page(
  "breakout",
  "拖动挡板或按左右键，点击棋盘发球。",
  campaign
    ? "每关三次发球机会，清空砖块即可解锁下一关。双框砖要击中两次。打碎标有「宽」或「慢」的砖会立即加长挡板或减慢球速，持续 10 秒，丢球后重置。切换关卡会替换本局进度。"
    : "共三条命，击碎一块砖得 10 分。用鼠标、手指或左右键移动挡板。点击棋盘或按空格发球。挡板两侧会让球斜着弹出。清空 40 块砖即可获胜。",
  restart,
  { mode, suspend, resume, practice: training },
);
modeBar("breakout", mode, ui.board, undefined, training);
trainingBar(ui.board, "控球训练", mode);
const speed = speedControl();
const syncPicker = campaign
  ? stagePicker(
      ui,
      stages.length,
      () => progressRules.breakout.started(run),
      (next) => {
        level = next;
      },
    )
  : null;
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
    if (!run.remaining[i]) return;
    box(x, y, w, h, colors[Math.floor(i / 8)]);
    if (run.stage) {
      if (run.stage.armor[i]) ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
      const item = bonus(i);
      if (item) {
        ctx.fillStyle = ink;
        ctx.textAlign = "center";
        ctx.font = "bold 14px sans-serif";
        ctx.fillText(item === "wide" ? "宽" : "慢", x + w / 2, y + 14);
      }
    }
  });
  box(
    run.bar - span(run) / 2,
    barY,
    span(run),
    14,
    run.stage?.wide ? "#7bffba" : "#fff7df",
  );
  if (run.stage) {
    const { wide, slow } = run.stage;
    const label =
      [
        wide ? "加长 " + Math.ceil(wide / 120) + "s" : "",
        slow ? "减速 " + Math.ceil(slow / 120) + "s" : "",
      ]
        .filter(Boolean)
        .join(" · ") || "双框砖需打两次，击碎「宽」「慢」砖触发道具。";
    if ($("#tip").textContent !== label) $("#tip").textContent = label;
  }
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
    "砖块 " +
    run.remaining.filter(Boolean).length +
    " / " +
    (campaign ? stages[run.stage!.level].filter(Boolean).length : 40);
  syncPicker?.(level, training ? stages.length : cleared());
  serve.hidden = run.active || finished;
  serve.textContent = run.lives === 3 ? "▶ 发球" : "▶ 再次发球";
  ui.update(
    run.score,
    finished || !progressRules.breakout.started(run) ? null : run,
    !campaign || (finished && !run.remaining.some(Boolean)),
    campaign ? level + 1 : run.score,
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
  run = fresh(level);
  finished = false;
  elapsed = 0;
  update();
  paint();
}
function animate(now: number) {
  frame = 0;
  elapsed += speed() * Math.min(0.1, Math.max(0, (now - previous) / 1000));
  previous = now;
  while (elapsed >= step) {
    elapsed -= step;
    const direction =
      Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
    if (direction) paddle(run, run.bar + direction * 420 * step);
    const event = tick(run);
    if (!event) continue;
    if (event === "brick" || event === "crack") tone("hit");
    else if (event === "bounce") tone("place");
    else tone(event);
    if (event === "bounce") continue;
    finished = event === "win" || event === "loss";
    update();
    if (finished) {
      paint();
      if (campaign && event === "win" && level < stages.length - 1) {
        ui.finish();
        ui.ask("第 " + (level + 1) + " 关通过！", "得分 " + run.score, {
          下一关: () => {
            level++;
            ui.restart();
          },
          再玩本关: ui.restart,
          返回大厅: () =>
            location.assign($<HTMLAnchorElement>(".homeLink").href),
        });
        return;
      }
      ui.end(
        event === "win"
          ? campaign
            ? "全部通关！"
            : "砖块清空啦！"
          : "游戏结束",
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
  if (
    e.target instanceof HTMLSelectElement ||
    ui.blocked() ||
    hasShortcutModifier(e)
  )
    return;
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
