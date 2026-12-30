import { page } from "../../shared/ui/game";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { stopwatch } from "../../shared/clock";
import { formatTime } from "../../platform/catalog";
import { better } from "../../platform/records";
import { modeBar, selectMode } from "../../shared/ui/modes";
import { icon, icons } from "../../shared/ui/islands";
import { deal, flip, layouts } from "./rules";
import { training, trainingBar } from "../../shared/ui/training";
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
const mode = selectMode("memory", training);
const { cols, rows, group, limit } = layouts[mode];
const total = (cols * rows) / group;
const unit = group === 3 ? "组" : "对";
const hint = limit
  ? "第 8 次失误挑战结束，找齐 8 对获胜。"
  : group === 3
    ? "每次翻三张，三张相同才能收集。"
    : "翻开两张牌，找出相同的图案。";
const timeKey = key("memory", "bestTime", mode);
const saved = training
  ? null
  : read<ReturnType<typeof deal> | null>(key("memory", "run", mode), null);
let run = saved ?? deal(mode),
  timer: number | undefined,
  started = !!saved,
  finished = false;
let preview = false;
const shown: number[] = [];
const ui = page(
  "memory",
  hint,
  `翻满 ${group} 张算一次尝试，图案全部相同就保留，否则扣回。找齐 ${total} ${unit}即可获胜。${limit ? "第 8 次失误即失败，失败不更新纪录。" : ""}各档分别记录最少尝试次数，次数相同再比用时。`,
  restart,
  {
    mode,
    practice: training,
    suspend() {
      clock.stop();
      cover();
      if (!finished && started) save();
    },
    resume() {
      if (!finished && started) clock.start();
    },
  },
);
modeBar("memory", mode, ui.board, undefined, training);
trainingBar(ui.board, "闪记训练", mode);
if (training) {
  const peek = document.createElement("button");
  peek.id = "peek";
  peek.textContent = "看牌 3 秒";
  peek.onclick = () => {
    if (finished || shown.length || preview) return;
    preview = true;
    paint();
    timer = window.setTimeout(cover, 3000);
  };
  $(".trainingTools").append(peek);
}
ui.board.style.setProperty("--cols", String(cols));
ui.board.style.setProperty("--rows", String(rows));
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="pairBar"><span id="progress"></span><span id="lives"></span><span id="record"></span><b id="time"></b></div>',
);
const clock = stopwatch($("#time"));
const buttons = run.deck.map((_, i) => {
  const b = document.createElement("button");
  b.onclick = () => choose(i);
  ui.board.append(b);
  return b;
});
function paint() {
  if (training)
    $<HTMLButtonElement>("#peek").disabled =
      preview || shown.length > 0 || finished;
  const found = run.matched.length / group;
  $("#progress").textContent = `已集齐 ${found} / ${total} ${unit}`;
  if (limit)
    $("#lives").textContent = `剩余机会 ${limit - run.attempts + found}`;
  $("#tip").textContent = preview
    ? "记住图案位置，3 秒后自动盖牌。"
    : shown.length === group
      ? "图案不同，再试一次。"
      : shown.length
        ? `已翻 ${shown.length} 张，再翻 ${group - shown.length} 张。`
        : hint;
  const best = training ? 0 : read(timeKey, 0);
  $("#record").textContent = best
    ? "纪录 " + formatTime(Math.ceil(best / 1000))
    : "";
  buttons.forEach((b, i) => {
    const matched = run.matched.includes(i),
      open = preview || shown.includes(i) || matched;
    const value = run.deck[i];
    const island = value - faces.length;
    const [name, color, path] = faces[value] ?? icons[island];
    if (
      b.className === (matched ? "matched" : open ? "shown" : "") &&
      b.hasAttribute("aria-label")
    )
      return;
    b.className = matched ? "matched" : open ? "shown" : "";
    b.setAttribute(
      "aria-label",
      `第 ${i + 1} 张，${open ? name : "未翻开"}${matched ? "已配对" : ""}`,
    );
    b.innerHTML = open
      ? island >= 0
        ? icon(island + 1)
        : `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${path}" fill="${color}" stroke="#242033" stroke-width="5" stroke-linejoin="round"/></svg>`
      : "?";
  });
}
function cover() {
  clearTimeout(timer);
  preview = false;
  shown.length = 0;
  paint();
}
function restart() {
  started = finished = false;
  run = deal(mode);
  clock.reset();
  cover();
  ui.update(0, null, false);
}
function save() {
  run.ms = clock.time();
  ui.update(run.attempts, run, false);
}
function choose(i: number) {
  if (preview || ui.blocked() || finished) return;
  const result = flip(run, shown, i, mode);
  if (result === "ignore") return;
  started = true;
  ui.start();
  clock.start();
  if (result === "won") tone("win");
  else if (result === "lost") tone("loss");
  else tone(result === "pair" ? "clear" : "tap");
  if (result === "lost") {
    finished = true;
    clock.stop();
    ui.update(run.attempts, null, false);
    paint();
    ui.end(
      "挑战结束",
      `已用完 ${limit} 次机会，找到了 ${run.matched.length / group} / ${total} 对。`,
    );
    return;
  }
  if (result === "won") {
    finished = true;
    clock.stop();
    const ms = clock.time();
    if (
      !training &&
      better(
        run.attempts,
        ms,
        read(key("memory", "best", mode), 0),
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
if (saved) {
  $("#score").textContent = String(run.attempts);
  ui.resume();
}
