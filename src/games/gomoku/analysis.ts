import { expertMove } from "./expert.ts";
import { cells, choose, forbidden, line, shape, side } from "./rules.ts";

export type GomokuReason =
  "win" | "block" | "fork" | "threat" | "defend" | "shape" | "loss" | "draw";

export type GomokuCandidate = {
  p: number;
  score: number;
  reason: GomokuReason;
};

const winningShape = 100_000;
const fourShape = 900;
const threeShape = 35;
const winScore = 1_000_000;
const rootWidth = 10;
const replyWidth = 4;
const searchPlies = 3;
const forcingPlies = 5;
const middle = Math.floor(side / 2);

function scan(grid: number[], stone: number, restricted: boolean) {
  const options: {
    p: number;
    attack: number;
    defense: number;
    order: number;
  }[] = [];
  let wins = 0,
    enemyWins = 0,
    block = -1,
    ownShape = 0,
    enemyShape = 0;
  for (let p = 0; p < grid.length; p++) {
    if (grid[p]) continue;
    const black = shape(grid, p, 1);
    const white = shape(grid, p, 2);
    // Every banned shape contains at least one clear five-cell window with
    // two black stones already present. Skip the rule check for weaker shapes.
    const legalBlack = !restricted || black < threeShape || !forbidden(grid, p);
    const attack = stone === 1 ? black : white;
    const defense = stone === 1 ? white : legalBlack ? black : 0;
    if (defense >= winningShape) {
      enemyWins++;
      block = p;
    }
    enemyShape = Math.max(enemyShape, defense);
    if (stone === 1 && !legalBlack) continue;
    if (attack >= winningShape) wins++;
    ownShape = Math.max(ownShape, attack);
    const center =
      2 * middle -
      Math.abs(middle - (p % side)) -
      Math.abs(middle - Math.floor(p / side));
    const order = attack + Math.round(defense * 0.94) + center;
    options.push({ p, attack, defense, order });
  }
  return { options, wins, enemyWins, block, ownShape, enemyShape };
}

type Scan = ReturnType<typeof scan>;
type Option = Scan["options"][number];

function byOrder(a: Option, b: Option) {
  return (
    Number(b.attack >= winningShape) - Number(a.attack >= winningShape) ||
    Number(b.defense >= winningShape) - Number(a.defense >= winningShape) ||
    b.order - a.order ||
    a.p - b.p
  );
}

function search(
  grid: number[],
  stone: number,
  restricted: boolean,
  position: Scan,
  ply: number,
  alpha: number,
  beta: number,
): number {
  const { options, wins, enemyWins, block, ownShape, enemyShape } = position;
  if (!options.length) return 0;
  if (wins) return winScore - ply - 1;
  const forced = enemyWins === 1 && options.find(({ p }) => p === block);
  if (enemyWins && !forced) return ply + 2 - winScore;
  if (ply >= (forced ? forcingPlies : searchPlies))
    return ownShape - enemyShape;

  let best = -Infinity;
  for (const { p } of forced
    ? [forced]
    : options.sort(byOrder).slice(0, replyWidth)) {
    grid[p] = stone;
    const score = -search(
      grid,
      3 - stone,
      restricted,
      scan(grid, 3 - stone, restricted),
      ply + 1,
      -beta,
      -alpha,
    );
    grid[p] = 0;
    best = Math.max(best, score);
    alpha = Math.max(alpha, best);
    if (alpha >= beta) break;
  }
  return best;
}

function reason(option: Option, reply: Scan): GomokuReason {
  if (!reply.options.length) return "draw";
  if (reply.wins) return "loss";
  if (option.defense >= winningShape) return "block";
  if (reply.enemyWins >= 2) return "fork";
  if (reply.enemyWins) return "threat";
  if (option.defense >= fourShape) return "defend";
  return "shape";
}

function evaluate(
  grid: number[],
  stone: number,
  restricted: boolean,
  option: Option,
): GomokuCandidate {
  const { p, attack } = option;
  if (attack >= winningShape) return { p, score: winScore - 1, reason: "win" };
  grid[p] = stone;
  const reply = scan(grid, 3 - stone, restricted);
  // An independent search window keeps each candidate comparable.
  const score =
    0 - search(grid, 3 - stone, restricted, reply, 1, -Infinity, Infinity);
  grid[p] = 0;
  return { p, score, reason: reason(option, reply) };
}

export function analyzeMove(moves: number[], restricted: boolean, at: number) {
  const grid = cells(moves);
  if (line(grid, moves[moves.length - 1])) return undefined;
  const stone = 1 + (moves.length % 2);
  const option = scan(grid, stone, restricted).options.find(
    ({ p }) => p === at,
  );
  return option && evaluate(grid, stone, restricted, option);
}

// Each candidate uses the same search limits, with extra plies for forced blocks.
export function analyze(
  moves: number[],
  restricted = false,
): GomokuCandidate[] {
  const grid = cells(moves);
  if (line(grid, moves[moves.length - 1])) return [];
  const stone = 1 + (moves.length % 2);
  return scan(grid, stone, restricted)
    .options.sort(byOrder)
    .slice(0, rootWidth)
    .map((option) => evaluate(grid, stone, restricted, option))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

// Evaluate the same move the level-three computer would play, even if
// the analysis engine ranked other candidates above it.
export function normalCandidate(
  moves: number[],
  restricted: boolean,
  ranked: GomokuCandidate[],
) {
  if (!ranked.length) return;
  const at = choose(moves, "normal", moves.length % 2 === 0, restricted);
  return ranked.find(({ p }) => p === at) ?? analyzeMove(moves, restricted, at);
}
// 陪练第一推荐与参考胜率假设保持一致：优先展示三级策略选点，其余保持分析分数排序。
export function coachCandidates(moves: number[], restricted = false) {
  const ranked = analyze(moves, restricted);
  const top = normalCandidate(moves, restricted, ranked);
  if (!top) return ranked;
  return [top, ...ranked.filter(({ p }) => p !== top.p)].slice(0, 5);
}

// 陪练强度高于三级时，第一推荐改用该强度引擎：
// 执黑（先手）：二级/一级/初段/二段用同强度 choose；三段/四段用四段引擎；五段/六段用五段引擎。
// 执白（后手）：对手多一个先手优势，改用更高一档段位引擎（二~四段对手用四段、五~六段用五段、六段用六段）。
const strengthTiers: Record<string, 4 | 5> = {
  dan3: 4,
  dan4: 4,
  dan5: 5,
  dan6: 5,
};
const whiteTiers: Record<string, 4 | 5 | 6> = {
  hard: 4,
  first: 4,
  dan1: 4,
  dan2: 4,
  dan3: 4,
  dan4: 5,
  dan5: 5,
  dan6: 6,
};
const strengthModes = new Set([
  "hard",
  "first",
  "dan1",
  "dan2",
  "dan3",
  "dan4",
  "dan5",
  "dan6",
]);
export function strengthCandidate(
  moves: number[],
  restricted: boolean,
  mode: string,
  ranked: GomokuCandidate[],
  second = false,
) {
  if (!moves.length || !strengthModes.has(mode)) return;
  let at: number;
  if (second) {
    at = expertMove(moves, restricted, { tier: whiteTiers[mode] });
  } else {
    const tier = strengthTiers[mode];
    at = tier
      ? expertMove(moves, restricted, { tier })
      : choose(moves, mode, moves.length % 2 === 0, restricted);
  }
  if (at < 0 || moves.includes(at)) return;
  return ranked.find(({ p }) => p === at) ?? analyzeMove(moves, restricted, at);
}
export function coachPlan(
  moves: number[],
  restricted = false,
  mode = "",
  fast = false,
  second = false,
) {
  const base = coachCandidates(moves, restricted);
  if (!fast && strengthModes.has(mode)) {
    const strong = strengthCandidate(moves, restricted, mode, base, second);
    if (strong)
      return {
        candidates: [strong, ...base.filter(({ p }) => p !== strong.p)].slice(
          0,
          5,
        ),
        adapted: true,
        fallback: false,
      };
  }
  return { candidates: base, adapted: false, fallback: fast };
}
