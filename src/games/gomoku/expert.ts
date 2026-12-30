import {
  blackAllowed,
  expertPosition,
  hasFour,
  isWin,
  scoreMask,
} from "./expert-position.ts";
import { cells, side } from "./rules.ts";

type Candidate = {
  at: number;
  rank: number;
  four: boolean;
};
const mate = 1_000_000;
const timeout = Symbol("expert search budget");
const PVS_WINDOW = 1e-6;
const KILLER_BONUS = 3000;
const middle = Math.floor(side / 2);
const distanceFromCenter = Array.from(
  { length: side * side },
  (_, at) =>
    Math.abs((at % side) - middle) + Math.abs(Math.floor(at / side) - middle),
);

export type ExpertIteration = {
  depth: number;
  move: number;
  score: number;
  forced?: boolean;
  nodes?: number;
};
export type ExpertStats = {
  nodes: number;
  ttProbes: number;
  ttHits: number;
  ttCutoffs: number;
  ttStores: number;
  ttCollisions: number;
};
type ExpertOptions = {
  tier?: 4 | 5 | 6;
  budgetMs?: number;
  lane?: { index: number; count: number };
  report?: (iteration: ExpertIteration) => void;
  stats?: (stats: ExpertStats) => void;
};
// Zobrist 双 32 位哈希：每个（点, 颜色）一组随机数，固定种子 xorshift32 保证可复现
const boardArea = side * side;
const zobrist1 = new Uint32Array(boardArea * 2);
const zobrist2 = new Uint32Array(boardArea * 2);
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
  for (let i = 0; i < zobrist1.length; i++) {
    zobrist1[i] = next();
    zobrist2[i] = next();
  }
}
// 置换表：定长数组，替代原先每步新建的 Map<bigint, Entry>（4 万条上限）
// 2^18 槽约 5.2MB / Worker，与旧 Map 上限同量级，三路并行也不会明显增加手机内存压力
const TT_BITS = 18;
const TT_SIZE = 1 << TT_BITS;
const TT_MASK = TT_SIZE - 1;
const ttKey1 = new Uint32Array(TT_SIZE);
const ttKey2 = new Uint32Array(TT_SIZE);
const ttDepth = new Int8Array(TT_SIZE);
const ttExtensions = new Int8Array(TT_SIZE);
const ttFlag = new Uint8Array(TT_SIZE); // 0 空 / 1 精确 / 2 上界 / 3 下界
const ttScore = new Float64Array(TT_SIZE);
const ttBestMove = new Int16Array(TT_SIZE);

const tiers = {
  4: {
    ms: 720,
    width: 22,
    depth: 8,
    nodes: 18000,
    tacticsMs: 120,
    probes: 320,
    forcingDepth: 5,
  },
  5: {
    ms: 1450,
    width: 26,
    depth: 14,
    nodes: Infinity,
    tacticsMs: 240,
    probes: 1100,
    forcingDepth: 8,
  },
  6: {
    ms: 2300,
    width: 32,
    depth: 22,
    nodes: Infinity,
    tacticsMs: 400,
    probes: 2200,
    forcingDepth: 12,
  },
};

export function expertMove(
  moves: number[],
  restricted = false,
  { tier = 4, budgetMs, lane, report, stats }: ExpertOptions = {},
) {
  const limits = tiers[tier];
  const retainFours = tier === 6;
  const deadline = performance.now() + (budgetMs ?? limits.ms);
  const grid = cells(moves);
  const center = middle * side + middle;
  let nodes = 0;
  let ttProbes = 0;
  let ttHits = 0;
  let ttCutoffs = 0;
  let ttStores = 0;
  let ttCollisions = 0;
  const emitStats = () =>
    stats?.({
      nodes,
      ttProbes,
      ttHits,
      ttCutoffs,
      ttStores,
      ttCollisions,
    });
  if (!moves.length) {
    emitStats();
    return center;
  }
  if (moves.length === 1) {
    const first = moves[0];
    const x = first % side,
      y = Math.floor(first / side);
    let reply: number;
    if (Math.max(Math.abs(x - middle), Math.abs(y - middle)) > 2)
      reply = center;
    else if (first === center) reply = center + side + 1;
    else reply = first + Math.sign(middle - x) + side * Math.sign(middle - y);
    emitStats();
    return reply;
  }
  const toMove = 1 + (moves.length % 2);
  const features = expertPosition(grid);
  let hash1 = 0;
  let hash2 = 0;
  for (const [at, stone] of grid.entries()) {
    if (!stone) continue;
    const zi = at * 2 + stone - 1;
    hash1 = (hash1 ^ zobrist1[zi]) >>> 0;
    hash2 = (hash2 ^ zobrist2[zi]) >>> 0;
  }
  ttFlag.fill(0); // 每步搜索从空表开始，与原先每步新建 Map 等价
  // 杀手启发（每层 2 个）与历史启发（β 截断累计 depth²）
  const killers = new Int16Array(256).fill(-1);
  const history = new Float64Array(boardArea);

  function play(at: number, stone: number) {
    grid[at] = stone;
    const zi = at * 2 + stone - 1;
    hash1 = (hash1 ^ zobrist1[zi]) >>> 0;
    hash2 = (hash2 ^ zobrist2[zi]) >>> 0;
    features.update(at, stone, 1);
  }
  function unplay(at: number, stone: number) {
    grid[at] = 0;
    const zi = at * 2 + stone - 1;
    hash1 = (hash1 ^ zobrist1[zi]) >>> 0;
    hash2 = (hash2 ^ zobrist2[zi]) >>> 0;
    features.update(at, stone, -1);
  }
  function canPlay(at: number, stone: number) {
    return stone !== 1 || !restricted || blackAllowed(features.black[at]);
  }
  function options(stone: number, width: number, foursOnly = false) {
    const moves: Candidate[] = [];
    let extraFours: Candidate[] | undefined;
    const wins: number[] = [];
    const threats: number[] = [];
    let legal = false;
    let bestAttack = 0;
    let bestDefense = 0;
    let pressure = 0;

    for (let at = 0; at < grid.length; at++) {
      if (grid[at]) continue;
      const bf = features.black[at],
        wf = features.white[at];
      const blackWin = isWin(bf),
        whiteWin = isWin(wf);
      const blackLegal = !restricted || blackAllowed(bf);
      if (stone === 1 ? whiteWin : blackWin && blackLegal) threats.push(at);
      if (stone === 1 && !blackLegal) continue;
      legal = true;
      if (stone === 1 ? blackWin : whiteWin) wins.push(at);
      if (!features.nearby[at]) continue;
      const black = bf & scoreMask,
        white = wf & scoreMask;

      const attack = stone === 1 ? black : white;
      const defense = stone === 1 ? white : blackLegal ? black : 0;
      bestAttack = Math.max(bestAttack, attack);
      bestDefense = Math.max(bestDefense, defense);
      pressure += Math.min(attack, 1150) - Math.min(defense, 1150);
      if (!width) continue;
      const four = hasFour(stone === 1 ? bf : wf);
      if (foursOnly && !four) continue;
      const rank = 10 * attack + 11 * defense - distanceFromCenter[at];
      if (width === Infinity) moves.push({ at, rank, four });
      else if (moves.length < width || rank > moves[width - 1].rank) {
        let i = moves.length;
        while (i && moves[i - 1].rank < rank) i--;
        moves.splice(i, 0, { at, rank, four });
        if (moves.length > width) {
          const skipped = moves.pop()!;
          if (retainFours && skipped.four) (extraFours ??= []).push(skipped);
        }
      } else if (retainFours && four)
        (extraFours ??= []).push({ at, rank, four });
    }
    if (width === Infinity) moves.sort((a, b) => b.rank - a.rank);
    // Opponent fours can refute a position even when the static rank favors
    // quiet replies. Keep them beyond the width limit as at the root.
    if (extraFours)
      moves.push(...extraFours.sort((a, b) => b.rank - a.rank || a.at - b.at));
    const value = bestAttack * 1.08 - bestDefense + pressure * 0.065;
    return { moves, wins, threats, value, legal };
  }

  function search(
    stone: number,
    depth: number,
    extensions: number,
    ply: number,
    alpha: number,
    beta: number,
  ): number {
    if (
      ++nodes > limits.nodes ||
      (!(nodes & 15) && performance.now() >= deadline)
    )
      throw timeout;
    const key1 = (hash1 ^ (stone === 2 ? sideKey1 : 0)) >>> 0;
    const key2 = (hash2 ^ (stone === 2 ? sideKey2 : 0)) >>> 0;
    const tti = key1 & TT_MASK;
    ttProbes++;
    const hit =
      ttFlag[tti] !== 0 && ttKey1[tti] === key1 && ttKey2[tti] === key2;
    if (hit) {
      ttHits++;
      if (ttDepth[tti] >= depth && ttExtensions[tti] >= extensions) {
        const stored = ttScore[tti];
        const bound = ttFlag[tti];
        if (bound === 1 || (bound === 2 ? stored <= alpha : stored >= beta)) {
          ttCutoffs++;
          return stored;
        }
      }
    }
    const alphaStart = alpha;
    const quiet = depth <= 0;
    const { moves, wins, threats, value, legal } = options(
      stone,
      quiet && !extensions ? 0 : depth >= 3 ? 8 : 6,
      quiet,
    );
    if (!legal) return 0;
    if (wins.length) return mate - ply - 1;
    let queue = moves;
    let best = -Infinity;
    if (threats.length) {
      const at = threats[0];
      if (threats.length > 1 || !canPlay(at, stone)) return -mate + ply + 2;
      if (quiet && !extensions) return value;
      queue = [{ at, rank: 0, four: false }];
    } else if (quiet) {
      if (!extensions) return value;
      // Compare the static evaluation with continuations that force a reply.
      best = value;
      if (best >= beta) return best;
      alpha = Math.max(alpha, best);
    }
    if (!queue.length) return value;
    // 排序：TT 着法最优先，其余按静态棋型分 + 杀手加权 + 历史分
    const ttMove = hit ? ttBestMove[tti] : -1;
    const killerA = killers[ply * 2];
    const killerB = killers[ply * 2 + 1];
    const killer = (at: number) => at === killerA || at === killerB;
    // 杀手只做温和加权：保持车/冲四等高棋型分着法优先，避免把战术点排到安静着法之后
    const order = (c: Candidate) =>
      c.rank + history[c.at] + (killer(c.at) ? KILLER_BONUS : 0);
    queue.sort(
      (a, b) =>
        Number(b.at === ttMove) - Number(a.at === ttMove) ||
        order(b) - order(a),
    );
    let next = -1;
    let first = true;
    for (const { at } of queue) {
      const nextDepth = depth - 1;
      const nextExtensions = quiet ? extensions - 1 : extensions;
      play(at, stone);
      let score: number;
      if (first) {
        score = -search(
          3 - stone,
          nextDepth,
          nextExtensions,
          ply + 1,
          -beta,
          -alpha,
        );
        first = false;
      } else {
        // PVS：先用零窗口试探，确认能提升 alpha 且未直接剪枝时再全窗口复搜
        score = -search(
          3 - stone,
          nextDepth,
          nextExtensions,
          ply + 1,
          -alpha - PVS_WINDOW,
          -alpha,
        );
        if (score > alpha && score < beta)
          score = -search(
            3 - stone,
            nextDepth,
            nextExtensions,
            ply + 1,
            -beta,
            -alpha,
          );
      }
      unplay(at, stone);
      if (score > best) {
        best = score;
        next = at;
      }
      if (best >= beta) {
        killers[ply * 2 + 1] = killerA;
        killers[ply * 2] = at;
        history[at] += depth * depth;
        break;
      }
      alpha = Math.max(alpha, best);
    }
    if (ttFlag[tti] !== 0 && ttKey1[tti] !== key1) ttCollisions++;
    ttKey1[tti] = key1;
    ttKey2[tti] = key2;
    ttDepth[tti] = depth;
    ttExtensions[tti] = extensions;
    ttScore[tti] = best;
    ttBestMove[tti] = next;
    ttFlag[tti] = best <= alphaStart ? 2 : best >= beta ? 3 : 1;
    ttStores++;
    return best;
  }

  const tacticsDeadline = Math.min(
    deadline,
    performance.now() + Math.min(limits.tacticsMs, (budgetMs ?? limits.ms) / 5),
  );
  let tacticalProbes = 0;
  // A four forces an answer at its only winning continuation. With two
  // winning points, the opponent must win immediately to save the position.
  function forcingWin(
    stone: number,
    state: ReturnType<typeof options>,
    left: number,
  ): number | undefined {
    if (state.wins.length) return state.wins[0];
    if (!left || state.threats.length > 1) return;
    for (const move of state.moves) {
      if (!move.four || (state.threats.length && move.at !== state.threats[0]))
        continue;
      if (
        ++tacticalProbes > limits.probes ||
        performance.now() >= tacticsDeadline
      )
        return;
      play(move.at, stone);
      const next = options(3 - stone, 0);
      let won = false;
      if (next.legal && !next.wins.length && next.threats.length) {
        const block = next.threats[0];
        if (next.threats.length > 1 || !canPlay(block, 3 - stone)) won = true;
        else if (left > 1) {
          play(block, 3 - stone);
          won =
            forcingWin(stone, options(stone, Infinity, true), left - 1) !==
            undefined;
          unplay(block, 3 - stone);
        }
      }
      unplay(move.at, stone);
      if (won) return move.at;
    }
  }

  const root = options(toMove, Infinity);
  if (root.wins.length) {
    emitStats();
    return root.wins[0];
  }
  if (root.threats.length === 1 && canPlay(root.threats[0], toMove)) {
    emitStats();
    return root.threats[0];
  }
  const pool = root.moves.slice(0, limits.width);
  if (!pool.length) {
    emitStats();
    return grid.findIndex((v, at) => !v && canPlay(at, toMove));
  }
  // Include every reachable four, even when the static ordering prefers
  // to answer a nearby threat or build connected threes instead.
  for (const cand of root.moves)
    if (cand.four && !pool.includes(cand)) pool.push(cand);
  const queue = lane
    ? pool.filter((_, i) => i % lane.count === lane.index)
    : pool;
  if (!queue.length) {
    emitStats();
    return -1;
  }
  const forcedWin = forcingWin(
    toMove,
    lane ? { ...root, moves: queue } : root,
    limits.forcingDepth,
  );
  if (forcedWin !== undefined) {
    report?.({ depth: 0, move: forcedWin, score: mate, forced: true, nodes });
    emitStats();
    return forcedWin;
  }
  let best = queue[0].at;
  report?.({ depth: 0, move: best, score: queue[0].rank, nodes });
  try {
    for (let depth = 1; depth <= limits.depth; depth++) {
      const previous = best;
      queue.sort(
        (a, b) =>
          Number(b.at === previous) - Number(a.at === previous) ||
          b.rank - a.rank,
      );
      let value = -Infinity;
      let move = best;
      let first = true;
      for (const { at } of queue) {
        play(at, toMove);
        let score: number;
        if (first) {
          score = -search(3 - toMove, depth - 1, 6, 1, -Infinity, -value);
          first = false;
        } else {
          score = -search(
            3 - toMove,
            depth - 1,
            6,
            1,
            -value - PVS_WINDOW,
            -value,
          );
          if (score > value)
            score = -search(3 - toMove, depth - 1, 6, 1, -Infinity, -value);
        }
        unplay(at, toMove);
        if (score > value) {
          value = score;
          move = at;
        }
      }
      best = move;
      const forced = value >= mate - 3;
      report?.({ depth, move, score: value, forced, nodes });
      if (forced) break;
    }
  } catch (error) {
    if (error !== timeout) throw error;
  }
  emitStats();
  return best;
}
