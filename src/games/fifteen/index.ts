import { photoTools } from "./photo";
import { hasShortcutModifier } from "../../shared/input/keyboard";
import { progressRules } from "../../platform/storage/progress";
import { better } from "../../platform/records";
import { page } from "../../shared/ui/game";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { formatTime } from "../../platform/catalog";
import { stopwatch } from "../../shared/clock";
import { modeBar, selectMode } from "../../shared/ui/modes";
import { boardSize, complete, shift, shuffle } from "./rules";
import "./style.css";
const mode = selectMode("fifteen"),
  side = boardSize(mode),
  last = side ** 2 - 1;
function fresh() {
  return { tiles: shuffle(side), steps: 0, ms: 0 };
}
const saved = read<ReturnType<typeof fresh> | null>(
  key("fifteen", "run", mode),
  null,
);
let run = saved ?? fresh(),
  over = false;
const ui = page(
  "fifteen",
  "点同一行或同一列的方块，移向空位。",
  "从左到右、从上到下排好 1 到 " +
    last +
    "，右下角留空。一次点击可以移动整排或整列，只计一步。也可以用方向键移动方块。步数越少越好，同步数比较用时。",
  () => {
    clock.reset();
    run = fresh();
    over = false;
    draw();
    save();
  },
  {
    mode,
    suspend() {
      clock.stop();
      if (!over && run.steps) save();
    },
    resume() {
      if (!over && run.steps) clock.start();
    },
  },
);
modeBar("fifteen", mode, ui.board);
ui.board.style.setProperty("--side", String(side));
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="timing"><span>用时 <b id="time"></b></span><span id="bestTime"></span></div>',
);
const clock = stopwatch($("#time"));
const timeKey = key("fifteen", "bestTime", mode);
function save() {
  run.ms = clock.time();
  ui.update(run.steps, progressRules.fifteen.started(run) ? run : null, false);
}
const buttons = Array.from({ length: last }, (_, i) => {
  const b = document.createElement("button");
  b.textContent = String(i + 1);
  b.onclick = () => move(run.tiles.indexOf(i + 1));
  ui.board.append(b);
  return b;
});
function draw() {
  const bestTime = read(timeKey, 0);
  $("#bestTime").textContent = bestTime
    ? "纪录用时 " + formatTime(Math.ceil(bestTime / 1000))
    : "目标 1–" + last;
  buttons.forEach((b, i) => {
    const n = run.tiles.indexOf(i + 1);
    b.style.left = (((n % side) + 0.05) * 100) / side + "%";
    b.style.top = ((Math.floor(n / side) + 0.05) * 100) / side + "%";
    b.classList.toggle("correct", i === n);
  });
}
function move(n: number) {
  if (ui.blocked() || over || !shift(run.tiles, n)) return;
  ui.start();
  if (!run.steps) clock.start();
  run.steps++;
  over = complete(run.tiles);
  tone(over ? "win" : "tap");
  if (!over) {
    draw();
    save();
    return;
  }
  clock.stop();
  const ms = clock.time();
  if (
    better(
      run.steps,
      ms,
      read(key("fifteen", "best", mode), 0),
      read(timeKey, Infinity),
    )
  )
    write(timeKey, ms);
  ui.update(run.steps, null, true);
  draw();
  ui.end(
    "全部归位！",
    `${run.steps} 步 · 用时 ${formatTime(Math.ceil(ms / 1000))}`,
  );
}
window.onkeydown = (e) => {
  const delta: Record<string, number> = {
    ArrowUp: side,
    ArrowDown: -side,
    ArrowLeft: 1,
    ArrowRight: -1,
  };
  if (
    e.target instanceof HTMLSelectElement ||
    ui.blocked() ||
    !delta[e.key] ||
    hasShortcutModifier(e)
  )
    return;
  e.preventDefault();
  const n = run.tiles.indexOf(0) + delta[e.key];
  if (n >= 0 && n <= last) move(n);
};
clock.reset(run.ms);
draw();
if (saved && progressRules.fifteen.started(run)) {
  save();
  ui.resume();
}

photoTools(ui, buttons, side);
