import { progressRules } from "../../platform/storage/progress";
import { page } from "../../shared/ui/game";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { formatTime } from "../../platform/catalog";
import { stopwatch } from "../../shared/clock";
import {
  adjacent,
  chord,
  fresh,
  type Minefield,
  type Mode,
  modes,
  reveal,
  validSpec,
} from "./rules";
import { modeBar, selectMode } from "../../shared/ui/modes";
import "./style.css";
const mode = selectMode("minesweeper") as Mode;
const saved = read<Minefield | null>(key("minesweeper", "run", mode), null);
let { size, total } =
  mode === "custom" ? (saved?.custom ?? { size: 12, total: 20 }) : modes[mode];
const create = () => ({
  ...fresh(size),
  custom: mode === "custom" ? { size, total } : undefined,
});
const recordsKey = key("minesweeper", "records");
const recordId = () => size + "-" + total;
let run = saved ?? create(),
  marking = false,
  over = false;
const ui = page(
  "minesweeper",
  size > 9 ? "滑动查看大棋盘，右键或长按插旗。" : "轻点翻开，右键或长按插旗。",
  "首次翻开一定安全。数字表示周围八格中的地雷数。打开所有安全格即可获胜。点击插旗模式可连续标记，再点一次旗子可取消。点已翻开的数字或左右键同按，旗数吻合时快速翻开周围格子。标错仍会踩雷。自定义按边长和雷数记录最快用时。",
  reset,
  {
    mode,
    suspend: pause,
    resume: () => {
      if (!over && run.mines.length) clock.start();
    },
  },
);
const clock = stopwatch($("#score")),
  board = ui.board;
modeBar("minesweeper", mode, board, pause);
board.insertAdjacentHTML(
  "beforebegin",
  `<div class="mineBar">
 <button id="zoomOut" aria-label="缩小棋盘">−</button><b id="scale"></b><button id="zoomIn" aria-label="放大棋盘">＋</button><b id="left"></b><button id="flag">插旗</button></div>`,
);
board.innerHTML = '<div class="mineGrid"></div>';
const grid = $(".mineGrid");
let cellSize =
  size <= 9
    ? Math.max(29, Math.min(48, Math.floor((board.clientWidth - 14) / size)))
    : 32;
function zoom(delta: number) {
  cellSize = Math.min(48, Math.max(20, cellSize + delta));
  grid.style.gridTemplateColumns = "repeat(" + size + ",1fr)";
  grid.style.width = cellSize * size + "px";
  grid.style.margin = "auto";
  grid.style.fontSize = Math.round(cellSize * 0.55) + "px";
  $("#scale").textContent = size + "×" + size;
  $<HTMLButtonElement>("#zoomOut").disabled = cellSize === 20;
  $<HTMLButtonElement>("#zoomIn").disabled = cellSize === 48;
}
$("#zoomIn").onclick = () => zoom(4);
$("#zoomOut").onclick = () => zoom(-4);
function showBest() {
  const best = read<Record<string, number>>(recordsKey, {})[recordId()];
  $("#best").textContent = best ? formatTime(best) : "—";
}
if (mode === "custom") {
  $(".mineBar").insertAdjacentHTML(
    "beforebegin",
    `<form id="layout"><label>边长 <input name="side" type="number" required min="6" max="24" value="${size}"></label><label>雷数 <input name="mines" type="number" required min="1" max="288" value="${total}"></label><button>应用</button></form>`,
  );
  $("#layout").onsubmit = (e) => {
    e.preventDefault();
    const side = $<HTMLInputElement>('[name="side"]').valueAsNumber,
      mines = $<HTMLInputElement>('[name="mines"]').valueAsNumber;
    if (!validSpec(side, mines)) {
      $("#tip").textContent =
        "雷数最多为 " + Math.floor((side * side) / 2) + "，请减少雷数。";
      return;
    }
    if (side === size && mines === total) return;
    const apply = () => {
      size = side;
      total = mines;
      ui.restart();
    };
    if (progressRules.minesweeper.started(run)) {
      $<HTMLInputElement>('[name="side"]').value = String(size);
      $<HTMLInputElement>('[name="mines"]').value = String(total);
      ui.confirmSwitch(
        "更改雷区？",
        "当前自定义进度将被替换，最快纪录按配置保留。",
        apply,
      );
    } else apply();
  };
  showBest();
}
const flag = $("#flag");
function setMark(v: boolean) {
  marking = v;
  flag.setAttribute("aria-pressed", String(v));
  flag.textContent = v ? "插旗中" : "插旗";
}
flag.onclick = () => setMark(!marking);
let hold: number | undefined,
  press: PointerEvent | undefined,
  suppress = -1;
function cancel() {
  clearTimeout(hold);
  press = undefined;
}
function pause() {
  cancel();
  if (over) return;
  clock.stop();
  if (progressRules.minesweeper.started(run)) persist();
}
function persist() {
  run.ms = clock.time();
  ui.update(
    over ? Math.max(1, Math.ceil(run.ms / 1000)) : Math.floor(run.ms / 1000),
    over || !progressRules.minesweeper.started(run) ? null : run,
    false,
  );
}
function reset() {
  clock.reset();
  over = false;
  run = create();
  if (mode === "custom") {
    showBest();
    $<HTMLInputElement>('[name="side"]').value = String(size);
    $<HTMLInputElement>('[name="mines"]').value = String(total);
  }
  $("#tip").textContent = "首次翻开安全 · 点数字快速开格";
  build();
  setMark(false);
  board.scrollTo(0, 0);
  paint();
  persist();
}
function mark(i: number) {
  if (over || run.open[i] || ui.blocked()) return;
  ui.track();
  run.flags[i] = !run.flags[i];
  tone();
  paint();
  persist();
}
function flip(i: number) {
  if (over || ui.blocked()) return;
  const targets = run.open[i] ? chord(run, i, size) : [i];
  let outcome: ReturnType<typeof reveal> = "ignored";
  for (const target of targets) {
    if (run.open[target]) continue;
    outcome = reveal(run, target, mode);
    if (outcome === "loss" || outcome === "win") {
      i = target;
      break;
    }
  }
  if (outcome === "ignored") return;
  ui.start();
  over = outcome !== "playing";
  tone(outcome === "playing" ? "tap" : outcome);
  if (!over) {
    clock.start();
    paint();
    persist();
    return;
  }
  clock.stop();
  const win = outcome === "win",
    seconds = Math.max(1, Math.ceil(clock.time() / 1000));
  paint(win ? -1 : i);
  if (win && mode === "custom") {
    const records = read<Record<string, number>>(recordsKey, {});
    records[recordId()] = Math.min(records[recordId()] ?? Infinity, seconds);
    write(recordsKey, records);
    showBest();
  }
  ui.update(seconds, null, win && mode !== "custom");
  ui.end(
    win ? "全部排除！" : "踩到地雷了",
    (mode === "custom"
      ? size + "×" + size + " · " + total + " 雷"
      : modes[mode].title) +
      " · 用时 " +
      formatTime(seconds),
  );
}
let cells: HTMLButtonElement[] = [];
function build() {
  zoom(0);
  grid.replaceChildren();
  cells = run.open.map((_, i) => {
    const b = document.createElement("button");
    b.onmousedown = (e) => {
      if (e.buttons === 3 && run.open[i]) {
        suppress = i;
        flip(i);
      }
    };
    b.onpointerdown = (e) => {
      suppress = -1;
      if (e.pointerType === "mouse" || !e.isPrimary || e.button !== 0) return;
      press = e;
      hold = window.setTimeout(() => {
        suppress = i;
        mark(i);
        cancel();
      }, 480);
    };
    b.onpointermove = (e) => {
      if (
        press &&
        Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) > 9
      ) {
        suppress = i;
        cancel();
      }
    };
    b.onpointerup = b.onpointercancel = b.onpointerleave = cancel;
    b.oncontextmenu = (e) => {
      e.preventDefault();
      if (
        (e as PointerEvent).pointerType !== "touch" &&
        !press &&
        suppress !== i
      )
        mark(i);
    };
    b.onclick = (e) => {
      if (suppress === i && e.detail) {
        suppress = -1;
        return;
      }
      if (marking) mark(i);
      else flip(i);
    };
    grid.append(b);
    return b;
  });
}
function paint(hit = -1) {
  $("#left").textContent = "余雷 " + (total - run.flags.filter(Boolean).length);
  cells.forEach((b, i) => {
    const mine = over && run.mines.includes(i);
    const n = run.open[i] ? adjacent(i, size, run.mines) : 0;
    b.className =
      i === hit
        ? "exploded"
        : mine
          ? "bomb"
          : run.open[i]
            ? "open"
            : run.flags[i]
              ? "marked"
              : "";
    b.textContent = mine ? "✹" : run.flags[i] ? "⚑" : n ? String(n) : "";
    b.dataset.n = String(n);
    b.setAttribute(
      "aria-label",
      `第${Math.floor(i / size) + 1}行第${(i % size) + 1}列，${mine ? "雷" : run.flags[i] ? "旗" : run.open[i] ? n + " 个相邻地雷" : "未翻开"}`,
    );
  });
}
clock.reset(run.ms);
build();
setMark(false);
paint();
if (saved && progressRules.minesweeper.started(run))
  ui.resume(run.mines.length > 0);
