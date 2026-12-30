import { corners, legal, play, type Position } from "./rules.ts";

const limits = {
  expert: {
    timeMs: 350,
    midgameNodes: 40_000,
    endgameNodes: 250_000,
    endgameEmpties: 12,
    endgameDepth: 6,
    cache: 250_000,
  },
  master: {
    timeMs: 2_300,
    midgameNodes: 10_000_000,
    endgameNodes: 10_000_000,
    endgameEmpties: 16,
    endgameDepth: 10,
    cache: 65_536,
  },
};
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

function terminalScore(discs: number) {
  return Math.sign(discs) * winScore + discs;
}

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
function evaluate(
  { board, turn, options }: Position,
  empty: number,
  discs: number,
) {
  let frontier = 0;
  for (let at = 0; at < 64; at++) {
    const side = board[at];
    if (side && neighbors[at].some((near) => !board[near])) frontier += side;
  }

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

// Two bits per square pack each row into one 16-bit character.
function rowKey(board: number[], at: number) {
  return (
    ((board[at] + 1) << 14) |
    ((board[at + 1] + 1) << 12) |
    ((board[at + 2] + 1) << 10) |
    ((board[at + 3] + 1) << 8) |
    ((board[at + 4] + 1) << 6) |
    ((board[at + 5] + 1) << 4) |
    ((board[at + 6] + 1) << 2) |
    (board[at + 7] + 1)
  );
}

function positionKey({ board, turn }: Position) {
  return String.fromCharCode(
    rowKey(board, 0),
    rowKey(board, 8),
    rowKey(board, 16),
    rowKey(board, 24),
    rowKey(board, 32),
    rowKey(board, 40),
    rowKey(board, 48),
    rowKey(board, 56),
    turn + 1,
  );
}

type Entry = {
  depth: number;
  value: number;
  bound: "exact" | "lower" | "upper";
  move: number;
};
const stopped = Symbol("expert search limit");

export function chooseStrongMove(
  state: Position,
  mode: keyof typeof limits,
  maxDepth: number,
  budgetMs?: number,
) {
  if (state.options.length === 1) return state.options[0].at;

  const master = mode === "master";
  const limit = limits[mode];
  const empty = state.board.filter((side) => !side).length;
  // The four opening moves are symmetric on the initial board.
  if (
    master &&
    empty === 60 &&
    state.board[27] === -1 &&
    state.board[36] === -1 &&
    state.board[28] === 1 &&
    state.board[35] === 1
  )
    return state.options[0].at;

  const timeMs = master
    ? Math.min(budgetMs ?? limit.timeMs, 9_350)
    : limit.timeMs;
  const deadline = performance.now() + timeMs;
  const entries = new Map<string, Entry>();
  const endgame = empty <= (timeMs > 5_000 ? 18 : limit.endgameEmpties);
  const maxNodes = endgame ? limit.endgameNodes : limit.midgameNodes;
  let nodes = 0;
  function search(
    current: Position,
    free: number,
    discs: number,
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
    if (!current.turn) return terminalScore(discs);
    if (!depth) return evaluate(current, free, discs);
    if (free === 1)
      return terminalScore(
        discs + current.turn * (1 + 2 * current.options[0].flips.length),
      );

    const key = depth >= 2 ? positionKey(current) : "";
    const entry = entries.get(key);
    if (entry && entry.depth >= depth) {
      if (entry.bound === "exact") return entry.value;
      if (entry.bound === "lower" && entry.value >= beta) return entry.value;
      if (entry.bound === "upper" && entry.value <= alpha) return entry.value;
    }
    const startAlpha = alpha,
      startBeta = beta;
    const max = current.turn === 1;
    let best = max ? -Infinity : Infinity;
    let bestMove = current.options[0].at;
    // Reuse child positions to visit lower-mobility replies first in longer searches.
    const children =
      depth >= 5 && (depth === free || master)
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
      const next = children?.get(move.at) ?? play(current, move);
      const nextDiscs = discs + current.turn * (1 + 2 * move.flips.length);
      let value: number;
      if (master && depth > 1 && Number.isFinite(best) && beta - alpha > 0.5) {
        // After the first move, probe whether a reply could improve the current line.
        const pivot = max ? alpha : beta;
        value = search(
          next,
          free - 1,
          nextDiscs,
          depth - 1,
          max ? pivot : pivot - 0.5,
          max ? pivot + 0.5 : pivot,
        );
        if (value > alpha && value < beta)
          value = search(next, free - 1, nextDiscs, depth - 1, alpha, beta);
      } else value = search(next, free - 1, nextDiscs, depth - 1, alpha, beta);
      if (current.turn * value > current.turn * best) {
        best = value;
        bestMove = move.at;
        if (max) alpha = Math.max(alpha, best);
        else beta = Math.min(beta, best);
      }
      if (alpha >= beta) break;
    }
    if (key && (!entry || depth >= entry.depth)) {
      if (entries.size >= limit.cache && !entries.has(key)) {
        // Evict in batches to keep the worker's cache bounded during deep searches.
        let remaining = Math.floor(limit.cache / 8);
        for (const oldest of entries.keys()) {
          entries.delete(oldest);
          if (--remaining === 0) break;
        }
      }
      entries.set(key, {
        depth,
        value: best,
        bound:
          best <= startAlpha ? "upper" : best >= startBeta ? "lower" : "exact",
        move: bestMove,
      });
    }
    return best;
  }

  const rootKey = positionKey(state);
  const discs = state.board.reduce((sum, side) => sum + side, 0);
  const phaseDepth = empty > 38 ? 12 : empty > 24 ? 14 : maxDepth;
  const depth = Math.min(
    empty,
    endgame
      ? limit.endgameDepth + (empty > limit.endgameEmpties ? 2 : 0)
      : Math.min(phaseDepth, maxDepth),
  );
  let choice =
    state.options.find(({ at }) => corners.includes(at))?.at ??
    state.options[0].at;
  // Only replace the choice after the root search completes.
  try {
    for (let plies = 2; plies <= depth; plies++) {
      search(state, empty, discs, plies, -Infinity, Infinity);
      choice = entries.get(rootKey)!.move;
    }
    if (endgame && empty > depth) {
      search(state, empty, discs, empty, -Infinity, Infinity);
      choice = entries.get(rootKey)!.move;
    }
  } catch (error) {
    if (error !== stopped) throw error;
  }
  return choice;
}
