import { bank } from "./puzzles.ts";
import { analyze } from "./solver.ts";
export type Difficulty = keyof typeof bank;
// Keep the puzzle transformation stable across releases for saved seeds and daily games.
export function puzzle(level: Difficulty, seed: number) {
  let state = seed;
  function next(n: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  }
  const list = bank[level];
  const template = list[seed % list.length];
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = 8; i > 0; i--) {
    const j = next(i + 1);
    [digits[i], digits[j]] = [digits[j], digits[i]];
  }
  const mirror = next(2),
    transpose = next(2);
  const clues = Array.from({ length: 81 }, (_, i) => {
    const x = mirror ? 8 - (i % 9) : i % 9,
      y = Math.floor(i / 9);
    const v = Number(template[transpose ? x * 9 + y : y * 9 + x]);
    return v ? digits[v - 1] : 0;
  });
  const answer = analyze(clues.join("")).answer.split("").map(Number);
  return { clues, answer };
}
export function related(i: number, j: number) {
  return (
    Math.floor(i / 9) === Math.floor(j / 9) ||
    i % 9 === j % 9 ||
    (Math.floor(i / 27) === Math.floor(j / 27) &&
      Math.floor((i % 9) / 3) === Math.floor((j % 9) / 3))
  );
}
export function conflict(board: number[], i: number) {
  return (
    board[i] !== 0 &&
    board.some((v, j) => i !== j && v === board[i] && related(i, j))
  );
}
export function fresh(seed: number) {
  return {
    seed,
    values: Array<number>(81).fill(0),
    notes: Array<number>(81).fill(0),
    ms: 0,
    hints: 0,
    history: [] as number[][],
  };
}
export type Sudoku = ReturnType<typeof fresh>;
export function edit(
  s: Sudoku,
  clues: number[],
  i: number,
  digit: number,
  note: boolean,
) {
  if (clues[i] || i < 0 || i >= 81) return false;
  const old = s.values[i],
    bits = s.notes[i];
  if (note && digit) {
    if (old) return false;
    s.notes[i] ^= 1 << digit;
  } else {
    if (old === digit && !bits) return false;
    s.values[i] = digit;
    s.notes[i] = 0;
  }
  s.history.push([i, old, bits]);
  if (s.history.length > 100) s.history.shift();
  return true;
}
export function undo(s: Sudoku) {
  const last = s.history.pop();
  if (!last) return;
  const [i, value, bits] = last;
  s.values[i] = value;
  s.notes[i] = bits;
  return i;
}

export function candidates(values: number[], cell: number) {
  const used = new Set(values.filter((_, i) => related(cell, i)));
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !used.has(n));
}
