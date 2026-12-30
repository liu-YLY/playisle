import { chooseExpert } from "./expert.ts";

const order = [3, 2, 4, 1, 5, 0, 6];
export const lines: number[][] = [];
for (let i = 0; i < 42; i++) {
  const x = i % 7,
    y = Math.floor(i / 7);
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [1, 1],
    [-1, 1],
  ]) {
    if (x + 3 * dx < 0 || x + 3 * dx >= 7 || y + 3 * dy >= 6) continue;
    lines.push([0, 1, 2, 3].map((d) => i + d * (7 * dy + dx)));
  }
}
export function fresh() {
  return { cells: Array<number>(42).fill(0), moves: 0 };
}
export function landing(cells: number[], col: number) {
  if (col < 0 || col >= 7) return -1;
  for (let i = 35 + col; i >= 0; i -= 7) if (!cells[i]) return i;
  return -1;
}
export function winner(cells: number[]) {
  return lines.find(
    (line) => cells[line[0]] && line.every((i) => cells[i] === cells[line[0]]),
  );
}
export function play(s: ReturnType<typeof fresh>, col: number, player: number) {
  if ((s.moves % 2) + 1 !== player) return;
  const i = landing(s.cells, col);
  if (i === -1) return;
  s.cells[i] = player;
  s.moves++;
  const line = winner(s.cells);
  return {
    i,
    line,
    outcome: line
      ? player === 1
        ? "win"
        : "loss"
      : s.moves === 42
        ? "draw"
        : "playing",
  } as const;
}
// Positive scores favor the computer. Reward open lines and faster wins.
function evaluate(cells: number[]) {
  let score = 0;
  for (const line of lines) {
    let ai = 0,
      human = 0;
    for (const i of line) {
      if (cells[i] === 2) ai++;
      else if (cells[i] === 1) human++;
    }
    if (ai === 4) return 100000;
    if (human === 4) return -100000;
    if (!human) score += [0, 1, 9, 65][ai];
    else if (!ai) score -= [0, 1, 9, 65][human];
  }
  return score;
}
export function search(
  cells: number[],
  depth = 4,
  computer = true,
  alpha = -Infinity,
  beta = Infinity,
): { score: number; col: number } {
  const value = evaluate(cells);
  if (Math.abs(value) === 100000)
    return { score: value * (depth + 1), col: -1 };
  if (cells.indexOf(0) < 0) return { score: 0, col: -1 };
  if (!depth) return { score: value, col: -1 };
  let score = computer ? -Infinity : Infinity,
    col = -1;
  for (const c of order) {
    const i = landing(cells, c);
    if (i === -1) continue;
    cells[i] = computer ? 2 : 1;
    const next = search(cells, depth - 1, !computer, alpha, beta).score;
    cells[i] = 0;
    if (computer ? next > score : next < score) {
      score = next;
      col = c;
    }
    if (computer) alpha = Math.max(alpha, score);
    else beta = Math.min(beta, score);
    if (alpha >= beta) break;
  }
  return { score, col };
}
export const depths: Record<string, number> = {
  intro: 1,
  easy: 2,
  casual: 3,
  classic: 4,
  advanced: 5,
  hard: 6,
};
export function choose(board: number[], mode: string, budgetMs = 2_300) {
  if (mode === "expert" || mode === "master")
    return winner(board)
      ? -1
      : chooseExpert(board, mode === "master" ? budgetMs : undefined);
  return search(board, depths[mode]).col;
}

// With no winning line, any alternating sequence of drops is a legal game.
// Each column is a fixed stack, so its height completely describes its prefix.
export function reachable(cells: number[], moves: number) {
  const heights = Array<number>(7).fill(0);
  const failed = new Set<number>();
  function drop(turn: number, state: number): boolean {
    if (turn === moves) return true;
    if (failed.has(state)) return false;
    for (let c = 0; c < 7; c++) {
      if (cells[35 + c - 7 * heights[c]] !== (turn % 2) + 1) continue;
      heights[c]++;
      if (drop(turn + 1, state + 7 ** c)) return true;
      heights[c]--;
    }
    failed.add(state);
    return false;
  }
  return drop(0, 0);
}

// Older saves know the position but not the order of the drops.
export function rewind(cells: number[], moves: number, drops: number[]) {
  const initial = cells.slice();
  for (let j = drops.length - 1; j >= 0; j--) {
    const col = drops[j];
    if (!Number.isInteger(col) || col < 0 || col >= 7) return null;
    const top = landing(initial, col);
    const i = top === -1 ? col : top + 7;
    if (initial[i] !== 1 + ((moves - 1) % 2)) return null;
    initial[i] = 0;
    moves--;
  }
  return initial;
}
export function fromDrops(drops: number[]) {
  const s = fresh();
  for (const col of drops) {
    const result = play(s, col, 1 + (s.moves % 2));
    if (result?.outcome !== "playing") return null;
  }
  return s;
}
export const puzzles = [
  {
    title: "封口",
    moves: "002446033154206420404163613",
    solution: 1,
    detail: "第 2 列落黄棋，纵向连成四颗。",
  },
  {
    title: "斜桥",
    moves: "35312602532156122303165231646",
    solution: 4,
    detail: "第 5 列落黄棋，沿左上到右下连成四颗。",
  },
  {
    title: "中线",
    moves: "4110144514300025014460125",
    solution: 3,
    detail: "第 4 列落黄棋，在倒数第二排横向连四。",
  },
].map((p) => ({
  ...p,
  moves: [...p.moves].map(Number),
  goal: "黄方走 · 一手连四",
}));
