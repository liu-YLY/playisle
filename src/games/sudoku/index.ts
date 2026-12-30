import { hasShortcutModifier } from "../../shared/input/keyboard";
import { page } from "../../shared/ui/game";
import { $, key, read, tone } from "../../shared/ui/base";
import { modeBar, selectMode } from "../../shared/ui/modes";
import { dateKey } from "../../platform/statistics";
import { stopwatch } from "../../shared/clock";
import { formatTime } from "../../platform/catalog";
import {
  completeDaily,
  dailySeed,
  refreshAtMidnight,
} from "../../platform/daily";
import {
  candidates,
  conflict,
  type Difficulty,
  edit,
  fresh,
  puzzle,
  related,
  type Sudoku,
  undo,
} from "./rules";
import "./style.css";

const id = "sudoku",
  mode = selectMode(id),
  daily = mode === "daily";
if (daily) refreshAtMidnight();
const date = dateKey(new Date());
const nextSeed = () =>
  daily ? dailySeed(date) : Math.floor(Math.random() * 4294967296);
const loaded = read<Sudoku | null>(key(id, "run", mode), null);
const saved =
  loaded && (!daily || loaded.seed === dailySeed(date)) ? loaded : null;
let run = saved ?? fresh(nextSeed());
const level = daily ? "normal" : (mode as Difficulty);
let { clues, answer } = puzzle(level, run.seed);
let selected = clues.indexOf(0),
  note = false,
  started = !!saved,
  finished = false,
  checking = false;
const tip = "选中空格，再点数字或按 1–9 填写。";
const ui = page(
  id,
  tip,
  "每行、每列和每个粗线宫内都要填入 1–9，不能重复。笔记可以标记多个候选数。红色表示冲突，“检查”可找出与答案不符的数字。每局可提示三次，使用提示后不计最快纪录。每日题按本地日期更新。",
  restart,
  {
    mode,
    suspend() {
      if (finished) return;
      clock.stop();
      if (started) save();
    },
    resume() {
      if (!finished && started) clock.start();
    },
  },
);
modeBar(id, mode, ui.board);
const clock = stopwatch($("#score"));
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="progress"><span id="description"></span><span id="filled"></span></div>',
);
$("#description").textContent = daily
  ? date + " · 今日数独"
  : "每行、每列、每宫各填 1–9";
ui.board.insertAdjacentHTML(
  "afterend",
  `<div class="digits"></div><div class="gameActions"><button id="note">笔记</button><button id="candidates">候选</button><button id="undo">撤销</button><button id="erase">擦除</button><button id="check">检查</button><button id="hint"></button></div>`,
);
const cells = clues.map((_, i) => {
  const b = document.createElement("button");
  b.onclick = () => select(i);
  ui.board.append(b);
  return b;
});
for (let n = 1; n <= 9; n++) {
  const b = document.createElement("button");
  b.textContent = String(n);
  b.onclick = () => enter(n);
  $(".digits").append(b);
}
function select(i: number) {
  selected = i;
  checking = false;
  $("#tip").textContent = clues[i]
    ? "这是题目给出的数字，选择空格继续。"
    : note
      ? "笔记模式 · 再点一次可取消候选数。"
      : tip;
  paint();
}
function save() {
  run.ms = clock.time();
  ui.update(Math.floor(run.ms / 1000), run, false);
}
function restart() {
  clock.reset();
  started = finished = false;
  note = false;
  checking = false;
  run = fresh(nextSeed());
  ({ clues, answer } = puzzle(level, run.seed));
  select(clues.indexOf(0));
  ui.update(0, null, false);
}
function board() {
  return clues.map((v, i) => v || run.values[i]);
}
function paint() {
  const values = board();
  cells.forEach((b, i) => {
    const n = values[i];
    const classes = [
      clues[i] ? "given" : "",
      i === selected
        ? "selected"
        : values[selected] && n === values[selected]
          ? "same"
          : related(i, selected)
            ? "peer"
            : "",
      conflict(values, i) || (checking && n && n !== answer[i])
        ? "invalid"
        : "",
    ].join(" ");
    if (b.className !== classes) b.className = classes;
    const notes = n ? 0 : run.notes[i];
    const content = n + ":" + notes;
    if (b.dataset.content === content) return;
    b.dataset.content = content;
    b.setAttribute(
      "aria-label",
      `第${Math.floor(i / 9) + 1}行第${(i % 9) + 1}列，${n || "空格"}`,
    );
    if (notes)
      b.innerHTML =
        "<span>" +
        Array.from(
          { length: 9 },
          (_, j) => "<i>" + (notes & (1 << (j + 1)) ? j + 1 : "") + "</i>",
        ).join("") +
        "</span>";
    else b.textContent = n ? String(n) : "";
  });
  $("#filled").textContent = values.filter(Boolean).length + " / 81";
  $("#note").setAttribute("aria-pressed", String(note));
  $<HTMLButtonElement>("#undo").disabled = !run.history.length;
  $<HTMLButtonElement>("#erase").disabled = !(
    run.notes[selected] || run.values[selected]
  );
  $("#hint").textContent = "提示 " + (3 - run.hints);
  $<HTMLButtonElement>("#hint").disabled = run.hints >= 3;
}
function enter(n: number, hint = false) {
  if (finished || ui.blocked() || !edit(run, clues, selected, n, note && !hint))
    return;
  started = true;
  ui.start();
  clock.start();
  checking = false;
  if (hint) run.hints++;
  finished = board().every((v, i) => v === answer[i]);
  tone(finished ? "win" : "tap");
  paint();
  if (!finished) {
    $("#tip").textContent = hint
      ? "已填入正确数字，本局不计最快纪录。"
      : note
        ? "笔记模式 · 点击笔记可切回填数。"
        : tip;
    save();
    return;
  }
  clock.stop();
  const seconds = Math.max(1, Math.ceil(clock.time() / 1000));
  if (daily) completeDaily(id, run.seed, seconds, run.hints > 0);
  ui.update(seconds, null, run.hints === 0);
  ui.end(
    "数独完成！",
    `用时 ${formatTime(seconds)} · ${run.hints ? "使用了 " + run.hints + " 次提示，不计最快纪录" : "独立完成"}`,
  );
}
$("#candidates").onclick = () => {
  const values = board();
  if (values[selected]) {
    $("#tip").textContent = "请先选择一个空格。";
    return;
  }
  const options = candidates(values, selected);
  $("#tip").textContent = options.length
    ? "按当前行、列和宫可填 " + options.join(" · ")
    : "没有可填数字，请检查同行、同列和同宫。";
};
$("#note").onclick = () => {
  note = !note;
  select(selected);
};
$("#erase").onclick = () => enter(0);
$("#undo").onclick = () => {
  const i = undo(run);
  if (i !== undefined) {
    select(i);
    save();
  }
};
$("#hint").onclick = () => {
  const values = board();
  if (values[selected] === answer[selected])
    selected = values.findIndex((v, i) => v !== answer[i]);
  enter(answer[selected], true);
};
$("#check").onclick = () => {
  const errors = board().filter((n, i) => n && n !== answer[i]).length;
  checking = true;
  paint();
  $("#tip").textContent = errors
    ? "有 " + errors + " 处填错了，已标红。"
    : "目前填入的数字都正确。";
};
window.onkeydown = (e) => {
  if (e.target instanceof HTMLSelectElement) return;
  if (ui.blocked() || hasShortcutModifier(e)) return;
  const d: Record<string, number> = {
    ArrowUp: -9,
    ArrowDown: 9,
    ArrowLeft: -1,
    ArrowRight: 1,
  };
  if (d[e.key]) {
    e.preventDefault();
    select((selected + d[e.key] + 81) % 81);
  } else if (/^[1-9]$/.test(e.key)) enter(Number(e.key));
  else if (["Backspace", "Delete", "0"].includes(e.key)) {
    e.preventDefault();
    enter(0);
  } else if (e.key.toLowerCase() === "n") $("#note").click();
};
clock.reset(run.ms);
paint();
if (saved) ui.resume();
else if (loaded) ui.update(0, null, false);
