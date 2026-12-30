import { page } from "../game";
import { key, read, write, tone, $ } from "../base";
import { stopwatch } from "../clock";
import { formatTime } from "../catalog";
import { better } from "../records";
import { deal, flip } from "./rules";
import "./style.css";
const faces = [
  ["爱心", "#ff768c", "M50 85C-30 36 27 0 50 32C73 0 130 36 50 85Z"],
  [
    "星星",
    "#ffce48",
    "M50 8L62 36 92 38 69 59 76 89 50 73 24 89 31 59 8 38 38 36Z",
  ],
  ["闪电", "#ff9e52", "M55 8L18 56H44L38 92 84 38H56L68 8Z"],
  ["月亮", "#b39dfd", "M60 10A40 40 0 1 0 90 69Q37 75 60 10Z"],
  ["雨滴", "#62caff", "M50 8Q-15 83 50 89Q115 83 50 8Z"],
  [
    "四叶草",
    "#7bdd9e",
    "M50 28C15 -16 -16 15 28 50C-16 85 15 116 50 72C85 116 116 85 72 50C116 15 85 -16 50 28Z",
  ],
  [
    "钻石",
    "#70e4df",
    "M12 39L30 16H70L88 39 50 85Z M12 39H88M30 16L50 85 70 16",
  ],
  ["皇冠", "#ffc36a", "M21 78L10 26 38 47 50 15 62 47 90 26 79 78Z M21 66H79"],
];
const saved = read<ReturnType<typeof deal> | null>(key("memory", "run"), null);
let run = saved ?? deal(),
  timer: number | undefined,
  finished = false;
const shown: number[] = [];
const ui = page(
  "memory",
  "翻开两张牌，找出相同的图案。",
  "每次翻开两张不同的牌算一次尝试。找齐 8 对即可获胜。尝试越少越好，次数相同时用时短的获胜。",
  restart,
  {
    suspend() {
      clock.stop();
      cover();
      if (!finished && clock.time() > 0) save();
    },
    resume() {
      if (!finished && run.ms > 0) clock.start();
    },
  },
);
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="pairBar"><span id="progress"></span><span id="record"></span><b id="time"></b></div>',
);
const clock = stopwatch($("#time"));
const buttons = run.deck.map((_, i) => {
  const b = document.createElement("button");
  b.onclick = () => choose(i);
  ui.board.append(b);
  return b;
});
function paint() {
  $("#progress").textContent = "已配对 " + run.matched.length / 2 + " / 8";
  const best = read(key("memory", "bestTime"), 0);
  $("#record").textContent = best
    ? "纪录 " + formatTime(Math.ceil(best / 1000))
    : "";
  buttons.forEach((b, i) => {
    const matched = run.matched.includes(i),
      open = shown.includes(i) || matched;
    const [name, color, path] = faces[run.deck[i]];
    b.className = matched ? "matched" : open ? "shown" : "";
    b.setAttribute(
      "aria-label",
      `第 ${i + 1} 张，${open ? name : "未翻开"}${matched ? "已配对" : ""}`,
    );
    b.innerHTML = open
      ? `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${path}" fill="${color}" stroke="#242033" stroke-width="5" stroke-linejoin="round"/></svg>`
      : "?";
  });
}
function cover() {
  clearTimeout(timer);
  shown.length = 0;
  paint();
}
function restart() {
  finished = false;
  run = deal();
  clock.reset();
  cover();
  ui.update(0, null, false);
}
function save() {
  run.ms = clock.time();
  ui.update(run.attempts, run, false);
}
function choose(i: number) {
  if (ui.blocked() || finished) return;
  const result = flip(run, shown, i);
  if (result === "ignore") return;
  ui.start();
  clock.start();
  tone(result === "pair" || result === "won");
  if (result === "won") {
    finished = true;
    clock.stop();
    const ms = clock.time(),
      timeKey = key("memory", "bestTime");
    if (
      better(
        run.attempts,
        ms,
        read(key("memory", "best"), 0),
        read(timeKey, Infinity),
      )
    )
      write(timeKey, ms);
    ui.update(run.attempts, null, true);
    paint();
    ui.end(
      "全部配对！",
      `尝试 ${run.attempts} 次 · 用时 ${formatTime(Math.ceil(ms / 1000))}`,
    );
    return;
  }
  save();
  paint();
  if (result === "miss") timer = window.setTimeout(cover, 800);
}
clock.reset(run.ms);
paint();
if (saved) ui.resume();
