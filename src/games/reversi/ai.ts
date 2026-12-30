import { chooseStrongMove } from "./expert.ts";
import { legalCount, play, type Position } from "./rules.ts";
export const depths: Record<string, number> = {
  casual: 1,
  classic: 2,
  advanced: 3,
  hard: 4,
  expert: 8,
  master: 16,
};
// Corner and edge weights in board order.
// prettier-ignore
const table = [
   110, -24,  12,   6,   6,  12, -24, 110,
   -24, -42,  -4,  -4,  -4,  -4, -42, -24,
    12,  -4,   6,   2,   2,   6,  -4,  12,
     6,  -4,   2,   1,   1,   2,  -4,   6,
     6,  -4,   2,   1,   1,   2,  -4,   6,
    12,  -4,   6,   2,   2,   6,  -4,  12,
   -24, -42,  -4,  -4,  -4,  -4, -42, -24,
   110, -24,  12,   6,   6,  12, -24, 110,
];
// Evaluate from black's perspective even after a forced pass.
function evaluate({ board, options, turn }: Position) {
  let stones = 0,
    weight = 0,
    empty = 0;
  for (let i = 0; i < 64; i++) {
    const n = board[i];
    if (!n) {
      empty++;
      continue;
    }
    stones += n;
    weight += n * table[i];
  }
  if (!turn) return Math.sign(stones) * 10000 + stones;
  const mobility = turn * (options.length - legalCount(board, -turn));
  return weight + mobility * 7 + stones * (empty < 12 ? 6 : empty < 24 ? 1 : 0);
}
export function search(
  state: Position,
  depth: number,
  alpha: number,
  beta: number,
) {
  if (!state.turn || !depth) return evaluate(state);
  const max = state.turn === 1;
  let best = max ? -Infinity : Infinity;
  const sorted = state.options
    .slice()
    .sort((a, b) => table[b.at] - table[a.at]);
  for (const move of sorted) {
    const value = search(play(state, move), depth - 1, alpha, beta);
    if (max) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, best);
    }
    if (alpha >= beta) break;
  }
  return best;
}
export function choose(state: Position, mode: string, budgetMs?: number) {
  if (mode === "expert" || mode === "master")
    return chooseStrongMove(state, mode, depths[mode], budgetMs);
  const { options, turn } = state;
  if (mode === "intro")
    return options[Math.floor(Math.random() * options.length)].at;
  if (mode === "easy")
    return options.reduce((best, m) =>
      m.flips.length > best.flips.length ? m : best,
    ).at;
  let best = -Infinity,
    at = options[0].at;
  for (const move of options
    .slice()
    .sort((a, b) => table[b.at] - table[a.at])) {
    const value =
      turn *
      search(
        play(state, move),
        depths[mode] - 1,
        turn === 1 ? best : -Infinity,
        turn === 1 ? Infinity : -best,
      );
    if (value > best) {
      best = value;
      at = move.at;
    }
  }
  return at;
}
