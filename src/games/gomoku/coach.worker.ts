import { analyze, analyzeMove } from "./analysis";
import { estimate } from "./odds";
import { cells, choose, line } from "./rules";
import type { ReviewPoint } from "./review-coach";

type Query = { moves: number[]; restricted: boolean; review?: true };

function current(
  moves: number[],
  restricted: boolean,
  ranked: ReturnType<typeof analyze>,
) {
  if (!ranked.length) return undefined;
  const p = choose(moves, "normal", moves.length % 2 === 0, restricted);
  const normal =
    ranked.find((c) => c.p === p) ?? analyzeMove(moves, restricted, p);
  return normal && estimate(normal, moves, restricted);
}
function review(moves: number[], restricted: boolean) {
  const last = moves.length;
  const step = Math.max(1, Math.ceil(last / 28));
  const points: ReviewPoint[] = [];
  for (let i = 0; i <= last; i += 1) {
    if (i % step && i !== last && i !== last - 1) continue;
    const path = moves.slice(0, i);
    const ranked = analyze(path, restricted);
    const odds = current(path, restricted, ranked);
    const toMove = i % 2 === 0 ? "黑" : "白";
    const terminal = i === last && line(cells(path), path.at(-1)!);
    const black = terminal
      ? i % 2
        ? 100
        : 0
      : odds && (i % 2 ? 100 - odds.win - odds.draw : odds.win);
    const best = ranked[0];
    const actual =
      i === last
        ? undefined
        : (ranked.find(({ p }) => p === moves[i]) ??
          analyzeMove(path, restricted, moves[i]));
    const over = best && estimate(best, path, restricted);
    const under = actual && estimate(actual, path, restricted);
    let note: string | undefined;
    if (best && actual && actual.p !== best.p) {
      if (best.reason === "win" && actual.reason !== "win")
        note = toMove + "方错过立即成五";
      else if (actual.reason === "loss" && best.reason !== "loss")
        note = toMove + "方未挡住下一手成五";
      else if (over && under && over.win - under.win >= 20)
        note =
          toMove +
          "方落子后的参考胜率低 " +
          (over.win - under.win) +
          " 个百分点";
    }
    points.push({ move: i, black, note });
  }
  return points;
}

self.onmessage = ({ data }: MessageEvent<Query>) => {
  const { moves, restricted } = data;
  if (data.review) {
    self.postMessage(review(moves, restricted));
    return;
  }
  const ranked = analyze(moves, restricted);
  const odds = current(moves, restricted, ranked);
  const note = odds
    ? (moves.length % 2 ? "白" : "黑") +
      "方按三级策略走时，参考胜率 " +
      odds.win +
      "%，和棋 " +
      odds.draw +
      "%。"
    : "";
  self.postMessage({
    candidates: ranked.map((candidate) => ({
      ...candidate,
      estimatedWin: estimate(candidate, moves, restricted)?.win,
    })),
    note,
  });
};
