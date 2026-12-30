import {
  corners,
  legalCount,
  type Move,
  play,
  type Position,
} from "./rules.ts";

const limits = {
  expert: {
    timeMs: 350,
    midgameNodes: 40_000,
    endgameNodes: 250_000,
    endgameEmpties: 12,
    endgameDepth: 6,
  },
  master: {
    timeMs: 2_300,
    midgameNodes: 10_000_000,
    endgameNodes: 10_000_000,
    endgameEmpties: 16,
    endgameDepth: 10,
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
    if (!side) continue;
    const near = neighbors[at];
    for (let i = 0; i < near.length; i++)
      if (!board[near[i]]) {
        frontier += side;
        break;
      }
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
  const mobility = turn * (options.length - legalCount(board, -turn));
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

// Zobrist 双 32 位哈希：64 格 × 两色，固定种子 xorshift32 可复现
const zobrist1 = new Uint32Array(128);
const zobrist2 = new Uint32Array(128);
const sideKey1 = 0x85ebca6b;
const sideKey2 = 0xc2b2ae35;
{
  let seed = 0x9e3779b9;
  const next = () => {
    seed ^= seed << 13;
    seed |= 0;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    seed |= 0;
    return seed >>> 0;
  };
  for (let i = 0; i < 128; i++) {
    zobrist1[i] = next();
    zobrist2[i] = next();
  }
}
// 置换表：2^18 槽定长数组（约 3.1MB/Worker），替代原来的字符串键 Map
const TT_BITS = 18;
const TT_SIZE = 1 << TT_BITS;
const TT_MASK = TT_SIZE - 1;
const ttKey1 = new Uint32Array(TT_SIZE);
const ttKey2 = new Uint32Array(TT_SIZE);
const ttValue = new Int16Array(TT_SIZE);
const ttDepth = new Uint8Array(TT_SIZE);
const ttMeta = new Uint8Array(TT_SIZE); // 0 空；否则 (bound<<6)|move，1 精确 / 2 下界 / 3 上界
const stopped = Symbol("expert search limit");

function nextHash(
  hash1: number,
  hash2: number,
  side: number,
  move: Move,
): [number, number] {
  const own = side === 1 ? 0 : 1;
  const other = 1 - own;
  let h1 = hash1 ^ zobrist1[move.at * 2 + own];
  let h2 = hash2 ^ zobrist2[move.at * 2 + own];
  for (const at of move.flips) {
    h1 ^= zobrist1[at * 2 + other] ^ zobrist1[at * 2 + own];
    h2 ^= zobrist2[at * 2 + other] ^ zobrist2[at * 2 + own];
  }
  return [h1 >>> 0, h2 >>> 0];
}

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
  ttMeta.fill(0); // 每步搜索从空表开始，与原先每步新建 Map 等价
  let hash1 = 0;
  let hash2 = 0;
  for (let at = 0; at < 64; at++) {
    const side = state.board[at];
    if (!side) continue;
    const zi = at * 2 + (side === 1 ? 0 : 1);
    hash1 = (hash1 ^ zobrist1[zi]) >>> 0;
    hash2 = (hash2 ^ zobrist2[zi]) >>> 0;
  }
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
    h1: number,
    h2: number,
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

    let ttSlot = -1;
    let ttKeyA = 0;
    let ttKeyB = 0;
    let ttMove = -1;
    if (depth >= 2) {
      ttKeyA = (h1 ^ (current.turn === -1 ? sideKey1 : 0)) >>> 0;
      ttKeyB = (h2 ^ (current.turn === -1 ? sideKey2 : 0)) >>> 0;
      ttSlot = ttKeyA & TT_MASK;
      const meta = ttMeta[ttSlot];
      if (meta && ttKey1[ttSlot] === ttKeyA && ttKey2[ttSlot] === ttKeyB) {
        ttMove = meta & 63;
        if (ttDepth[ttSlot] >= depth) {
          const value = ttValue[ttSlot];
          const bound = meta >> 6;
          if (bound === 1) return value;
          if (bound === 2 && value >= beta) return value;
          if (bound === 3 && value <= alpha) return value;
        }
      }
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
      if (at === ttMove) return 128;
      const next = children?.get(at);
      const replies = next?.turn === -current.turn ? next.options.length : 0;
      return (corners.includes(at) ? 64 : 0) - replies;
    };
    const moves = current.options
      .slice()
      .sort((a, b) => priority(b.at) - priority(a.at));
    for (const move of moves) {
      const next = children?.get(move.at) ?? play(current, move);
      const [nh1, nh2] = nextHash(h1, h2, current.turn, move);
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
          nh1,
          nh2,
        );
        if (value > alpha && value < beta)
          value = search(
            next,
            free - 1,
            nextDiscs,
            depth - 1,
            alpha,
            beta,
            nh1,
            nh2,
          );
      } else
        value = search(
          next,
          free - 1,
          nextDiscs,
          depth - 1,
          alpha,
          beta,
          nh1,
          nh2,
        );
      if (current.turn * value > current.turn * best) {
        best = value;
        bestMove = move.at;
        if (max) alpha = Math.max(alpha, best);
        else beta = Math.min(beta, best);
      }
      if (alpha >= beta) break;
    }
    if (depth >= 2) {
      const same =
        ttMeta[ttSlot] !== 0 &&
        ttKey1[ttSlot] === ttKeyA &&
        ttKey2[ttSlot] === ttKeyB;
      if (!same || depth >= ttDepth[ttSlot]) {
        ttKey1[ttSlot] = ttKeyA;
        ttKey2[ttSlot] = ttKeyB;
        ttValue[ttSlot] = best;
        ttDepth[ttSlot] = depth;
        const bound = best <= startAlpha ? 3 : best >= startBeta ? 2 : 1;
        ttMeta[ttSlot] = (bound << 6) | bestMove;
      }
    }
    return best;
  }

  const rootKeyA = (hash1 ^ (state.turn === -1 ? sideKey1 : 0)) >>> 0;
  const rootSlot = rootKeyA & TT_MASK;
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
      search(state, empty, discs, plies, -Infinity, Infinity, hash1, hash2);
      choice = ttMeta[rootSlot] & 63;
    }
    if (endgame && empty > depth) {
      search(state, empty, discs, empty, -Infinity, Infinity, hash1, hash2);
      choice = ttMeta[rootSlot] & 63;
    }
  } catch (error) {
    if (error !== stopped) throw error;
  }
  return choice;
}
