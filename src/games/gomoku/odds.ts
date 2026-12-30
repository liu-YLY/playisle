import {
  analyze,
  analyzeMove,
  type GomokuCandidate,
  normalCandidate,
} from "./analysis.ts";
import data from "./odds-data.json" with { type: "json" };
import { oddsBin } from "./odds-bins.ts";
import { cells, line, noBlackMove, side } from "./rules.ts";

export function estimate(
  candidate: GomokuCandidate,
  moves: number[],
  restricted: boolean,
) {
  if (candidate.reason === "win") return { win: 100, draw: 0 };
  if (candidate.reason === "loss") return { win: 0, draw: 0 };
  if (candidate.reason === "draw") return { win: 0, draw: 100 };
  const { rates, draws, counts } =
    data.model[Number(restricted) * 2 + (moves.length % 2)];
  const i = oddsBin(candidate.score);
  return counts[i] >= 12 ? { win: rates[i], draw: draws[i] } : undefined;
}

export function estimatePolicy(
  candidate: GomokuCandidate,
  moves: number[],
  restricted: boolean,
) {
  const { policyBrier, policyBaseline } =
    data.report[Number(restricted) * 2 + (moves.length % 2)];
  return policyBrier < policyBaseline
    ? estimate(candidate, moves, restricted)
    : undefined;
}

export type ReviewPoint = { move: number; black?: number; note?: string };

export function currentOdds(
  moves: number[],
  restricted: boolean,
  ranked: ReturnType<typeof analyze>,
) {
  const normal = normalCandidate(moves, restricted, ranked);
  return normal && estimatePolicy(normal, moves, restricted);
}
export function reviewOdds(moves: number[], restricted: boolean) {
  const last = moves.length;
  const interval = Math.max(1, Math.ceil(last / 28));
  // With an even interval the chart would only sample one side to move.
  const step = interval % 2 ? interval : interval + 1;
  const points: ReviewPoint[] = [];
  for (let i = 0; i <= last; i += 1) {
    if (i % step && i !== last && i !== last - 1) continue;
    const path = moves.slice(0, i);
    const ranked = analyze(path, restricted);
    const odds = currentOdds(path, restricted, ranked);
    const toMove = i % 2 === 0 ? "黑" : "白";
    const grid = cells(path);
    const won = i === last && line(grid, path.at(-1)!);
    const draw =
      i === last &&
      !won &&
      (i === side * side || (restricted && i % 2 === 0 && noBlackMove(grid)));
    const black = won
      ? (i % 2) * 100
      : draw
        ? 0
        : odds && (i % 2 ? 100 - odds.win - odds.draw : odds.win);
    const best = ranked[0];
    const listed = ranked.find(({ p }) => p === moves[i]);
    const actual =
      i === last
        ? undefined
        : (listed ?? analyzeMove(path, restricted, moves[i]));
    const over = best && estimate(best, path, restricted);
    const under = listed && estimate(listed, path, restricted);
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
    points.push({ move: i, black, note: draw ? "本局和棋" : note });
  }
  return points;
}
