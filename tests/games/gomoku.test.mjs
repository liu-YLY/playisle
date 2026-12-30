import test from "node:test";
import assert from "node:assert/strict";
import {
  cells,
  choose,
  line,
  undo,
  validMoves,
} from "../../src/games/gomoku/rules.ts";
test("Gomoku recognizes five and overlines along each axis without wrapping", () => {
  for (const step of [1, 15, 14, 16]) {
    const moves = Array.from({ length: 6 }, (_, i) => 8 + i * step);
    const grid = cells([]);
    moves.forEach((n) => (grid[n] = 1));
    assert.equal(line(grid, moves[2]).length, 6);
  }
  const a = cells([]);
  [13, 14, 15, 16, 17].forEach((n) => (a[n] = 2));
  assert.equal(line(a, 15), undefined);
});
test("every difficulty takes a direct win before blocking, blocks a single exit", () => {
  for (const mode of [
    "rookie",
    "easy",
    "club",
    "normal",
    "hard",
    "first",
    "dan1",
    "dan2",
    "dan3",
    "dan4",
  ]) {
    assert.equal(choose([0, 15, 1, 16, 2, 17, 3, 18, 66], mode), 19);
    assert.equal(choose([0, 15, 1, 16, 2, 17, 3], mode), 4);
    const moves = [112, 113, 96];
    assert(!moves.includes(choose(moves, mode)));
  }
});
test("undo cancels one pending move or the entire AI turn, local undo is one stone", () => {
  assert.deepEqual(undo([1, 3, 4], false), [1, 3]);
  assert.deepEqual(undo([1, 3, 4, 5], false), [1, 3]);
  assert.deepEqual(undo([1, 3, 4, 5], true), [1, 3, 4]);
  assert(!validMoves([1, 1]));
  assert(!validMoves([1, 225]));
});
