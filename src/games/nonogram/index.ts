import { $, key, read, tone, write } from "../../shared/ui/base";
import { page } from "../../shared/ui/game";
import { modeBar, selectMode } from "../../shared/ui/modes";
import { formatTime } from "../../platform/catalog";
import { stopwatch } from "../../shared/clock";
import { dateKey } from "../../platform/statistics";
import {
  completeDaily,
  dailySeed,
  refreshAtMidnight,
} from "../../platform/daily";
import {
  bank,
  clues,
  dailyPuzzle,
  feasible,
  fresh,
  lines,
  type Run,
  solved,
  stroke,
} from "./rules";
import "./style.css";

const id = "nonogram",
  mode = selectMode(id),
  daily = mode === "daily";
const date = dateKey(new Date()),
  seed = daily ? dailySeed(date) : 0;
if (daily) refreshAtMidnight();
const recordsKey = key(id, "records");
let records = read<Record<string, number>>(recordsKey, {});
const list = daily ? [dailyPuzzle(seed)] : bank[mode];
const old = read<Run | null>(key(id, "run", mode), null);
const saved = old?.seed === seed ? old : null;
let puzzle =
  list.find((p) => p.id === saved?.id) ??
  list.find((p) => !records[p.id]) ??
  list[0];
let run = saved ?? fresh(puzzle, seed),
  started = !!saved,
  finished = false,
  tool = "1",
  zoom = false;
let gesture:
  | {
      pointer: number;
      before: string;
      x: number;
      y: number;
      left: number;
      top: number;
      last: number;
    }
  | undefined;
const ui = page(
  id,
  "",
  "数字依次表示这一行或列连续填色的格数，相邻色块至少空一格。0 表示全空。比如五格的 2、2 应涂成 ■■□■■。叉号用作笔记，空白格无需全部打叉。拖动连续绘制，撤销会退回整笔。放大后用「移动」拖动棋盘。",
  reset,
  {
    mode,
    suspend() {
      if (finished) return;
      clock.stop();
      if (gesture) finishStroke();
      if (!finished && started) save();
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
  `<div class="puzzleBar">${daily ? "<b>" + date + " · " + puzzle.rows.length + "×" + puzzle.rows.length + "</b>" : '<select aria-label="选择题目" id="puzzle"></select>'}<span id="done"></span><button id="zoom">放大</button></div>
<div class="gameActions">${["填色", "打叉", "擦除", "移动"].map((v, i) => '<button data-tool="' + ["1", "2", "0", "pan"][i] + '">' + v + "</button>").join("")}<button id="undo">撤销</button><button id="inspectLines">查矛盾</button></div>`,
);
const select = document.querySelector<HTMLSelectElement>("#puzzle");
const undo = $<HTMLButtonElement>("#undo");
const n = puzzle.rows.length;
let hints: number[][] = [],
  cells: HTMLButtonElement[] = [],
  labels: HTMLElement[] = [];
const tools = document.querySelectorAll<HTMLButtonElement>("[data-tool]");
function setTool(value: string) {
  tool = value;
  tools.forEach((b) =>
    b.setAttribute("aria-pressed", String(b.dataset.tool === value)),
  );
  ui.board.classList.toggle("panning", value === "pan");
  $("#tip").textContent =
    value === "pan"
      ? "拖动查看棋盘，切回填色后继续作答。"
      : "数字表示连续色块长度，色块之间至少空一格。";
}
tools.forEach((b) => (b.onclick = () => setTool(b.dataset.tool!)));
function change(index: number) {
  const go = () => {
    puzzle = list[index];
    ui.restart();
  };
  if (finished || !started) go();
  else
    ui.confirmSwitch(
      "切换题目？",
      "本档当前进度会被替换，通关纪录会保留。",
      go,
    );
}
if (select)
  select.onchange = () => {
    const index = select.selectedIndex;
    select.selectedIndex = list.indexOf(puzzle);
    change(index);
  };
function reset() {
  started = finished = false;
  document.querySelector(".pixelArt")?.remove();
  run = fresh(puzzle, seed);
  clock.reset();
  ui.update(0, null, false);
  build();
}
function size() {
  ui.board.classList.toggle("zoomed", zoom);
  $("#zoom").textContent = zoom ? "缩小" : "放大";
}
$("#zoom").onclick = () => {
  zoom = !zoom;
  size();
  if (!zoom && tool === "pan") setTool("1");
};
function build() {
  if (select) {
    select.replaceChildren(
      ...list.map(
        (p, i) =>
          new Option(
            (records[p.id] ? "✓ " : "") + "第 " + (i + 1) + " 题",
            p.id,
            false,
            p.id === puzzle.id,
          ),
      ),
    );
  }
  hints = lines(puzzle.rows).map(clues);
  ui.board.style.setProperty("--n", String(n));
  ui.board.style.setProperty(
    "--side",
    Math.max(36, ...hints.slice(0, n).map((h) => h.join(" ").length * 8 + 12)) +
      "px",
  );
  ui.board.style.setProperty(
    "--top",
    Math.max(36, ...hints.slice(n).map((h) => h.length * 15 + 10)) + "px",
  );
  ui.board.dataset.size = String(n);
  ui.board.innerHTML =
    '<div class="loom"><span class="corner">' + n + "×" + n + "</span></div>";
  const loom = $(".loom");
  labels = [];
  function label(i: number) {
    const el = document.createElement("span");
    el.className = i < n ? "rowClue" : "colClue";
    el.textContent = hints[i].join(i < n ? " " : "\n");
    labels[i] = el;
    loom.append(el);
  }
  for (let i = n; i < n * 2; i++) label(i);
  cells = Array.from({ length: n * n }, (_, i) => {
    if (i % n === 0) label(i / n);
    const b = document.createElement("button");
    b.dataset.index = String(i);
    if (i % 5 === 4 && i % n !== n - 1) b.classList.add("edgeX");
    if (Math.floor(i / n) % 5 === 4 && i < n * (n - 1))
      b.classList.add("edgeY");
    b.onclick = (e) => {
      if (e.detail === 0 && tool !== "pan") {
        const before = run.cells;
        mark(i);
        commit(before);
      }
    };
    loom.append(b);
    return b;
  });
  ui.board.scrollTo(0, 0);
  setTool("1");
  size();
  paint();
}
$("#inspectLines").onclick = () => paint(true);
let inspecting = false;
function paint(inspect = false) {
  let conflicts = 0;
  const rows = puzzle.rows.map((_, i) => run.cells.slice(n * i, n * (i + 1)));
  let done = 0;
  lines(rows).forEach((line, i) => {
    const invalid = inspect && !feasible(line, hints[i]);
    labels[i].classList.toggle("conflict", invalid);
    if (invalid) conflicts++;
    const complete = clues(line).join() === hints[i].join();
    labels[i].classList.toggle("matched", complete);
    if (complete) done++;
  });
  if (inspect)
    $("#tip").textContent = conflicts
      ? "标红的 " + conflicts + " 条线无法满足数字，请检查填色和叉号。"
      : "各行列暂未发现矛盾，仍需交叉验证。";
  else if (inspecting) setTool(tool);
  inspecting = inspect;
  $("#done").textContent = done + " / " + n * 2 + " 线";
  undo.disabled = !!gesture || !run.history.length;
  cells.forEach((b, i) => {
    const v = run.cells[i];
    if (b.dataset.value === v) return;
    b.dataset.value = v;
    b.textContent = v === "2" ? "×" : "";
    b.setAttribute(
      "aria-label",
      `第 ${Math.floor(i / n) + 1} 行第 ${(i % n) + 1} 列，${["空白", "已填", "打叉"][Number(v)]}`,
    );
  });
}
function save() {
  run.ms = clock.time();
  ui.update(Math.floor(run.ms / 1000), run, false);
}
function mark(i: number) {
  if (run.cells[i] === tool) return;
  started = true;
  ui.start();
  clock.start();
  run.cells = run.cells.slice(0, i) + tool + run.cells.slice(i + 1);
}
function commit(before: string) {
  if (!stroke(run, before)) return;
  paint();
  finished = solved(puzzle, run.cells);
  tone(finished ? "win" : "tap");
  if (!finished) {
    save();
    return;
  }
  clock.stop();
  const seconds = Math.max(1, Math.ceil(clock.time() / 1000));
  if (daily) completeDaily(id, seed, seconds);
  else {
    records = read(recordsKey, records);
    records[puzzle.id] = Math.min(seconds, records[puzzle.id] ?? Infinity);
    write(recordsKey, records);
  }
  ui.update(seconds, null, true);
  ui.finish();
  const actions: Record<string, () => void> = {};
  if (!daily)
    actions["下一题"] = () => change((list.indexOf(puzzle) + 1) % list.length);
  actions["再玩一次"] = ui.restart;
  actions["返回大厅"] = () => $(".homeLink").click();
  ui.ask(
    "织出了「" + puzzle.name + "」",
    `用时 ${formatTime(seconds)} · ${daily ? "今日挑战已完成" : "本题最快 " + formatTime(records[puzzle.id])}`,
    actions,
  );
  $("dialog p").insertAdjacentHTML(
    "beforebegin",
    '<div class="pixelArt" style="grid-template-columns:repeat(' +
      n +
      ',1fr)">' +
      puzzle.rows
        .join("")
        .split("")
        .map((c) => '<i data-value="' + c + '"></i>')
        .join("") +
      "</div>",
  );
}
function finishStroke() {
  if (!gesture) return;
  const { before } = gesture;
  gesture = undefined;
  if (run.cells === before) paint();
  else commit(before);
}
undo.onclick = () => {
  if (finished || gesture) return;
  const prior = run.history.pop();
  if (prior !== undefined) {
    run.cells = prior;
    paint();
    save();
  }
};
function drawAt(e: PointerEvent) {
  if (!gesture || gesture.pointer !== e.pointerId) return;
  if (tool === "pan") {
    ui.board.scrollTo(
      gesture.left + gesture.x - e.clientX,
      gesture.top + gesture.y - e.clientY,
    );
    return;
  }
  const el = document.elementFromPoint(
    e.clientX,
    e.clientY,
  ) as HTMLElement | null;
  if (!el?.dataset.index) {
    gesture.last = -1;
    return;
  }
  const i = Number(el.dataset.index);
  if (i === gesture.last) return;
  const from = gesture.last === -1 ? i : gesture.last;
  const x = from % n,
    y = Math.floor(from / n),
    dx = (i % n) - x,
    dy = Math.floor(i / n) - y;
  const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
  for (let step = 1; step <= steps; step++)
    mark(
      Math.round(y + (dy * step) / steps) * n +
        Math.round(x + (dx * step) / steps),
    );
  gesture.last = i;
  labels.forEach((l, j) =>
    l.classList.toggle("active", j === Math.floor(i / n) || j === n + (i % n)),
  );
  paint();
}
ui.board.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || ui.blocked() || finished) return;
  if (tool !== "pan" && !(e.target instanceof HTMLButtonElement)) return;
  ui.board.setPointerCapture(e.pointerId);
  gesture = {
    pointer: e.pointerId,
    before: run.cells,
    x: e.clientX,
    y: e.clientY,
    left: ui.board.scrollLeft,
    top: ui.board.scrollTop,
    last: -1,
  };
  drawAt(e);
};
ui.board.onpointermove = drawAt;
ui.board.onpointerup = (e) => {
  if (gesture?.pointer === e.pointerId) {
    drawAt(e);
    finishStroke();
  }
};
ui.board.onpointercancel = (e) => {
  if (gesture?.pointer === e.pointerId) finishStroke();
};
clock.reset(run.ms);
build();
if (saved) ui.resume();
else if (old) ui.update(0, null, false);
