import { corners, legal, play, type Position } from "./rules.ts";

const endgameEmpties = 12;
const midgameNodes = 40_000;
const endgameNodes = 250_000;
const timeLimitMs = 350;
const winScore = 10_000;

const edges = [
  [0, 1, 2, 3, 4, 5, 6, 7],
  [0, 8, 16, 24, 32, 40, 48, 56],
  [7, 15, 23, 31, 39, 47, 55, 63],
  [56, 57, 58, 59, 60, 61, 62, 63],
];
const cornerNeighbors = [
  [1, 8, 9],
  [6, 15, 14],
  [48, 57, 49],
  [55, 62, 54],
];
const neighbors = Array.from({ length: 64 }, (_, at) => {
  const adjacent: number[] = [];
  for (const dy of [-1, 0, 1])
    for (const dx of [-1, 0, 1]) {
      if (!dx && !dy) continue;
      const x = (at % 8) + dx,
        y = Math.floor(at / 8) + dy;
      if (x >= 0 && x < 8 && y >= 0 && y < 8) adjacent.push(y * 8 + x);
    }
  return adjacent;
});

function stableEdges(board: number[]) {
  let stable = 0;
  for (const edge of edges) {
    const first = board[edge[0]],
      last = board[edge[7]];
    let left = 1,
      right = 6;
    while (first && left < 7 && board[edge[left]] === first) {
      stable += first;
      left++;
    }
    while (last && right >= left && board[edge[right]] === last) {
      stable += last;
      right--;
    }
  }
  return stable;
}

// Use black as the reference side, including positions after a forced pass.
function evaluate({ board, turn, options }: Position, empty: number) {
  let discs = 0,
    frontier = 0;
  for (let at = 0; at < 64; at++) {
    const side = board[at];
    discs += side;
    if (turn && side && neighbors[at].some((near) => !board[near]))
      frontier += side;
  }
  if (!turn) return Math.sign(discs) * winScore + discs;

  let cornerScore = 0;
  for (let i = 0; i < corners.length; i++) {
    const owner = board[corners[i]];
    if (owner) cornerScore += 115 * owner;
    else {
      const [side, vertical, diagonal] = cornerNeighbors[i];
      cornerScore -=
        12 * (board[side] + board[vertical]) + 45 * board[diagonal];
    }
  }
  const mobility = turn * (options.length - legal(board, -turn).length);
  // Early discs can limit mobility, while late discs decide the result.
  const discWeight = empty > 38 ? -2 : empty > 20 ? 0 : (21 - empty) / 2;
  const frontierWeight = empty > 16 ? 6 : 3;
  return (
    cornerScore +
    20 * stableEdges(board) +
    13 * mobility -
    frontierWeight * frontier +
    discWeight * discs
  );
}

type Entry = {
  depth: number;
  value: number;
  bound: "exact" | "lower" | "upper";
  move: number;
};
const stopped = Symbol("expert search limit");

export function chooseExpert(state: Position, maxDepth: number) {
  if (state.options.length === 1) return state.options[0].at;

  const deadline = performance.now() + timeLimitMs;
  const entries = new Map<string, Entry>();
  const empty = state.board.filter((side) => !side).length;
  const maxNodes = empty <= endgameEmpties ? endgameNodes : midgameNodes;
  let nodes = 0;
  function search(
    current: Position,
    free: number,
    depth: number,
    alpha: number,
    beta: number,
  ): number {
    nodes++;
    if (
      nodes >= maxNodes ||
      (nodes % 128 === 0 && performance.now() >= deadline)
    )
      throw stopped;
    if (!depth || !current.turn) return evaluate(current, free);

    const key = depth >= 2 ? current.board.join("") + ":" + current.turn : "";
    const entry = entries.get(key);
    if (entry && entry.depth >= depth) {
      if (entry.bound === "exact") return entry.value;
      if (entry.bound === "lower" && entry.value >= beta) return entry.value;
      if (entry.bound === "upper" && entry.value <= alpha) return entry.value;
    }
    const startAlpha = alpha,
      startBeta = beta;
    let best = current.turn === 1 ? -Infinity : Infinity;
    let bestMove = current.options[0].at;
    // Reuse child positions to visit lower-mobility replies first in the exact search.
    const children =
      depth === free && free >= 5
        ? new Map(current.options.map((move) => [move.at, play(current, move)]))
        : undefined;
    const priority = (at: number) => {
      if (at === entry?.move) return 128;
      const next = children?.get(at);
      const replies = next?.turn === -current.turn ? next.options.length : 0;
      return (corners.includes(at) ? 64 : 0) - replies;
    };
    const moves = current.options
      .slice()
      .sort((a, b) => priority(b.at) - priority(a.at));
    for (const move of moves) {
      const value = search(
        children?.get(move.at) ?? play(current, move),
        free - 1,
        depth - 1,
        alpha,
        beta,
      );
      if (current.turn * value > current.turn * best) {
        best = value;
        bestMove = move.at;
        if (current.turn === 1) alpha = Math.max(alpha, best);
        else beta = Math.min(beta, best);
      }
      if (alpha >= beta) break;
    }
    if (key && (!entry || depth >= entry.depth))
      entries.set(key, {
        depth,
        value: best,
        bound:
          best <= startAlpha ? "upper" : best >= startBeta ? "lower" : "exact",
        move: bestMove,
      });
    return best;
  }

  const rootKey = state.board.join("") + ":" + state.turn;
  const depth = Math.min(empty, empty <= endgameEmpties ? 6 : maxDepth);
  let choice =
    state.options.find(({ at }) => corners.includes(at))?.at ??
    state.options[0].at;
  // Only replace the choice after the root search completes.
  try {
    for (let plies = 2; plies <= depth; plies++) {
      search(state, empty, plies, -Infinity, Infinity);
      choice = entries.get(rootKey)!.move;
    }
    if (empty <= endgameEmpties && empty > depth) {
      search(state, empty, empty, -Infinity, Infinity);
      choice = entries.get(rootKey)!.move;
    }
  } catch (error) {
    if (error !== stopped) throw error;
  }
  return choice;
}
