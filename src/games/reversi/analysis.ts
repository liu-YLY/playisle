import { search } from "./ai.ts";
import { corners, legalCount, play, type Position } from "./rules.ts";

export type ReversiReason =
  | "win"
  | "loss"
  | "draw"
  | "corner"
  | "pass"
  | "corner-risk"
  | "mobility"
  | "shape";

export type ReversiCandidate = {
  p: number;
  score: number;
  reason: ReversiReason;
};

const searchPlies = 4;
const exactEndgame = 6;

function explain(p: number, next: Position, score: number): ReversiReason {
  if (!next.turn) return score > 0 ? "win" : score < 0 ? "loss" : "draw";
  if (corners.includes(p)) return "corner";
  if (next.passed) return "pass";
  if (next.options.some(({ at }) => corners.includes(at))) return "corner-risk";
  if (legalCount(next.board, -next.turn) > next.options.length)
    return "mobility";
  return "shape";
}

// Position and search both handle forced passes using the actual side to move.
export function analyze(state: Position): ReversiCandidate[] {
  if (!state.turn) return [];
  const empty = state.board.filter((n) => !n).length;
  const depth = empty <= exactEndgame ? empty : searchPlies;
  return state.options
    .map((move) => {
      const next = play(state, move);
      const value = search(next, depth - 1, -Infinity, Infinity);
      const score = state.turn === 1 ? value : 0 - value;
      return { p: move.at, score, reason: explain(move.at, next, score) };
    })
    .sort((a, b) => b.score - a.score || a.p - b.p)
    .slice(0, 5);
}
