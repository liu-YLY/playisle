import {
  adj,
  flip,
  flipsFor,
  gen,
  legalMoves,
  neighborMask,
  popcount,
  stableEdges,
} from "./bitboard.ts";
import { corners, type Position } from "./rules.ts";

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

const cornerNeighbors = [
  [1, 8, 9],
  [6, 15, 14],
  [48, 57, 49],
  [55, 62, 54],
];

function terminalScore(discs: number) {
  return Math.sign(discs) * winScore + discs;
}

function cellValue(bl: number, bh: number, wl: number, wh: number, at: number) {
  if (at < 32) {
    const bit = 1 << at;
    if (bl & bit) return 1;
    if (wl & bit) return -1;
  } else {
    const bit = 1 << (at - 32);
    if (bh & bit) return 1;
    if (wh & bit) return -1;
  }
  return 0;
}

// 与数组版评估完全同口径，只把棋盘换成双 32 位位棋盘。
function evaluate(
  turn: number,
  ml: number,
  mh: number,
  ol: number,
  oh: number,
  curLo: number,
  curHi: number,
  empty: number,
  discs: number,
) {
  const bl = turn === 1 ? ml : ol;
  const bh = turn === 1 ? mh : oh;
  const wl = turn === 1 ? ol : ml;
  const wh = turn === 1 ? oh : mh;

  neighborMask(~(bl | wl), ~(bh | wh));
  const adjLo = adj.lo;
  const adjHi = adj.hi;
  const frontier =
    popcount(adjLo & bl) +
    popcount(adjHi & bh) -
    popcount(adjLo & wl) -
    popcount(adjHi & wh);

  let cornerScore = 0;
  for (let i = 0; i < corners.length; i++) {
    const owner = cellValue(bl, bh, wl, wh, corners[i]);
    if (owner) cornerScore += 115 * owner;
    else {
      const [side, vertical, diagonal] = cornerNeighbors[i];
      cornerScore -=
        12 *
          (cellValue(bl, bh, wl, wh, side) +
            cellValue(bl, bh, wl, wh, vertical)) +
        45 * cellValue(bl, bh, wl, wh, diagonal);
    }
  }

  const curCount = popcount(curLo) + popcount(curHi);
  legalMoves(ol, oh, ml, mh);
  const oppCount = popcount(gen.lo) + popcount(gen.hi);
  const mobility = turn * (curCount - oppCount);
  // Early discs can limit mobility, while late discs decide the result.
  const discWeight = empty > 38 ? -2 : empty > 20 ? 0 : (21 - empty) / 2;
  const frontierWeight = empty > 16 ? 6 : 3;
  return (
    cornerScore +
    20 * stableEdges(bl, bh, wl, wh) +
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

  let bl = 0;
  let bh = 0;
  let wl = 0;
  let wh = 0;
  let discs = 0;
  let hash1 = 0;
  let hash2 = 0;
  for (let at = 0; at < 64; at++) {
    const side = state.board[at];
    if (!side) continue;
    discs += side;
    const bitLo = at < 32 ? 1 << at : 0;
    const bitHi = at < 32 ? 0 : 1 << (at - 32);
    if (side === 1) {
      bl |= bitLo;
      bh |= bitHi;
    } else {
      wl |= bitLo;
      wh |= bitHi;
    }
    const zi = at * 2 + (side === 1 ? 0 : 1);
    hash1 = (hash1 ^ zobrist1[zi]) >>> 0;
    hash2 = (hash2 ^ zobrist2[zi]) >>> 0;
  }
  if (!state.turn) return 0;

  const endgame = empty <= (timeMs > 5_000 ? 18 : limit.endgameEmpties);
  const maxNodes = endgame ? limit.endgameNodes : limit.midgameNodes;
  let nodes = 0;

  function search(
    turn: number,
    ml: number,
    mh: number,
    ol: number,
    oh: number,
    gl: number,
    gh: number,
    free: number,
    discsLeft: number,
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
    if (!turn) return terminalScore(discsLeft);
    if (!depth) return evaluate(turn, ml, mh, ol, oh, gl, gh, free, discsLeft);
    if (free === 1) {
      const at = gl ? 31 - Math.clz32(gl) : 32 + (31 - Math.clz32(gh));
      flipsFor(ml, mh, ol, oh, at);
      const fc = popcount(flip.lo) + popcount(flip.hi);
      return terminalScore(discsLeft + turn * (1 + 2 * fc));
    }

    let ttSlot = -1;
    let ttKeyA = 0;
    let ttKeyB = 0;
    let ttMove = -1;
    if (depth >= 2) {
      ttKeyA = (h1 ^ (turn === -1 ? sideKey1 : 0)) >>> 0;
      ttKeyB = (h2 ^ (turn === -1 ? sideKey2 : 0)) >>> 0;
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
    const startAlpha = alpha;
    const startBeta = beta;
    const max = turn === 1;
    let best = max ? -Infinity : Infinity;
    let bestMove = gl ? 31 - Math.clz32(gl) : 32 + (31 - Math.clz32(gh));

    const moves: number[] = [];
    let bits = gl;
    while (bits) {
      const bit = bits & -bits;
      moves.push(31 - Math.clz32(bit));
      bits ^= bit;
    }
    bits = gh;
    while (bits) {
      const bit = bits & -bits;
      moves.push(32 + 31 - Math.clz32(bit));
      bits ^= bit;
    }

    const orderByReplies = depth >= 5 && (depth === free || master);
    const priorities = new Array<number>(moves.length);
    for (let i = 0; i < moves.length; i++) {
      const at = moves[i];
      if (at === ttMove) {
        priorities[i] = 128;
        continue;
      }
      let replies = 0;
      if (orderByReplies) {
        flipsFor(ml, mh, ol, oh, at);
        const bitLo = at < 32 ? 1 << at : 0;
        const bitHi = at < 32 ? 0 : 1 << (at - 32);
        const mLo = ml | bitLo | flip.lo;
        const mHi = mh | bitHi | flip.hi;
        const oLo = ol & ~flip.lo;
        const oHi = oh & ~flip.hi;
        legalMoves(oLo, oHi, mLo, mHi);
        replies = popcount(gen.lo) + popcount(gen.hi);
      }
      priorities[i] = (corners.includes(at) ? 64 : 0) - replies;
    }
    const order = moves.map((_, i) => i);
    order.sort((a, b) => priorities[b] - priorities[a]);

    for (const oi of order) {
      const at = moves[oi];
      flipsFor(ml, mh, ol, oh, at);
      const flLo = flip.lo;
      const flHi = flip.hi;
      const fc = popcount(flLo) + popcount(flHi);
      const bitLo = at < 32 ? 1 << at : 0;
      const bitHi = at < 32 ? 0 : 1 << (at - 32);
      const mLo = ml | bitLo | flLo;
      const mHi = mh | bitHi | flHi;
      const oLo = ol & ~flLo;
      const oHi = oh & ~flHi;

      let cTurn = 0;
      let cMl = 0;
      let cMh = 0;
      let cOl = 0;
      let cOh = 0;
      let cGl = 0;
      let cGh = 0;
      legalMoves(oLo, oHi, mLo, mHi);
      if (gen.lo | gen.hi) {
        cTurn = -turn;
        cMl = oLo;
        cMh = oHi;
        cOl = mLo;
        cOh = mHi;
        cGl = gen.lo;
        cGh = gen.hi;
      } else {
        legalMoves(mLo, mHi, oLo, oHi);
        if (gen.lo | gen.hi) {
          cTurn = turn;
          cMl = mLo;
          cMh = mHi;
          cOl = oLo;
          cOh = oHi;
          cGl = gen.lo;
          cGh = gen.hi;
        }
      }

      const ownZ = turn === 1 ? 0 : 1;
      const otherZ = 1 - ownZ;
      let nh1 = h1 ^ zobrist1[at * 2 + ownZ];
      let nh2 = h2 ^ zobrist2[at * 2 + ownZ];
      let fb = flLo;
      while (fb) {
        const b = fb & -fb;
        const idx = 31 - Math.clz32(b);
        nh1 ^= zobrist1[idx * 2 + otherZ] ^ zobrist1[idx * 2 + ownZ];
        nh2 ^= zobrist2[idx * 2 + otherZ] ^ zobrist2[idx * 2 + ownZ];
        fb ^= b;
      }
      fb = flHi;
      while (fb) {
        const b = fb & -fb;
        const idx = 32 + 31 - Math.clz32(b);
        nh1 ^= zobrist1[idx * 2 + otherZ] ^ zobrist1[idx * 2 + ownZ];
        nh2 ^= zobrist2[idx * 2 + otherZ] ^ zobrist2[idx * 2 + ownZ];
        fb ^= b;
      }
      nh1 >>>= 0;
      nh2 >>>= 0;

      const nextDiscs = discsLeft + turn * (1 + 2 * fc);
      let value: number;
      if (master && depth > 1 && Number.isFinite(best) && beta - alpha > 0.5) {
        // After the first move, probe whether a reply could improve the current line.
        const pivot = max ? alpha : beta;
        value = search(
          cTurn,
          cMl,
          cMh,
          cOl,
          cOh,
          cGl,
          cGh,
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
            cTurn,
            cMl,
            cMh,
            cOl,
            cOh,
            cGl,
            cGh,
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
          cTurn,
          cMl,
          cMh,
          cOl,
          cOh,
          cGl,
          cGh,
          free - 1,
          nextDiscs,
          depth - 1,
          alpha,
          beta,
          nh1,
          nh2,
        );

      if (turn * value > turn * best) {
        best = value;
        bestMove = at;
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

  const rootMineLo = state.turn === 1 ? bl : wl;
  const rootMineHi = state.turn === 1 ? bh : wh;
  const rootOppLo = state.turn === 1 ? wl : bl;
  const rootOppHi = state.turn === 1 ? wh : bh;
  legalMoves(rootMineLo, rootMineHi, rootOppLo, rootOppHi);
  const rootGLo = gen.lo;
  const rootGHi = gen.hi;
  const rootKeyA = (hash1 ^ (state.turn === -1 ? sideKey1 : 0)) >>> 0;
  const rootSlot = rootKeyA & TT_MASK;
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
      search(
        state.turn,
        rootMineLo,
        rootMineHi,
        rootOppLo,
        rootOppHi,
        rootGLo,
        rootGHi,
        empty,
        discs,
        plies,
        -Infinity,
        Infinity,
        hash1,
        hash2,
      );
      choice = ttMeta[rootSlot] & 63;
    }
    if (endgame && empty > depth) {
      search(
        state.turn,
        rootMineLo,
        rootMineHi,
        rootOppLo,
        rootOppHi,
        rootGLo,
        rootGHi,
        empty,
        discs,
        empty,
        -Infinity,
        Infinity,
        hash1,
        hash2,
      );
      choice = ttMeta[rootSlot] & 63;
    }
  } catch (error) {
    if (error !== stopped) throw error;
  }
  return choice;
}
