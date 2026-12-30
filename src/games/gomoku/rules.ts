export const side = 15;
const axes = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];
export function cells(moves: number[]) {
  const grid = Array<number>(side * side).fill(0);
  moves.forEach((pos, n) => (grid[pos] = 1 + (n % 2)));
  return grid;
}
function offset(p: number, dx: number, dy: number, n: number) {
  const x = (p % side) + dx * n,
    y = Math.floor(p / side) + dy * n;
  return x < 0 || x >= side || y < 0 || y >= side ? -1 : y * side + x;
}
export function line(grid: number[], p: number) {
  if (!grid[p]) return;
  for (const [dx, dy] of axes) {
    const group = [p];
    for (const sign of [-1, 1]) {
      for (let k = 1; ; k++) {
        const i = offset(p, dx, dy, k * sign);
        if (grid[i] !== grid[p]) break;
        group.push(i);
      }
    }
    if (group.length >= 5) return group;
  }
}
export function validMoves(moves: unknown): moves is number[] {
  if (!Array.isArray(moves) || moves.length >= 225) return false;
  const grid = cells([]);
  return moves.every((p, n) => {
    if (!Number.isInteger(p) || p < 0 || p >= 225 || grid[p]) return false;
    grid[p] = 1 + (n % 2);
    return !line(grid, p);
  });
}
export function undo(moves: number[], local: boolean) {
  return moves.slice(0, !local && moves.length % 2 === 0 ? -2 : -1);
}
// Score every length-five window crossing an empty intersection, including broken lines.
function shape(grid: number[], p: number, stone: number) {
  let score = 0;
  for (const [dx, dy] of axes) {
    for (let start = -4; start <= 0; start++) {
      let friends = 0,
        open = true;
      for (let j = start; j < start + 5; j++) {
        const i = offset(p, dx, dy, j);
        if (i < 0 || (grid[i] && grid[i] !== stone)) {
          open = false;
          break;
        }
        if (grid[i] === stone) friends++;
      }
      if (open) score += [0, 2, 35, 900, 100000][friends];
    }
  }
  return score;
}
function candidates(grid: number[], stone: number) {
  const list = [];
  for (let p = 0; p < grid.length; p++) {
    if (grid[p]) continue;
    const attack = shape(grid, p, stone),
      defense = shape(grid, p, 3 - stone);
    const center =
      14 - Math.abs(7 - (p % 15)) - Math.abs(7 - Math.floor(p / 15));
    const value =
      attack >= 100000
        ? 1e7
        : defense >= 100000
          ? 1e6
          : attack + defense * 0.94 + center;
    list.push({ p, value, attack, defense });
  }
  return list.sort((a, b) => b.value - a.value);
}
export function choose(moves: number[], level: string) {
  const grid = cells(moves);
  const list = candidates(grid, 2);
  if (list[0].value >= 1e6) return list[0].p;
  const spread: Record<string, number> = { rookie: 24, easy: 6, club: 3 };
  if (spread[level])
    return list[
      Math.floor(Math.random() * Math.min(spread[level], list.length))
    ].p;
  const depths: Record<string, number> = {
    first: 2,
    dan1: 3,
    dan2: 4,
    dan3: 5,
    dan4: 6,
  };
  if (depths[level]) return lookAhead(grid, list, depths[level]);
  if (level === "normal") return list[0].p;
  // Explore the opponent's strongest reply. Forced blocks take priority over building a shape.
  let best = -Infinity,
    move = list[0].p;
  for (const { p, value } of list.slice(0, 12)) {
    grid[p] = 2;
    const replies = candidates(grid, 1);
    let worst = 0;
    for (const reply of replies.slice(0, 6)) {
      const threat = reply.attack >= 100000 ? 1e7 : reply.attack;
      if (replies[0].defense >= 100000 && reply.defense < 100000) continue;
      worst = Math.max(worst, threat);
    }
    const wins = replies.filter((r) => r.defense >= 100000).length;
    const score = value - worst * 1.2 + (wins >= 2 ? 500000 : wins ? 1000 : 0);
    grid[p] = 0;
    if (score > best) {
      best = score;
      move = p;
    }
  }
  return move;
}

// Negamax with forced replies and bounded candidate width for a 15×15 board.
function lookAhead(
  grid: number[],
  root: ReturnType<typeof candidates>,
  depth: number,
) {
  function visit(
    stone: number,
    left: number,
    alpha: number,
    beta: number,
  ): number {
    const options = candidates(grid, stone);
    if (!options.length) return 0;
    const top = options[0];
    if (top.attack >= 100000) return 1e8 + left;
    if (!left) {
      let enemy = 0,
        own = 0;
      for (const opt of options) {
        enemy = Math.max(enemy, opt.defense);
        own = Math.max(own, opt.attack);
      }
      return own * 1.1 - enemy;
    }
    const width = top.defense >= 100000 ? 1 : left >= 3 ? 6 : 4;
    let best = -Infinity;
    for (const { p } of options.slice(0, width)) {
      grid[p] = stone;
      const value = -visit(3 - stone, left - 1, -beta, -alpha);
      grid[p] = 0;
      best = Math.max(best, value);
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = -Infinity,
    move = root[0].p;
  for (const { p } of root.slice(0, 10)) {
    grid[p] = 2;
    const value = -visit(1, depth - 1, -Infinity, -best);
    grid[p] = 0;
    if (value > best) {
      move = p;
      best = value;
    }
  }
  return move;
}
