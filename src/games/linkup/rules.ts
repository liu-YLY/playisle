export const sizes: Record<
  string,
  { cols: number; rows: number; kinds: number }
> = {
  classic: { cols: 6, rows: 6, kinds: 9 },
  medium: { cols: 6, rows: 8, kinds: 12 },
  hard: { cols: 8, rows: 10, kinds: 16 },
  daily: { cols: 6, rows: 8, kinds: 12 },
};
export type Run = {
  cells: number[];
  ms: number;
  assisted: boolean;
  seed?: number;
  cursor?: number;
};
type Point = [number, number];
export type Pair = { a: number; b: number; path: Point[] };

// A legal route is straight, L-shaped, or crosses one intermediate row or column.
// Outside lanes sit one cell beyond the playable rectangle.
export function route(
  cells: number[],
  cols: number,
  a: number,
  b: number,
): Point[] | null {
  if (a === b || !cells[a] || cells[a] !== cells[b]) return null;
  const rows = cells.length / cols;
  const start: Point = [a % cols, Math.floor(a / cols)],
    end: Point = [b % cols, Math.floor(b / cols)];
  const [x, y] = start,
    [u, v] = end;
  function clear([x1, y1]: Point, [x2, y2]: Point) {
    const dx = Math.sign(x2 - x1),
      dy = Math.sign(y2 - y1);
    while (x1 !== x2 || y1 !== y2) {
      x1 += dx;
      y1 += dy;
      if (x1 === u && y1 === v) return x2 === u && y2 === v;
      if (x1 >= 0 && x1 < cols && y1 >= 0 && y1 < rows && cells[y1 * cols + x1])
        return false;
    }
    return true;
  }
  if ((x === u || y === v) && clear(start, end)) return [start, end];
  if (x !== u && y !== v) {
    for (const corner of [
      [x, v],
      [u, y],
    ] as Point[]) {
      if (clear(start, corner) && clear(corner, end))
        return [start, corner, end];
    }
  }
  let best: Point[] | null = null,
    length = Infinity;
  function check(p: Point, q: Point, cost: number) {
    if (cost < length && clear(start, p) && clear(p, q) && clear(q, end)) {
      best = [start, p, q, end];
      length = cost;
    }
  }
  if (y !== v)
    for (let k = -1; k <= cols; k++) {
      if (k !== x && k !== u)
        check(
          [k, y],
          [k, v],
          Math.abs(x - k) + Math.abs(y - v) + Math.abs(k - u),
        );
    }
  if (x !== u)
    for (let k = -1; k <= rows; k++) {
      if (k !== y && k !== v)
        check(
          [x, k],
          [u, k],
          Math.abs(y - k) + Math.abs(x - u) + Math.abs(k - v),
        );
    }
  return best;
}
export function partner(cells: number[], cols: number, a: number): Pair | null {
  for (let b = 0; b < cells.length; b++) {
    const path = route(cells, cols, a, b);
    if (path) return { a, b, path };
  }
  return null;
}
export function findPair(cells: number[], cols: number): Pair | null {
  for (let a = 0; a < cells.length; a++) {
    if (!cells[a]) continue;
    for (let b = a + 1; b < cells.length; b++) {
      if (cells[b] !== cells[a]) continue;
      const path = route(cells, cols, a, b);
      if (path) return { a, b, path };
    }
  }
  return null;
}
// Link version 1 fixes the shuffle sequence, including repairs after a deadlock.
function shuffle(values: number[], run?: Run) {
  for (let i = values.length - 1; i > 0; i--) {
    const random =
      run?.cursor === undefined
        ? Math.random()
        : (run.cursor = (Math.imul(run.cursor, 1664525) + 1013904223) >>> 0) /
          4294967296;
    const j = Math.floor(random * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
}
export function ensureMove(cells: number[], cols: number, run?: Run) {
  if (!cells.some(Boolean) || findPair(cells, cols)) return false;
  // First two occupied squares in row order are always connectable: either
  // their row is clear between them or the first square is alone in its row.
  const values = cells.filter(Boolean);
  const kind = values.shift()!;
  values.splice(values.indexOf(kind), 1);
  shuffle(values, run);
  values.push(kind, kind);
  for (let i = 0; i < cells.length; i++) if (cells[i]) cells[i] = values.pop()!;
  return true;
}
export function fresh(mode: string, seed?: number): Run {
  const { cols, rows, kinds } = sizes[mode];
  const cells = Array.from(
    { length: cols * rows },
    (_, i) => 1 + (Math.floor(i / 2) % kinds),
  );
  const run: Run = { cells, assisted: false, ms: 0 };
  if (mode === "daily") {
    run.seed = seed;
    run.cursor = seed;
  }
  shuffle(cells, run);
  ensureMove(cells, cols, run);
  return run;
}
export function validCells(cells: unknown, mode: string) {
  const { cols, rows, kinds } = sizes[mode];
  if (!Array.isArray(cells) || cells.length !== cols * rows) return false;
  const counts = Array(kinds + 1).fill(0);
  for (const n of cells) {
    if (!Number.isInteger(n) || n < 0 || n > kinds) return false;
    counts[n]++;
  }
  return (
    counts[0] < cells.length &&
    counts.every(
      (n, i) =>
        n % 2 === 0 &&
        (!i || n <= 2 * Math.ceil((cells.length / 2 - i + 1) / kinds)),
    ) &&
    !!findPair(cells, cols)
  );
}
