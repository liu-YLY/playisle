import { hasShortcutModifier } from "../../shared/input/keyboard";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { page } from "../../shared/ui/game";
import {
  beforePush,
  initial,
  levels,
  move,
  replay,
  trapped,
  won,
} from "./rules";
import "./style.css";

const recordsKey = key("sokoban", "records");
let records = read<Record<number, { steps: number; pushes: number }>>(
  recordsKey,
  {},
);
const saved = read<{ level: number; path: string } | null>(
  key("sokoban", "run"),
  null,
);
let level = saved?.level ?? levels.findIndex((_, i) => !records[i]);
if (level < 0) level = 0;
let path = saved?.path ?? "",
  board = replay(level, path)!;
const ui = page(
  "sokoban",
  "",
  "把每个箱子推到星标上，只能一次推一个，不能拉。用方向键、WASD、滑动或点箭头移动，按 Z 撤销。每关分别记录最少步数和最少推数。",
  () => {
    board = initial(level);
    path = "";
    draw();
  },
);
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="levelbar"><select aria-label="选择关卡"></select><span id="pushes"></span><button id="undo">撤销</button></div>',
);
ui.board.insertAdjacentHTML(
  "afterend",
  '<div class="pad"></div><div class="gameActions"><button id="undoPush">撤回上次推箱</button></div>',
);
const select = $<HTMLSelectElement>(".levelbar select");
levels.forEach((_, i) => select.add(new Option("", String(i))));
select.onchange = () => {
  const next = select.selectedIndex;
  select.selectedIndex = level;
  function change() {
    select.blur();
    level = next;
    ui.restart();
  }
  if (!path) change();
  else
    ui.confirmSwitch(
      "切换到第 " + (next + 1) + " 关？",
      "当前走法将清空，通关纪录会保留。",
      change,
    );
};
function draw() {
  const done = won(board);
  const steps = path.length,
    pushes = board.pushes;
  if (done) {
    records = read(recordsKey, records);
    const old = records[level];
    records[level] = {
      steps: Math.min(old?.steps ?? Infinity, steps),
      pushes: Math.min(old?.pushes ?? Infinity, pushes),
    };
    write(recordsKey, records);
  }
  const completed = Object.keys(records).length;
  ui.update(
    steps,
    done || !path ? null : { level, path },
    completed > 0,
    completed,
  );
  Array.from(select.options).forEach(
    (o, i) =>
      (o.text =
        (records[i] ? "✓ " : "") +
        ["入门", "普通", "困难"][Math.floor(i / 10)] +
        " · 第 " +
        (i + 1) +
        " 关"),
  );
  select.selectedIndex = level;
  $("#pushes").textContent = pushes + " 推";
  $<HTMLButtonElement>("#undo").disabled = !steps;
  $<HTMLButtonElement>("#undoPush").disabled = !pushes;
  const best = records[level];
  $("#tip").textContent = best
    ? "本关最佳 · " + best.steps + " 步 / " + best.pushes + " 推"
    : "把木箱推到星标处 · 可滑动或用方向键";
  if (board.boxes.some((p) => trapped(board, p)))
    $("#tip").textContent = "箱子卡在死角，试试撤回上次推箱。";
  ui.board.style.gridTemplateColumns = "repeat(" + board.size + ",1fr)";
  ui.board.innerHTML = [...board.map]
    .map(
      (c, i) =>
        '<div class="' +
        (c === "#" ? "wall" : c === "." ? "goal" : "") +
        '">' +
        (board.boxes.includes(i)
          ? trapped(board, i)
            ? '<i class="trapped"></i>'
            : "<i></i>"
          : i === board.player
            ? "<b></b>"
            : c === "."
              ? "★"
              : "") +
        "</div>",
    )
    .join("");
  if (done) {
    ui.finish();
    const actions: Record<string, () => void> = {};
    if (completed < levels.length)
      actions["下一关"] = () => {
        level =
          level + 1 < levels.length
            ? level + 1
            : levels.findIndex((_, i) => !records[i]);
        ui.restart();
      };
    actions["再玩本关"] = ui.restart;
    actions["选关"] = () => {
      ui.restart();
      select.focus();
    };
    ui.ask(
      completed === levels.length
        ? "全部通关！"
        : "第 " + (level + 1) + " 关完成",
      steps +
        " 步 · " +
        pushes +
        " 推　已完成 " +
        completed +
        " / " +
        levels.length,
      actions,
    );
  }
}
function step(dir: string) {
  if (ui.blocked() || !move(board, dir)) return;
  ui.start();
  path += dir;
  tone(won(board) ? "win" : "place");
  draw();
}
function rewind(next: string) {
  path = next;
  board = replay(level, path)!;
  draw();
}
$("#undo").onclick = () => rewind(path.slice(0, -1));
$("#undoPush").onclick = () => rewind(beforePush(level, path));
for (const [i, d] of [..."LUDR"].entries()) {
  const b = document.createElement("button");
  b.textContent = "←↑↓→"[i];
  b.setAttribute("aria-label", "左上下右"[i]);
  b.onclick = () => step(d);
  $(".pad").append(b);
}
window.addEventListener("keydown", (e) => {
  if (ui.blocked() || e.target === select || hasShortcutModifier(e)) return;
  const d = (
    {
      arrowleft: "L",
      arrowright: "R",
      arrowup: "U",
      arrowdown: "D",
      w: "U",
      s: "D",
      a: "L",
      d: "R",
      z: "Z",
    } as Record<string, string>
  )[e.key.toLowerCase()];
  if (d) {
    e.preventDefault();
    if (d === "Z") $("#undo").click();
    else step(d);
  }
});
let swipe: PointerEvent | undefined;
ui.board.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || ui.blocked()) return;
  ui.board.setPointerCapture(e.pointerId);
  swipe = e;
};
ui.board.onpointerup = (end) => {
  if (!swipe || end.pointerId !== swipe.pointerId) return;
  const x = end.clientX - swipe.clientX,
    y = end.clientY - swipe.clientY;
  swipe = undefined;
  if (Math.max(Math.abs(x), Math.abs(y)) > 12)
    step(Math.abs(x) > Math.abs(y) ? (x > 0 ? "R" : "L") : y > 0 ? "D" : "U");
};
ui.board.onpointercancel = (e) => {
  if (e.pointerId === swipe?.pointerId) swipe = undefined;
};
draw();
if (saved?.path) ui.resume();
