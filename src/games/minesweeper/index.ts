import { progressRules } from "../../platform/storage/progress";
import { page } from "../../shared/ui/game";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { formatTime } from "../../platform/catalog";
import { stopwatch } from "../../shared/clock";
import {
  adjacent,
  fresh,
  type Minefield,
  type Mode,
  modes,
  reveal,
} from "./rules";
import "./style.css";
const difficulty = new URLSearchParams(location.search).get("mode");
const mode =
  difficulty === "classic" || difficulty === "medium"
    ? difficulty
    : read<Mode>("minesweeper:mode", "classic");
write("minesweeper:mode", mode);
const { size, total } = modes[mode];
const saved = read<Minefield | null>(key("minesweeper", "run", mode), null);
let run = saved ?? fresh(size),
  marking = false,
  over = false;
const ui = page(
  "minesweeper",
  mode === "medium"
    ? "滑动查看大棋盘，右键或长按插旗。"
    : "轻点翻开，右键或长按插旗。",
  "首次翻开一定安全。数字表示周围八格中的地雷数。打开所有安全格即可获胜。点击插旗模式可连续标记，再点一次旗子可取消。两种难度分别保存进度和成绩。",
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
board.insertAdjacentHTML(
  "beforebegin",
  '<div class="mineBar"><div class="levels"></div><b id="left"></b><button id="flag">插旗</button></div>',
);
board.innerHTML = '<div class="mineGrid"></div>';
const grid = $(".mineGrid");
grid.style.gridTemplateColumns = "repeat(" + size + ",1fr)";
grid.style.minWidth = size * (size === 9 ? 29 : 32) + "px";
for (const m of Object.keys(modes) as Mode[]) {
  const b = document.createElement("button");
  b.textContent = modes[m].title;
  b.disabled = m === mode;
  b.onclick = () => {
    pause();
    location.replace("?mode=" + m);
  };
  $(".levels").append(b);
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
  run = fresh(size);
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
  const outcome = reveal(run, i, mode);
  if (outcome === "ignored") return;
  ui.start();
  over = outcome !== "playing";
  tone(outcome === "win");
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
  ui.update(seconds, null, win);
  ui.end(
    win ? "全部排除！" : "踩到地雷了",
    modes[mode].title + " · 用时 " + formatTime(seconds),
  );
}
const cells = run.open.map((_, i) => {
  const b = document.createElement("button");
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
    if ((e as PointerEvent).pointerType !== "touch" && !press && suppress !== i)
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
setMark(false);
paint();
if (saved && progressRules.minesweeper.started(run))
  ui.resume(run.mines.length > 0);
