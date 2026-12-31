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
import type { DailyMode } from "./manifest";
import { cells, coordinate, line } from "./rules";

export function startDaily(mode: DailyMode) {
  const id = "gomoku";
  const date = dateKey(new Date());
  const seed = dailySeed(date);
  const puzzle = dailyPuzzle(date, mode);
  const hard = mode === "daily-hard";
  const white = puzzle.moves.length % 2 === 1;
  const limit = (puzzle.solution.length + 1) / 2;
  const goal =
    (white ? "你执白" : "你执黑") +
    (limit === 1
      ? " · 一手成五"
      : puzzle.defense
        ? ` · ${limit} 手内成五`
        : ` · ${limit} 手内连续冲四成五`);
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
    "每天每档各一道自由规则战术题，可以不限次数重试。普通题以成五和冲四为主。困难题需要四至五手，部分题要先挡住对手的成五点，再连续冲四。电脑会自动应对，查看解法后本次通关标记为使用提示。",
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
    `<div class="gameActions"><nav class="matchTools dailyModes" aria-label="每日关卡难度">
      <a href="?mode=daily"${hard ? "" : ' aria-current="page"'}>普通</a>
      <a href="?mode=daily-hard"${hard ? ' aria-current="page"' : ""}>困难</a>
    </nav><button id="daily-solution">查看解法</button></div>`,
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
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    ".dailyModes a",
  )) {
    link.onclick = (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      if (link.hasAttribute("aria-current")) {
        event.preventDefault();
        return;
      }
      if (!won && moves.length > puzzle.moves.length) {
        event.preventDefault();
        ui.confirmSwitch("切换关卡难度？", "切换会放弃本次解题进度。", () =>
          location.assign(link.href),
        );
      }
    };
  }

  function paint() {
    $("#daily-title").textContent =
      `${hard ? "困难" : "每日关卡"} ${date.slice(5)}` +
      (completion(id, seed, mode) ? " · 已通关" : "");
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
      completeDaily(id, seed, seconds, assisted, mode);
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
      $("#tip").textContent =
        ply === 0 && puzzle.defense
          ? "这一步挡不住对手成五，请换个落点。"
          : "这一步无法连续冲四取胜，请换个落点。";
    }
  }

  function tactic(i: number) {
    if (i === puzzle.solution.length - 1) return "连成五子";
    if (i === 0 && puzzle.defense) return "先挡住对手的成五点";
    if (i === 1 && puzzle.defense) return "对手落子，开始寻找反击";
    if (i % 2 === 1) return "防守，挡住一个成五点";
    return i === puzzle.solution.length - 3
      ? "留下两个成五点"
      : "冲四，迫使对手堵截";
  }

  function showSolution(back?: () => void) {
    const { moves, solution } = puzzle;
    const frames: Frame[] = [{ cells: cells(moves), label: "题面" }];
    solution.forEach((at, i) => {
      frames.push({
        cells: cells([...moves, ...solution.slice(0, i + 1)]),
        last: at,
        label: `${(moves.length + i) % 2 ? "白" : "黑"} ${coordinate(at)} · ${tactic(i)}`,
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
}
