import { $, key, read, tone } from "../base";
import { page } from "../game";
import { stopwatch } from "../clock";
import { modeBar, selectMode } from "../modes";
import { formatTime } from "../catalog";
import {
  sizes,
  fresh,
  findPair,
  route,
  ensureMove,
  type Run,
  type Pair,
} from "./rules";
import { icon, icons } from "../islands";
import "./style.css";

const id = "linkup",
  mode = selectMode(id);
const { cols, rows } = sizes[mode];
const saved = read<Run | null>(key(id, "run", mode), null);
let run = saved ?? fresh(mode),
  selected = -1,
  finished = false,
  started = !!saved;
let timer: number | undefined;
const ui = page(
  id,
  "",
  "选择两块相同的图案，连线只能横竖走，最多转弯两次，允许从外围绕行。再点一次取消选择。没有可消除的图案时自动重排。首次选牌开始计时，提示只标出一对，使用后本局不计最快纪录。",
  restart,
  {
    mode,
    suspend() {
      if (finished) return;
      clock.stop();
      clearEffects();
      if (started) save();
    },
    resume() {
      if (started && !finished) clock.start();
    },
  },
);
const clock = stopwatch($("#score"));
modeBar(id, mode, ui.board);
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="linkBar"><strong id="left"></strong><span id="badge"></span><button id="hint">提示</button></div>',
);
ui.board.classList.toggle("tall", rows > cols);
ui.board.style.setProperty("--cols", String(cols));
ui.board.style.setProperty("--rows", String(rows));
ui.board.innerHTML = `<div class="tiles"></div><svg class="route" aria-hidden="true" viewBox="0 0 ${cols + 1} ${rows + 1}" preserveAspectRatio="none"></svg>`;
const path = $(".route"),
  tiles = $(".tiles");
const buttons = run.cells.map((_, i) => {
  const b = document.createElement("button");
  b.onclick = () => pick(i);
  tiles.append(b);
  return b;
});
function paint() {
  const count = run.cells.filter(Boolean).length / 2;
  $("#left").textContent = "剩余 " + count + " 对";
  $("#badge").textContent = run.assisted ? "已用提示 · 不计纪录" : "独立挑战";
  buttons.forEach((b, i) => {
    const kind = run.cells[i];
    if (b.dataset.kind !== String(kind)) {
      b.dataset.kind = String(kind);
      b.disabled = !kind;
      b.innerHTML = kind ? icon(kind) : "";
      b.setAttribute(
        "aria-label",
        `第 ${Math.floor(i / cols) + 1} 行第 ${(i % cols) + 1} 列，${kind ? icons[kind - 1][0] : "已消除"}`,
      );
    }
    b.setAttribute("aria-pressed", String(selected === i));
  });
}
function tip(text = "相同图案两两相连，最多转弯两次。") {
  $("#tip").textContent = text;
}
function clearEffects() {
  clearTimeout(timer);
  timer = undefined;
  path.replaceChildren();
  for (const b of buttons) b.classList.remove("suggest", "pop");
  selected = -1;
  paint();
  tip();
}
function restart() {
  started = finished = false;
  run = fresh(mode);
  clock.reset();
  clearEffects();
  ui.update(0, null, false);
}
function save() {
  run.ms = clock.time();
  ui.update(Math.floor(run.ms / 1000), run, false);
}
function begin() {
  if (started) return;
  started = true;
  ui.start();
  clock.start();
  save();
}
function draw(pair: Pair, hint: boolean) {
  for (const index of [pair.a, pair.b])
    buttons[index].classList.add(hint ? "suggest" : "pop");
  const pos = (n: number, max: number) =>
    n < 0 ? 0.21 : n >= max ? max + 0.79 : n + 1;
  const points = pair.path
    .map(([x, y]) => pos(x, cols) + "," + pos(y, rows))
    .join(" ");
  path.innerHTML = `<polyline points="${points}"/><polyline points="${points}"/>`;
}
function pick(i: number) {
  if (ui.blocked() || timer !== undefined || finished || !run.cells[i]) return;
  begin();
  const a = selected;
  clearEffects();
  if (a === i) return;
  const line = a < 0 ? null : route(run.cells, cols, a, i);
  if (!line) {
    selected = i;
    paint();
    if (a >= 0)
      tip(
        run.cells[a] === run.cells[i]
          ? "这条路走不通，试试另一块。"
          : "已改选" + icons[run.cells[i] - 1][0] + "，找一块相同的图案。",
      );
    else tip("已选" + icons[run.cells[i] - 1][0] + "，再点一次可取消。");
    return;
  }
  draw({ a, b: i, path: line }, false);
  run.cells[a] = run.cells[i] = 0;
  finished = !run.cells.some(Boolean);
  tone(true);
  if (finished) {
    clock.stop();
    const seconds = Math.max(1, Math.ceil(clock.time() / 1000));
    ui.update(seconds, null, !run.assisted);
    $("#left").textContent = "剩余 0 对";
    ui.end(
      "全部连上了！",
      `用时 ${formatTime(seconds)} · ${run.assisted ? "使用了提示，本局不计纪录" : "独立完成"}`,
    );
    return;
  }
  const shuffled = ensureMove(run.cells, cols);
  save();
  timer = window.setTimeout(() => {
    clearEffects();
    if (shuffled) tip("没有可连的图案，已自动重排剩余图块。");
  }, 245);
}
$("#hint").onclick = () => {
  if (ui.blocked() || timer !== undefined || finished) return;
  begin();
  clearEffects();
  run.assisted = true;
  save();
  paint();
  draw(findPair(run.cells, cols)!, true);
  tip("试试高亮的这一对，提示不会自动消除。");
};
clock.reset(run.ms);
paint();
tip();
if (saved) ui.resume();
