import { hasShortcutModifier } from "../../shared/input/keyboard";
import { $, key, read, tone } from "../../shared/ui/base";
import { modeBar, selectMode } from "../../shared/ui/modes";
import { page } from "../../shared/ui/game";
import {
  advance,
  type Dir,
  directions,
  fresh,
  nextTurn,
  obstacles,
  size,
  type Snake,
  speed,
} from "./rules";
import "./style.css";
const mode = selectMode("snake"),
  walls = obstacles(mode);
const saved = read<Snake | null>(key("snake", "run", mode), null);
let run = saved ?? fresh(),
  queued: Dir | undefined,
  timer: number | undefined,
  playing = !!saved;
const ui = page(
  "snake",
  mode === "wrap"
    ? "穿过边界会从对侧出现，注意避开自己。"
    : walls.length
      ? "避开礁石，吃苹果提速。"
      : "方向键、滑动或点击下方箭头转向。",
  "吃一颗苹果得 10 分，每吃 5 颗提速一次，吃满 40 颗后速度保持不变。不能直接掉头。穿墙模式可以穿过边界，其他模式碰到边界即结束。碰到身体或礁石也会结束，填满棋盘获胜。按空格开始或暂停。",
  reset,
  {
    mode,
    suspend,
    resume: () => {
      if (playing) countdown();
    },
  },
);
const board = ui.board;
modeBar("snake", mode, board);
board.innerHTML =
  '<canvas width="800" height="800" aria-label="20 行 20 列贪吃蛇"></canvas><button id="start">▶ 开始游戏</button><output id="count"></output>';
const start = $<HTMLButtonElement>("#start"),
  count = $("#count");
const ctx = $<HTMLCanvasElement>("canvas").getContext("2d")!;
ctx.scale(2, 2);
const arrows = { Left: "←", Up: "↑", Down: "↓", Right: "→" };
board.insertAdjacentHTML("afterend", '<div class="pad"></div>');
for (const [name, label] of Object.entries(arrows)) {
  const b = document.createElement("button");
  b.textContent = label;
  b.setAttribute("aria-label", "转向 " + label);
  b.onclick = () => turn(name as Dir);
  $(".pad").append(b);
}
function circle(x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function paint() {
  const ink = "#242033";
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = (x + y) % 2 ? "#def6ca" : "#d3f0c0";
      ctx.fillRect(x * 20, y * 20, 20, 20);
    }
  for (const n of walls) {
    const x = (n % size) * 20,
      y = Math.floor(n / size) * 20;
    ctx.fillStyle = ink;
    ctx.fillRect(x + 1, y + 1, 18, 18);
    ctx.fillStyle = "#756c99";
    ctx.fillRect(x + 3, y + 3, 14, 12);
    ctx.fillStyle = "#c4bbdd";
    ctx.fillRect(x + 5, y + 4, 7, 3);
  }
  if (run.food >= 0) {
    const x = (run.food % size) * 20 + 10,
      y = Math.floor(run.food / size) * 20 + 11;
    circle(x, y, 9, ink);
    circle(x, y, 7, "#ff6061");
    circle(x - 3, y - 2, 2, "#fff0c8");
    circle(x + 3, y - 8, 3, "#208855");
  }
  const points = run.body.map((n) => [
    (n % size) * 20 + 10,
    Math.floor(n / size) * 20 + 10,
  ]);
  ctx.lineJoin = ctx.lineCap = "round";
  for (const [w, c] of [
    [18, ink],
    [13, "#86d83c"],
  ] as const) {
    ctx.beginPath();
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    points.forEach(([x, y], i) => {
      const prev = points[i - 1];
      if (!prev || Math.abs(x - prev[0]) + Math.abs(y - prev[1]) > 20)
        ctx.moveTo(x, y);
      ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  for (const [x, y] of points.slice(1)) circle(x, y, 2.6, "#c1fb64");
  const [x, y] = points[0];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(({ Up: -1, Right: 0, Left: 2, Down: 1 }[run.dir] * Math.PI) / 2);
  circle(0, 0, 10, ink);
  circle(0, 0, 8, "#a0ee43");
  for (const dy of [-5, 5]) {
    circle(4, dy, 4, ink);
    circle(4, dy, 3, "white");
    circle(5, dy, 1.7, ink);
  }
  ctx.restore();
}
function score() {
  return (run.body.length - 4) * 10;
}
function persist() {
  ui.update(score(), playing ? run : null, true);
}
function suspend() {
  clearTimeout(timer);
  queued = undefined;
  count.textContent = "";
  if (playing) persist();
}
function reset() {
  playing = false;
  suspend();
  run = fresh();
  start.hidden = false;
  paint();
  persist();
}
function step() {
  const result = advance(run, queued ?? run.dir, mode);
  queued = undefined;
  paint();
  if (result === "loss" || result === "win") {
    playing = false;
    persist();
    tone(result === "win");
    ui.end(
      result === "win" ? "填满棋盘啦！" : "游戏结束",
      `得分 ${score()} · 吃到了 ${score() / 10} 颗苹果`,
    );
    return;
  }
  if (result === "eat") {
    persist();
    tone(true);
  }
  timer = window.setTimeout(step, speed(run.body.length, mode));
}
function countdown() {
  clearTimeout(timer);
  start.hidden = true;
  let n = 3;
  function beep() {
    if (n === 0) {
      count.textContent = "";
      timer = window.setTimeout(step, speed(run.body.length, mode));
      return;
    }
    count.textContent = String(n--);
    timer = window.setTimeout(beep, 550);
  }
  beep();
}
function begin() {
  ui.start();
  playing = true;
  persist();
  countdown();
}
start.onclick = begin;
function turn(d: Dir) {
  if (ui.blocked()) return;
  if (!playing) begin();
  queued = nextTurn(run.dir, queued, d);
}
window.onkeydown = (e) => {
  if (
    e.target instanceof HTMLSelectElement ||
    ui.blocked() ||
    hasShortcutModifier(e)
  )
    return;
  if (
    e.code === "Space" &&
    !e.repeat &&
    !(e.target instanceof HTMLButtonElement)
  ) {
    e.preventDefault();
    if (playing) ui.pause();
    else begin();
    return;
  }
  const d = e.key.slice(5);
  if (e.key.startsWith("Arrow") && Object.hasOwn(directions, d)) {
    e.preventDefault();
    if (!e.repeat) turn(d as Dir);
  }
};
let origin: PointerEvent | undefined;
board.onpointerdown = (e) => {
  if (e.target !== start && e.isPrimary) {
    origin = e;
    board.setPointerCapture(e.pointerId);
  }
};
board.onpointermove = (e) => {
  if (!origin || origin.pointerId !== e.pointerId) return;
  const dx = e.clientX - origin.clientX,
    dy = e.clientY - origin.clientY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
  turn(
    Math.abs(dx) > Math.abs(dy)
      ? dx > 0
        ? "Right"
        : "Left"
      : dy > 0
        ? "Down"
        : "Up",
  );
  origin = e;
};
board.onpointerup = board.onpointercancel = () => {
  origin = undefined;
};
paint();
if (saved) {
  start.hidden = true;
  persist();
  ui.resume();
}
