import { computerTurn } from "../../platform/computer-turn";
import { hasShortcutModifier } from "../../shared/input/keyboard";
import { coachPanel } from "../../shared/ui/coach";
import { page } from "../../shared/ui/game";
import { thinkingControl } from "../../shared/ui/thinking";
import { $, key, read, tone, write } from "../../shared/ui/base";
import {
  type Frame,
  match,
  review,
  type Settings,
} from "../../shared/ui/board-match";
import type { ConnectFourReason } from "./analysis";
import { choose, fresh, fromDrops, play, puzzles, rewind } from "./rules";
import "../../shared/ui/coach.css";
import "./style.css";
const id = "connect-four";
type Run = ReturnType<typeof fresh> & Settings & { drops?: number[] };
const { mode, local, saved, settings, puzzle, coach, mount, answer } =
  match<Run>(id, puzzles, true);
const scores = key(id, "results", mode);
let totals = coach
  ? { win: 0, loss: 0, draw: 0 }
  : read(scores, { win: 0, loss: 0, draw: 0 });
const start = () => (puzzle ? fromDrops(puzzle.moves)! : fresh());
let run = saved ?? start(),
  drops = saved?.drops ?? [],
  finished = false;
const computer = computerTurn();
const ui = page(
  id,
  "",
  "点击列或按数字键 1–7 落子，红先黄后，横、竖、斜向连四获胜。人机悔棋回到自己上次落子前，双人撤一手。旧存档从续玩位置开始记录棋谱。",
  reset,
  {
    mode,
    practice: !!puzzle || coach,
    suspend: cancel,
    resume: schedule,
    review: openReview,
  },
);
mount(ui, cancel, () => run.moves > 0);
const limit =
  !puzzle && mode === "master"
    ? thinkingControl(() => {
        computer.cancel();
        schedule();
      })
    : undefined;
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<div class="legend"><span id="red"></span><b id="results"></b><span id="gold"></span></div>',
);
ui.board.insertAdjacentHTML(
  "afterend",
  '<div class="gameActions"><button id="undo">悔棋</button><button id="review">复盘</button></div>',
);
const back = $<HTMLButtonElement>("#undo"),
  inspect = $<HTMLButtonElement>("#review");
const columns = Array.from({ length: 7 }, (_, i) => {
  const b = document.createElement("button");
  b.onclick = () => move(i, false);
  b.setAttribute("aria-label", "第 " + (i + 1) + " 列");
  for (let j = 0; j < 6; j++) b.append(document.createElement("span"));
  ui.board.append(b);
  return b;
});
const analysisEngine = coach
  ? coachPanel<{ cells: number[]; player: 1 | 2 }, ConnectFourReason>(
      ui.board,
      () =>
        new Worker(new URL("./coach.worker.ts", import.meta.url), {
          type: "module",
        }),
      (column) => columns[column],
      (column) => "第 " + (column + 1) + " 列",
      {
        win: "立即连成四颗",
        block: "挡住对手的成四点",
        fork: "留下两个或以上的成四点",
        threat: "留下下一手成四点",
        shape: "后续攻防的局势比较",
        loss: "对手下一手可连成四颗",
        draw: "落子后棋盘填满",
      },
    )
  : undefined;
function cancel() {
  computer.cancel();
  analysisEngine?.clear(finished ? "本局结束。" : undefined);
}
function turn(): 1 | 2 {
  return run.moves % 2 === 0 ? 1 : 2;
}
function thinking() {
  return !puzzle && !local && turn() === (settings.second ? 1 : 2);
}
function reset() {
  cancel();
  run = start();
  drops = [];
  finished = false;
  paint();
  ui.update(run.moves, null, false);
  schedule();
}
function undoCount() {
  return local || thinking() ? 1 : 2;
}
function paint(last = -1, line: number[] = []) {
  $("#red").textContent =
    local || puzzle ? "红方" : settings.second ? "电脑" : "你";
  $("#gold").textContent =
    local || puzzle ? "黄方" : settings.second ? "你" : "电脑";
  $("#results").textContent = puzzle
    ? "残局练习"
    : coach
      ? "陪练 · 本局不计战绩"
      : local
        ? `红胜 ${totals.win} · 平 ${totals.draw} · 黄胜 ${totals.loss}`
        : `${totals.win} 胜 · ${totals.draw} 平 · ${totals.loss} 负`;
  $("#tip").textContent = puzzle
    ? puzzle.goal
    : finished
      ? "本局结束"
      : thinking()
        ? "电脑正在思考…"
        : local
          ? turn() === 1
            ? "红方落子"
            : "黄方落子"
          : settings.second
            ? "轮到你了，点一列落下黄棋。"
            : "轮到你了，点一列落下红棋。";
  back.disabled = finished || drops.length < undoCount();
  inspect.disabled = !drops.length;
  if (puzzle) back.parentElement!.hidden = true;
  columns.forEach((b, x) => {
    b.disabled = finished || thinking() || !!run.cells[x];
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
  if (finished || ui.blocked()) return;
  if (!thinking()) {
    analysisEngine?.analyze({ cells: run.cells, player: turn() });
    return;
  }
  analysisEngine?.clear("电脑思考中…");
  const board = settings.second
    ? run.cells.map((n) => (n ? 3 - n : 0))
    : run.cells;
  computer.schedule(
    () => {
      if (mode !== "hard" && mode !== "expert" && mode !== "master")
        return choose(board, mode);
      const worker = new Worker(new URL("./ai.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.postMessage({ cells: board, mode, budgetMs: limit?.engineMs() });
      return worker;
    },
    (col) => move(col, true),
    () => choose(board, "classic"),
    limit?.turnMs(),
  );
}
function save() {
  ui.update(
    run.moves,
    run.moves
      ? {
          cells: run.cells,
          moves: run.moves,
          ...settings,
          ...(drops.length ? { drops } : {}),
        }
      : null,
    false,
  );
}
function move(col: number, ai: boolean) {
  if (finished || ui.blocked() || ai !== thinking() || run.cells[col]) return;
  if (puzzle) {
    answer(ui, col, () => {
      const s = { cells: run.cells.slice(), moves: run.moves };
      const { i } = play(s, puzzle.solution, turn())!;
      return { cells: s.cells, last: i, label: puzzle.detail };
    });
    return;
  }
  const player = turn();
  const result = play(run, col, player);
  if (!result) return;
  analysisEngine?.clear();
  drops.push(col);
  ui.start();
  const { i, outcome, line } = result;
  if (outcome !== "playing") {
    finished = true;
    const resultKey =
      outcome === "draw"
        ? "draw"
        : (local ? player === 1 : !ai)
          ? "win"
          : "loss";
    tone(local && resultKey !== "draw" ? "win" : resultKey);
    if (!coach) {
      totals = read(scores, totals);
      totals[resultKey]++;
      write(scores, totals);
    }
    ui.update(run.moves, null, true, totals.win);
    paint(i, line);
    ui.end(
      resultKey === "draw"
        ? "平局"
        : local
          ? player === 1
            ? "红方胜！"
            : "黄方胜！"
          : ai
            ? "电脑获胜"
            : "你赢了！",
      `本局共 ${run.moves} 手 · ${$("#results").textContent}`,
    );
    return;
  }
  tone("place");
  paint(i);
  save();
  schedule();
}
back.onclick = () => {
  cancel();
  const n = undoCount();
  run.cells = rewind(run.cells, run.moves, drops.splice(-n))!;
  run.moves -= n;
  paint();
  save();
  if (coach) schedule();
};
function openReview(done?: () => void) {
  const base = run.moves - drops.length;
  const s = { cells: rewind(run.cells, run.moves, drops)!, moves: base };
  const frames: Frame[] = [
    { cells: s.cells.slice(), label: base ? "旧档起点 · 此前无棋谱" : "开局" },
  ];
  for (const col of drops) {
    const player = 1 + (s.moves % 2);
    const { i } = play(s, col, player)!;
    frames.push({
      cells: s.cells.slice(),
      last: i,
      label: (player === 1 ? "红" : "黄") + "方 · 第 " + (col + 1) + " 列",
    });
  }
  review(ui, frames, done, base);
}
inspect.onclick = () => openReview();
window.onkeydown = (e) => {
  if (e.target instanceof HTMLSelectElement) return;
  if (!e.repeat && !hasShortcutModifier(e) && /^[1-7]$/.test(e.key))
    move(Number(e.key) - 1, false);
};
paint();
if (coach) schedule();
if (saved) {
  ui.update(run.moves, saved, false);
  ui.resume();
} else if (puzzle) ui.update(run.moves, null, false);
