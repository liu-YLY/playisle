export const stages = [
  { seed: 31, moves: 18, target: 500 },
  { seed: 72, moves: 18, target: 650 },
  { seed: 127, moves: 17, target: 750 },
  { seed: 163, moves: 17, target: 800 },
  { seed: 214, moves: 17, target: 820 },
  { seed: 251, moves: 17, target: 950 },
  { seed: 303, moves: 17, target: 1030 },
  { seed: 335, moves: 17, target: 1100 },
  { seed: 403, moves: 16, target: 1130 },
  { seed: 439, moves: 16, target: 1200 },
  { seed: 456, moves: 16, target: 1260 },
  { seed: 513, moves: 16, target: 1300 },
  { seed: 557, moves: 16, target: 1340 },
  { seed: 613, moves: 16, target: 1420 },
  { seed: 669, moves: 16, target: 1500 },
];
export type Run = {
  cells: number[];
  seed: number;
  level: number;
  left: number;
  score: number;
};
export type Wave = {
  removed: number[];
  cells: number[];
  fall: number[];
  points: number;
};
export function adjacent(a: number, b: number) {
  return (
    a >= 0 &&
    a < 64 &&
    b >= 0 &&
    b < 64 &&
    (Math.abs(a - b) === 8 || (Math.abs(a - b) === 1 && a >> 3 === b >> 3))
  );
}
export function matches(c: number[]) {
  const hit = new Set<number>();
  for (let i = 0; i < 64; i++) {
    if (i % 8 < 6 && c[i] === c[i + 1] && c[i] === c[i + 2])
      hit
        .add(i)
        .add(i + 1)
        .add(i + 2);
    if (i < 48 && c[i] === c[i + 8] && c[i] === c[i + 16])
      hit
        .add(i)
        .add(i + 8)
        .add(i + 16);
  }
  return [...hit];
}
function swap(c: number[], a: number, b: number) {
  [c[a], c[b]] = [c[b], c[a]];
}
export function moves(c: number[], first = false) {
  const result: number[][] = [];
  for (let a = 0; a < 64; a++)
    for (const b of [a + 1, a + 8]) {
      if (!adjacent(a, b) || c[a] === c[b]) continue;
      swap(c, a, b);
      const ok = matches(c).length;
      swap(c, a, b);
      if (ok) {
        result.push([a, b]);
        if (first) return result;
      }
    }
  return result;
}
// Keep the generator cursor with the stable board so a reload preserves future drops.
function draw(r: Run) {
  r.seed = (Math.imul(1664525, r.seed) + 1013904223) >>> 0;
  return Math.floor((r.seed * 6) / 4294967296);
}
function fill(r: Run, force = false) {
  const c: number[] = (r.cells = []);
  for (let i = 0; i < 64; i++) {
    // On a dead deal, guarantee a move by placing A B A above an A in column two.
    let v = draw(r);
    if (force) {
      if (i === 1) v = (c[0] + 1) % 6;
      if (i === 2 || i === 9) v = c[0];
    }
    while (
      (i % 8 >= 2 && c[i - 1] === v && c[i - 2] === v) ||
      (i >= 16 && c[i - 8] === v && c[i - 16] === v)
    )
      v = (v + 1) % 6;
    c[i] = v;
  }
  if (!force && !moves(c, true).length) fill(r, true);
}
export function start(
  level = -1,
  seed = Math.floor(Math.random() * 4294967296),
) {
  const stage = stages[level];
  const r: Run = {
    cells: [],
    level,
    seed: stage?.seed ?? seed,
    left: stage?.moves ?? 30,
    score: 0,
  };
  fill(r);
  return r;
}
function settle(r: Run) {
  const waves: Wave[] = [];
  const c = r.cells;
  for (let removed = matches(c); removed.length; removed = matches(c)) {
    const fall = Array(64).fill(0);
    const holes = new Set(removed);
    for (let x = 0; x < 8; x++) {
      let to = 56 + x;
      for (let i = to; i >= 0; i -= 8)
        if (!holes.has(i)) {
          c[to] = c[i];
          fall[to] = (to - i) / 8;
          to -= 8;
        }
      const distance = (to - x) / 8 + 1;
      for (; to >= 0; to -= 8) {
        c[to] = draw(r);
        fall[to] = distance;
      }
    }
    const points = removed.length * 10 * (waves.length + 1);
    waves.push({ removed, fall, points, cells: c.slice() });
    r.score += points;
  }
  return waves;
}
export function status(r: Run) {
  return r.level >= 0 && r.score >= stages[r.level].target
    ? "won"
    : r.left
      ? "playing"
      : r.level < 0
        ? "complete"
        : "lost";
}
export function play(run: Run, a: number, b: number) {
  if (!adjacent(a, b) || status(run) !== "playing") return null;
  const r = { ...run, cells: run.cells.slice() };
  swap(r.cells, a, b);
  const waves = settle(r);
  if (!waves.length) return null;
  r.left--;
  const shuffled = status(r) === "playing" && !moves(r.cells, true).length;
  if (shuffled) fill(r);
  return { run: r, waves, shuffled };
}

// Rank the visible first wave only. Future drops stay hidden.
export function recommend(cells: number[]) {
  const c = cells.slice();
  let choice = { a: -1, b: -1, count: 0 };
  for (const [a, b] of moves(c)) {
    swap(c, a, b);
    const count = matches(c).length;
    swap(c, a, b);
    if (count > choice.count) choice = { a, b, count };
  }
  return choice;
}
