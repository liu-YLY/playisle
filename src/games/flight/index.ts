import { hasShortcutModifier } from "../../shared/input/keyboard";
import { page } from "../../shared/ui/game";
import { $, key, read, tone } from "../../shared/ui/base";
import { type Checkpoint, fresh, sortie, step, tick } from "./rules";
import { draw } from "./render";
import { speedControl, training, trainingBar } from "../../shared/ui/training";
import "./style.css";
const saved = training
  ? null
  : read<Checkpoint | null>(key("flight", "run"), null);
let checkpoint = saved ?? fresh(),
  s = sortie(checkpoint),
  running = !!saved,
  frame = 0,
  previous = 0,
  elapsed = 0,
  countdown = 0;
let pointer: number | undefined;
const keys = new Set<string>();
const ui = page(
  "flight",
  "拖动或用方向键飞行，自动开火。蓝盾挡一次，火力持续 8 秒。",
  "避开敌机和红色子弹，完成 5 波巡航并击败首领。击落敌机得 100 分，首领得 1000 分。黄机自动开火，触屏可在飞机下方拖动。暂停保留现场，离开后从本波起点续玩。",
  restart,
  { suspend, resume, practice: training },
);
trainingBar(ui.board, "分波训练");
const speed = speedControl();
let waveStart = 1;
if (training) {
  const picker = document.createElement("select");
  picker.setAttribute("aria-label", "练习波次");
  for (let i = 1; i <= 5; i++)
    picker.add(new Option("第 " + i + " 波", String(i)));
  picker.onchange = () => {
    waveStart = Number(picker.value);
    picker.blur();
    ui.restart();
  };
  $(".trainingTools").append(picker);
}
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="radar"><b id="wave"></b><b id="gear"></b><b id="life"></b></div>',
);
ui.board.innerHTML =
  '<canvas width="720" height="1000" aria-label="飞行区域"></canvas><button id="fly">▶ 起飞</button><strong id="count" hidden></strong>';
const canvas = $<HTMLCanvasElement>("canvas"),
  ctx = canvas.getContext("2d")!,
  btn = $("#fly"),
  count = $("#count");
ctx.scale(2, 2);
const wave = $("#wave"),
  gear = $("#gear"),
  lifeLabel = $("#life"),
  score = $("#score");
function setLabel(el: HTMLElement, text: string) {
  if (el.textContent !== text) el.textContent = text;
}
function paint() {
  draw(ctx, s);
  setLabel(wave, "第 " + s.wave + " / 5 波");
  setLabel(
    gear,
    (s.shield ? "护盾 " : "") +
      (s.power
        ? "火力 " + Math.ceil(s.power / 60) + "s"
        : s.time >= 1440 && s.wave === 5
          ? "首领战"
          : ""),
  );
  setLabel(lifeLabel, "♥ ".repeat(s.lives));
  setLabel(score, String(s.score));
  if (btn.hidden !== (running || s.done)) btn.hidden = running || s.done;
  const hideCount = countdown <= 0;
  if (count.hidden !== hideCount) count.hidden = hideCount;
  if (countdown > 0) setLabel(count, String(Math.ceil(countdown)));
}
function suspend() {
  cancelAnimationFrame(frame);
  frame = 0;
  keys.clear();
  pointer = undefined;
}
function resume() {
  if (running && !frame && !ui.blocked()) {
    previous = performance.now();
    countdown = 3;
    paint();
    frame = requestAnimationFrame(loop);
  }
}
function restart() {
  suspend();
  running = false;
  countdown = elapsed = 0;
  checkpoint = { ...fresh(), wave: waveStart };
  s = sortie(checkpoint);
  ui.update(0, null, false);
  paint();
}
function launch() {
  if (running || ui.blocked() || s.done) return;
  running = true;
  ui.start();
  ui.update(s.score, checkpoint, false);
  previous = performance.now();
  frame = requestAnimationFrame(loop);
  paint();
}
function loop(now: number) {
  const delta = Math.min(0.1, Math.max(0, (now - previous) / 1000));
  previous = now;
  if (countdown > 0) countdown -= delta;
  else elapsed += delta * speed();
  while (elapsed >= step) {
    elapsed -= step;
    const old = s.score,
      life = s.lives;
    const event = tick(
      s,
      +keys.has("ArrowRight") - +keys.has("ArrowLeft"),
      +keys.has("ArrowDown") - +keys.has("ArrowUp"),
    );
    if (event === "next") {
      tone("win");
      checkpoint = { wave: s.wave + 1, lives: s.lives, score: s.score };
      s = sortie(checkpoint);
      ui.update(s.score, checkpoint, false);
    } else if (event) {
      tone(event);
      running = false;
      frame = 0;
      ui.update(s.score, null, true);
      paint();
      ui.end(
        event === "win" ? "海岛巡航成功！" : "返航休整",
        `第 ${s.wave} 波 · 得分 ${s.score}`,
      );
      return;
    } else if (life !== s.lives) tone("miss");
    else if (old !== s.score) tone("hit");
  }
  paint();
  frame = requestAnimationFrame(loop);
}
btn.onclick = launch;
function steer(e: PointerEvent) {
  const r = canvas.getBoundingClientRect();
  s.x = Math.max(20, Math.min(340, ((e.clientX - r.left) * 360) / r.width));
  s.y = Math.max(
    52,
    Math.min(
      449,
      ((e.clientY - r.top) * 500) / r.height -
        (e.pointerType === "touch" ? 48 : 0),
    ),
  );
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || ui.blocked()) return;
  launch();
  pointer = e.pointerId;
  canvas.setPointerCapture(pointer);
  steer(e);
};
canvas.onpointermove = (e) => {
  if (running && (e.pointerId === pointer || e.pointerType === "mouse"))
    steer(e);
};
canvas.onpointerup = canvas.onpointercancel = (e) => {
  if (e.pointerId === pointer) pointer = undefined;
};
window.onkeydown = (e) => {
  if (
    e.target instanceof HTMLSelectElement ||
    ui.blocked() ||
    hasShortcutModifier(e)
  )
    return;
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    keys.add(e.key);
    launch();
  }
  if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault();
    launch();
  }
};
window.onkeyup = (e) => keys.delete(e.key);
window.onblur = () => keys.clear();
paint();
if (saved) ui.resume();
