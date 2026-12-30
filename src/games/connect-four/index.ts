import { computerTurn } from "../../platform/computer-turn";
import { hasShortcutModifier } from "../../shared/input/keyboard";
import { page } from "../../shared/ui/game";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { modeBar, selectMode } from "../../shared/ui/modes";
import { choose, depths, fresh, play } from "./rules";
import "./style.css";
const mode = selectMode("connect-four");
const saved = read<ReturnType<typeof fresh> | null>(
  key("connect-four", "run", mode),
  null,
);
const scores = key("connect-four", "results", mode);
let totals = read(scores, {
  win: 0,
  loss: 0,
  draw: 0,
});
let run = saved ?? fresh(),
  finished = false;
const computer = computerTurn();
const ui = page(
  "connect-four",
  "点任意一列落子，你先手。",
  "你用红棋，电脑用黄棋。点击一列，棋子会落到该列最低的空位。横、竖或斜向先连成四颗的一方获胜。也可以用数字键 1 到 7 选列。",
  reset,
  { mode, suspend: computer.cancel, resume: schedule },
);
modeBar("connect-four", mode, ui.board, computer.cancel);
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="legend"><span>你</span><b id="results"></b><span>电脑</span></div>',
);
const columns = Array.from({ length: 7 }, (_, i) => {
  const b = document.createElement("button");
  b.onclick = () => move(i, 1);
  b.setAttribute("aria-label", "第 " + (i + 1) + " 列");
  for (let j = 0; j < 6; j++) b.append(document.createElement("span"));
  ui.board.append(b);
  return b;
});
function reset() {
  computer.cancel();
  run = fresh();
  finished = false;
  paint();
  ui.update(0, null, false);
}
function paint(last = -1, line: number[] = []) {
  $("#results").textContent =
    `${totals.win} 胜 · ${totals.draw} 平 · ${totals.loss} 负`;
  const thinking = run.moves % 2 === 1;
  $("#tip").textContent = finished
    ? "本局结束"
    : thinking
      ? "电脑正在思考…"
      : "轮到你了，点一列落下红棋。";
  columns.forEach((b, x) => {
    b.disabled = finished || thinking || !!run.cells[x];
    Array.from(b.children).forEach((el, y) => {
      const i = x + y * 7;
      el.className =
        ["empty", "red", "gold"][run.cells[i]] +
        (line.includes(i) ? " connected" : "") +
        (i === last ? " landed" : "");
    });
  });
}
function schedule() {
  if (finished || run.moves % 2 === 0 || ui.blocked()) return;
  computer.schedule(
    () => {
      if (depths[mode] < 6) return choose(run.cells, mode);
      const worker = new Worker(new URL("./ai.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.postMessage({ cells: run.cells, mode });
      return worker;
    },
    (col) => move(col, 2),
  );
}
function move(col: number, player: number) {
  if (finished || ui.blocked()) return;
  const result = play(run, col, player);
  if (!result) return;
  ui.start();
  const { i, outcome, line } = result;
  tone(player === 2);
  if (outcome !== "playing") {
    finished = true;
    totals = read(scores, totals);
    totals[outcome]++;
    write(scores, totals);
    ui.update(run.moves, null, true, totals.win);
    paint(i, line);
    ui.end(
      { win: "你赢了！", loss: "电脑获胜", draw: "平局" }[outcome],
      `本局共 ${run.moves} 手 · ${$("#results").textContent}`,
    );
    return;
  }
  paint(i);
  ui.update(run.moves, run, false);
  schedule();
}
window.onkeydown = (e) => {
  if (e.target instanceof HTMLSelectElement) return;
  if (!e.repeat && !hasShortcutModifier(e) && /^[1-7]$/.test(e.key))
    move(Number(e.key) - 1, 1);
};
paint();
if (saved) {
  ui.update(run.moves, run, false);
  ui.resume();
}
