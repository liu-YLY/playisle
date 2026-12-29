export type CatState = { cat: number; walls: number[]; steps: number };
export function neighbors(p: number) {
  const x = p % 11,
    y = Math.floor(p / 11),
    left = x - 1 + (y % 2);
  return [
    [x - 1, y],
    [left, y - 1],
    [left + 1, y - 1],
    [x + 1, y],
    [left + 1, y + 1],
    [left, y + 1],
  ]
    .filter(([a, b]) => a >= 0 && a < 11 && b >= 0 && b < 11)
    .map(([a, b]) => a + b * 11);
}
export const edge = (n: number) =>
  n < 11 || n >= 110 || n % 11 === 0 || n % 11 === 10;
// Multi-source BFS from exits. Break shortest-path ties by the number of escape routes.
export function escapeStep(cat: number, walls: number[]) {
  const queue: number[] = [],
    dist = Array(121).fill(Infinity),
    ways = Array(121).fill(0),
    blocked = new Set(walls);
  for (let n = 0; n < 121; n++)
    if (edge(n) && !blocked.has(n)) {
      queue.push(n);
      dist[n] = 0;
      ways[n] = 1;
    }
  for (const n of queue) {
    for (const v of neighbors(n)) {
      if (blocked.has(v)) continue;
      if (dist[v] === Infinity) {
        queue.push(v);
        dist[v] = dist[n] + 1;
      }
      if (dist[v] === dist[n] + 1) ways[v] += ways[n];
    }
  }
  return neighbors(cat)
    .filter((n) => dist[n] === dist[cat] - 1 && ways[n] > 0)
    .sort((a, b) => ways[b] - ways[a])[0];
}
export function newCat(): CatState {
  const walls: number[] = [];
  while (walls.length < 8) {
    const n = Math.floor(Math.random() * 121);
    if (n !== 60 && !walls.includes(n)) walls.push(n);
  }
  return escapeStep(60, walls) === undefined
    ? newCat()
    : { cat: 60, walls, steps: 0 };
}
export function trap(s: CatState, n: number) {
  if (n === s.cat || s.walls.includes(n)) return;
  const walls = [...s.walls, n],
    next = escapeStep(s.cat, walls);
  return {
    state: { walls, cat: next ?? s.cat, steps: s.steps + 1 },
    outcome: next === undefined ? "win" : edge(next) ? "loss" : "playing",
  };
}
export type Direction = "Left" | "Right" | "Up" | "Down";
export function slide(board: number[], dir: Direction) {
  const cells = Array(16).fill(0) as number[],
    merged: number[] = [],
    origins: number[] = [];
  let gain = 0;
  for (let i = 0; i < 4; i++) {
    const line = [0, 1, 2, 3].map((k) => {
      let j = dir === "Right" || dir === "Down" ? 3 - k : k;
      return dir === "Left" || dir === "Right" ? 4 * i + j : 4 * j + i;
    });
    const source = line.filter((n) => board[n]);
    const vals = source.map((n) => board[n]);
    for (let k = 0, j = 0; k < vals.length; k++, j++) {
      origins[line[j]] = source[k];
      let v = vals[k];
      if (v === vals[k + 1]) {
        v *= 2;
        gain += v;
        k++;
        merged.push(line[j]);
      }
      cells[line[j]] = v;
    }
  }
  return {
    cells,
    gain,
    merged,
    origins,
    changed: cells.some((v, i) => v !== board[i]),
  };
}
export function spawn(cells: number[]) {
  const free = cells.flatMap((v, i) => (v ? [] : [i]));
  const n = free[Math.floor(Math.random() * free.length)];
  cells[n] = Math.random() < 0.9 ? 2 : 4;
  return n;
}
export function stuck(cells: number[]) {
  return cells.every(
    (v, i) =>
      v !== 0 && (i % 4 === 3 || v !== cells[i + 1]) && v !== cells[i + 4],
  );
}
