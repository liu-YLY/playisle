import { formatTime } from "../../platform/catalog";
import {
  completeDaily,
  completion,
  dailySeed,
  refreshAtMidnight,
} from "../../platform/daily";
import { dateKey } from "../../platform/statistics";
import { $, tone } from "../../shared/ui/base";
import { type Frame, review } from "../../shared/ui/board-match";
import { page } from "../../shared/ui/game";
import { gomokuBoard } from "./board";
import { dailyPuzzle } from "./daily-puzzles";
import { cells, coordinate, line } from "./rules";

const id = "gomoku";
const date = dateKey(new Date());
const seed = dailySeed(date);
const puzzle = dailyPuzzle(date);
const white = puzzle.moves.length % 2 === 1;
const limit = (puzzle.solution.length + 1) / 2;
const goal =
  (white ? "你执白" : "你执黑") +
  (limit === 1 ? " · 一手成五" : ` · ${limit} 手内连续冲四成五`);
let moves = puzzle.moves;
let won: number[] | undefined;
let assisted = false;
let elapsed = 0;
let since: number | undefined;

function suspend() {
  if (since === undefined) return;
  elapsed += performance.now() - since;
  since = undefined;
}
function resume() {
  if (!won && !document.hidden) since ??= performance.now();
}
function reset() {
  moves = puzzle.moves;
  won = undefined;
  assisted = false;
  elapsed = 0;
  since = undefined;
  paint();
  resume();
}

const ui = page(
  id,
  goal,
  "每天一道战术残局，使用自由规则。在指定手数内成五。多手题要连续冲四，电脑会自动防守。可以随时查看逐手解法，查看后本次通关标记为使用提示。",
  reset,
  { practice: true, suspend, resume, review: showSolution },
);
$("#best").parentElement!.hidden = true;
ui.board.insertAdjacentHTML(
  "beforebegin",
  `<div class="players"><b id="black">${white ? "电脑" : "你"}</b><span id="daily-title"></span><b id="white">${white ? "你" : "电脑"}</b></div>`,
);
$("#tip").insertAdjacentHTML(
  "afterend",
  '<div class="gameActions"><button id="daily-solution">查看解法</button></div>',
);
$(".controls").insertAdjacentHTML(
  "afterend",
  '<div class="matchTools matchSettings"><a href="?">返回对局</a></div>',
);
$("#daily-solution").onclick = () => {
  if (!won) {
    assisted = true;
    paint();
  }
  showSolution();
};
const board = gomokuBoard(ui.board, put);

function paint() {
  $("#daily-title").textContent =
    `每日关卡 ${date.slice(5)}` + (completion(id, seed) ? " · 已通关" : "");
  $("#tip").textContent = won
    ? "挑战完成"
    : goal + (assisted ? " · 已看解法" : "");
  const ply = moves.length - puzzle.moves.length;
  ui.update(Math.ceil(ply / 2), null, false);
  board.draw(moves, !!won, false, won);
}

function put(at: number) {
  if (won || ui.blocked() || moves.includes(at)) return;
  const ply = moves.length - puzzle.moves.length;
  const next = [...moves, at];
  if (ply === puzzle.solution.length - 1) {
    // Either winning end is valid if the defender can only cover one of them.
    won = line(cells(next), at);
    if (!won) {
      $("#tip").textContent = "这一手没有成五，请换个落点。";
      return;
    }
    moves = next;
    suspend();
    const seconds = Math.max(1, Math.ceil(elapsed / 1000));
    completeDaily(id, seed, seconds, assisted);
    tone("win");
    paint();
    ui.end(
      "每日关卡通关",
      `${limit} 手成五 · 用时 ${formatTime(seconds)}` +
        (assisted ? " · 已看解法" : ""),
    );
  } else if (at === puzzle.solution[ply]) {
    moves = [...next, puzzle.solution[ply + 1]];
    tone("place");
    paint();
  } else {
    $("#tip").textContent = "这一步无法连续冲四取胜，请换个落点。";
  }
}

function showSolution(back?: () => void) {
  const { moves, solution } = puzzle;
  const frames: Frame[] = [{ cells: cells(moves), label: "题面" }];
  solution.forEach((at, i) => {
    const tactic =
      i === solution.length - 1
        ? "连成五子"
        : i === solution.length - 3
          ? "留下两个成五点"
          : i % 2 === 0
            ? "冲四，迫使对手堵截"
            : "防守，挡住一个成五点";
    frames.push({
      cells: cells([...moves, ...solution.slice(0, i + 1)]),
      last: at,
      label: `${(moves.length + i) % 2 ? "白" : "黑"} ${coordinate(at)} · ${tactic}`,
    });
  });
  review(ui, frames, back);
}

paint();
resume();
document.addEventListener("visibilitychange", () => {
  if (!ui.blocked()) resume();
});
refreshAtMidnight();
