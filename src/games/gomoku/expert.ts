import { cells, forbidden, side } from "./rules.ts";

const centerBit = 1 << 4;
const spanMask = (1 << 9) - 1;
const stride = 1 << 9;
const axes = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];
const windows = Array.from({ length: 5 }, (_, i) => 31 << i);
const popCount = Array.from(
  { length: stride },
  (_, i) => i.toString(2).replaceAll("0", "").length,
);
const shapeScores = [0, 2, 13, 65, 280, 0];
type Pattern = { value: number; win: boolean; four: boolean; check: boolean };
const patterns: (Pattern | undefined)[] = [];

function pattern(own: number, blockers: number): Pattern {
  const key = own + blockers * stride;
  const old = patterns[key];
  if (old) return old;
  const placed = own | centerBit;
  let value = 0;
  let winningPoints = 0;
  let continuation = 0;
  let win = false;
  let check = false;
  const threes: number[] = [];
  for (const window of windows) {
    if (window & blockers) continue;
    const count = popCount[window & placed];
    value += shapeScores[count];
    if (count >= 3) check = true;
    if (count === 5) win = true;
    if (count === 4) winningPoints |= window & ~placed;
    if (count === 3) threes.push(window & ~placed);
  }
  if (!winningPoints) {
    // Two three-stone windows with one shared gap can become a four
    // with two winning continuations after filling that gap.
    for (let i = 0; i < threes.length; i++) {
      for (let j = i + 1; j < threes.length; j++) {
        const overlap = threes[i] & threes[j];
        if (overlap && threes[i] !== threes[j]) continuation |= overlap;
      }
    }
  }
  const ends = popCount[winningPoints];
  if (ends) value += ends >= 2 ? 7600 : 2100;
  else if (continuation) value += 930;
  return (patterns[key] = { win, value, four: ends > 0, check });
}

function buildGeometry() {
  const edge = new Uint16Array(side * side * axes.length);
  const affected = Array.from({ length: side * side }, () => [] as number[]);
  for (let p = 0; p < side * side; p++) {
    for (const [axis, [dx, dy]] of axes.entries()) {
      const ray = p * axes.length + axis;
      for (let n = -4; n <= 4; n++) {
        if (!n) continue;
        const x = (p % side) + n * dx;
        const y = Math.floor(p / side) + n * dy;
        const bit = 1 << (n + 4);
        if (x < 0 || x >= side || y < 0 || y >= side) edge[ray] |= bit;
        else affected[x + side * y].push(ray * stride + bit);
      }
    }
  }
  return { edge, affected };
}
let geometry: ReturnType<typeof buildGeometry> | undefined;

type Candidate = {
  at: number;
  rank: number;
  four: boolean;
};
const mate = 1_000_000;
const timeout = Symbol("expert search budget");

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
  const deadline = performance.now() + (budgetMs ?? limits.ms);
  const grid = cells(moves);
  const middle = Math.floor(side / 2);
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
  const { edge, affected } = (geometry ??= buildGeometry());
  const marks = [new Uint16Array(edge.length), new Uint16Array(edge.length)];
  const squares = Array.from(
    { length: grid.length * 2 + 1 },
    (_, i) => 1n << BigInt(i),
  );
  let position = 0n;
  function toggle(at: number, stone: number) {
    position ^= squares[at + (stone - 1) * grid.length];
    const rays = marks[stone - 1];
    for (const item of affected[at]) rays[item >> 9] ^= item & spanMask;
  }
  for (const [at, stone] of grid.entries()) if (stone) toggle(at, stone);
  function play(at: number, stone: number) {
    grid[at] = stone;
    toggle(at, stone);
  }
  function unplay(at: number, stone: number) {
    grid[at] = 0;
    toggle(at, stone);
  }
  function options(stone: number) {
    const moves: Candidate[] = [];
    const wins: number[] = [];
    const threats: number[] = [];
    let legal = false;
    let bestAttack = 0;
    let bestDefense = 0;
    let pressure = 0;

    for (let at = 0; at < grid.length; at++) {
      if (grid[at]) continue;
      const offset = at * axes.length;
      let black = 0,
        white = 0,
        blackWin = false,
        whiteWin = false;
      let blackFour = false,
        whiteFour = false,
        check = false,
        nearby = false;
      for (let axis = 0; axis < axes.length; axis++) {
        const i = offset + axis,
          b = marks[0][i],
          w = marks[1][i];
        if (!(b || w)) continue;
        nearby = true;
        const bp = pattern(b, w | edge[i]),
          wp = pattern(w, b | edge[i]);
        black += bp.value;
        white += wp.value;
        blackWin ||= bp.win;
        whiteWin ||= wp.win;
        blackFour ||= bp.four;
        whiteFour ||= wp.four;
        check ||= bp.check;
      }

      const blackLegal = !restricted || !check || !forbidden(grid, at);
      if (stone === 1 ? whiteWin : blackWin && blackLegal) threats.push(at);
      if (stone === 1 && !blackLegal) continue;
      legal = true;
      if (stone === 1 ? blackWin : whiteWin) wins.push(at);
      if (!nearby) continue;

      const attack = stone === 1 ? black : white;
      const defense = stone === 1 ? white : blackLegal ? black : 0;
      bestAttack = Math.max(bestAttack, attack);
      bestDefense = Math.max(bestDefense, defense);
      pressure += Math.min(attack, 1150) - Math.min(defense, 1150);
      const distance =
        Math.abs((at % side) - 7) + Math.abs(Math.floor(at / side) - 7);
      moves.push({
        at,
        rank: 10 * attack + 11 * defense - distance,
        four: stone === 1 ? blackFour : whiteFour,
      });
    }
    moves.sort((a, b) => b.rank - a.rank);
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
    const { moves, wins, threats, value, legal } = options(stone);
    if (!legal) return 0;
    if (wins.length) return mate - ply - 1;
    let queue: Candidate[];
    let best = -Infinity;
    const quiet = depth <= 0;
    if (threats.length) {
      if (threats.length > 1) return -mate + ply + 2;
      queue = moves.filter(({ at }) => at === threats[0]);
      if (!queue.length) return -mate + ply + 2;
      if (quiet && !extensions) return value;
    } else if (quiet) {
      if (!extensions) return value;
      // Compare the static evaluation with continuations that force a reply.
      best = value;
      if (best >= beta) return best;
      alpha = Math.max(alpha, best);
      queue = moves.filter(({ four }) => four).slice(0, 6);
    } else {
      queue = moves.slice(0, depth >= 3 ? 8 : 6);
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
      const next = options(3 - stone);
      let won = false;
      if (next.legal && !next.wins.length && next.threats.length) {
        const block = next.moves.find(({ at }) => at === next.threats[0]);
        if (next.threats.length > 1 || !block) won = true;
        else if (left > 1) {
          play(block.at, 3 - stone);
          won = forcingWin(stone, options(stone), left - 1) !== undefined;
          unplay(block.at, 3 - stone);
        }
      }
      unplay(move.at, stone);
      if (won) return move.at;
    }
  }

  const root = options(toMove);
  if (root.wins.length) return root.wins[0];
  if (
    root.threats.length === 1 &&
    root.moves.some(({ at }) => at === root.threats[0])
  )
    return root.threats[0];
  const pool = root.moves.slice(0, limits.width);
  if (!pool.length)
    return grid.findIndex(
      (v, at) => !v && (toMove !== 1 || !restricted || !forbidden(grid, at)),
    );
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
