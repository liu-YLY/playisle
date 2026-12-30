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
};
type ExpertOptions = {
  tier?: 4 | 5 | 6;
  budgetMs?: number;
  lane?: { index: number; count: number };
  report?: (iteration: ExpertIteration) => void;
};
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
  { tier = 4, budgetMs, lane, report }: ExpertOptions = {},
) {
  const limits = tiers[tier];
  const retainFours = tier === 6;
  const deadline = performance.now() + (budgetMs ?? limits.ms);
  const grid = cells(moves);
  const center = middle * side + middle;
  if (!moves.length) return center;
  if (moves.length === 1) {
    const first = moves[0];
    const x = first % side,
      y = Math.floor(first / side);
    if (Math.max(Math.abs(x - middle), Math.abs(y - middle)) > 2) return center;
    if (first === center) return center + side + 1;
    return first + Math.sign(middle - x) + side * Math.sign(middle - y);
  }
  const toMove = 1 + (moves.length % 2);
  const features = expertPosition(grid);
  const squares = Array.from(
    { length: grid.length * 2 + 1 },
    (_, i) => 1n << BigInt(i),
  );
  let position = 0n;
  for (const [at, stone] of grid.entries())
    if (stone) position ^= squares[at + (stone - 1) * grid.length];

  function play(at: number, stone: number) {
    grid[at] = stone;
    position ^= squares[at + (stone - 1) * grid.length];
    features.update(at, stone, 1);
  }
  function unplay(at: number, stone: number) {
    grid[at] = 0;
    position ^= squares[at + (stone - 1) * grid.length];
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

  let nodes = 0;
  type Entry = {
    depth: number;
    extensions: number;
    score: number;
    flag: number;
    move: number;
  };
  const cache = new Map<bigint, Entry>();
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
    const key = position | (stone === 2 ? squares.at(-1)! : 0n);
    const previous = cache.get(key);
    if (
      previous &&
      previous.depth >= depth &&
      previous.extensions >= extensions
    ) {
      if (
        previous.flag === 0 ||
        (previous.flag < 0 ? previous.score <= alpha : previous.score >= beta)
      )
        return previous.score;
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
    const preferred = queue.findIndex(({ at }) => at === previous?.move);
    if (preferred > 0) queue.unshift(...queue.splice(preferred, 1));
    let next = -1;
    for (const { at } of queue) {
      play(at, stone);
      const score = -search(
        3 - stone,
        depth - 1,
        quiet ? extensions - 1 : extensions,
        ply + 1,
        -beta,
        -alpha,
      );
      unplay(at, stone);
      if (score > best) {
        best = score;
        next = at;
      }
      if (best >= beta) break;
      alpha = Math.max(alpha, best);
    }
    if (cache.size < 40000 || previous)
      cache.set(key, {
        depth,
        extensions,
        score: best,
        move: next,
        flag: best <= alphaStart ? -1 : best >= beta ? 1 : 0,
      });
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
  if (root.wins.length) return root.wins[0];
  if (root.threats.length === 1 && canPlay(root.threats[0], toMove))
    return root.threats[0];
  const pool = root.moves.slice(0, limits.width);
  if (!pool.length) return grid.findIndex((v, at) => !v && canPlay(at, toMove));
  // Include every reachable four, even when the static ordering prefers
  // to answer a nearby threat or build connected threes instead.
  for (const cand of root.moves)
    if (cand.four && !pool.includes(cand)) pool.push(cand);
  const queue = lane
    ? pool.filter((_, i) => i % lane.count === lane.index)
    : pool;
  if (!queue.length) return -1;
  const forcedWin = forcingWin(
    toMove,
    lane ? { ...root, moves: queue } : root,
    limits.forcingDepth,
  );
  if (forcedWin !== undefined) {
    report?.({ depth: 0, move: forcedWin, score: mate, forced: true });
    return forcedWin;
  }
  let best = queue[0].at;
  report?.({ depth: 0, move: best, score: queue[0].rank });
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
      for (const { at } of queue) {
        play(at, toMove);
        const score = -search(3 - toMove, depth - 1, 6, 1, -Infinity, -value);
        unplay(at, toMove);
        if (score > value) {
          value = score;
          move = at;
        }
      }
      best = move;
      const forced = value >= mate - 3;
      report?.({ depth, move, score: value, forced });
      if (forced) break;
    }
  } catch (error) {
    if (error !== timeout) throw error;
  }
  return best;
}
