import { dailySeed } from "../src/platform/daily.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { cells, choose, line, validMoves, undo } from "../src/gomoku/rules.ts";
import { analyze } from "../src/sudoku/solver.ts";
import { bank } from "../src/sudoku/puzzles.ts";
import {
  conflict,
  puzzle,
  edit,
  fresh,
  undo as revert,
} from "../src/sudoku/rules.ts";
import { parseBackup } from "../src/platform/backup.ts";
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
test("all 84 original puzzles and representative variations have exactly one solution", () => {
  const templates = Object.values(bank).flat();
  assert.equal(new Set(templates).size, 84);
  for (const [level, set] of Object.entries(bank))
    for (const [i, template] of set.entries()) {
      const base = analyze(template);
      assert.equal(base.solutions, 1);
      if (level === "master") assert(base.branches >= 100);
      if (level === "expert") assert(base.branches >= 16);
      const game = puzzle(level, 24 + i);
      assert.equal(analyze(game.clues.join("")).solutions, 1);
      assert(!game.answer.some((_, n) => conflict(game.answer, n)));
    }
  assert.equal(analyze("0".repeat(81)).solutions, 2);
  assert.equal(analyze("1".repeat(81)).solutions, 0);
});
test("daily replay, notes, erase, undo, given cells and conflicts", () => {
  const seed = dailySeed("2026-12-30");
  const { clues, answer } = puzzle("normal", seed);
  assert.deepEqual(puzzle("normal", seed).clues, clues);
  assert.notDeepEqual(puzzle("normal", seed + 1).clues, clues);
  const s = fresh(seed),
    i = clues.indexOf(0);
  assert(!edit(s, clues, clues.findIndex(Boolean), 3, false));
  edit(s, clues, i, 3, true);
  edit(s, clues, i, 5, true);
  assert.equal(s.notes[i], 40);
  edit(s, clues, i, answer[i], false);
  assert(!s.notes[i]);
  revert(s);
  assert.equal(s.notes[i], 40);
  edit(s, clues, i, 0, false);
  assert.equal(s.notes[i], 0);
  const grid = clues.slice();
  grid[0] = grid[10] = 1;
  assert(conflict(grid, 0));
});
test("new backup slots are isolated and reject duplicate stones and invalid note edits", () => {
  const data = {
    "gomoku:normal:run": { moves: [112, 113] },
    "gomoku:local:results": { win: 1, loss: 1, draw: 0 },
    "sudoku:expert:run": fresh(123),
  };
  const load = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: new Date().toISOString(),
        data,
      }),
    );
  assert.deepEqual(load().data, data);
  data["gomoku:normal:run"].moves.push(112);
  assert.throws(load);
  data["gomoku:normal:run"].moves.pop();
  data["sudoku:expert:run"].history.push([81, 1, 0]);
  assert.throws(load);
});
import { defaultMode, gameModes } from "../src/catalog.ts";
import { depths, choose as four } from "../src/connect-four/rules.ts";
test("old defaults and four-in-a-row search depth by mode", () => {
  assert.equal(defaultMode("connect-four"), "classic");
  assert.equal(defaultMode("gomoku"), "normal");
  assert.equal(defaultMode("sudoku"), "normal");
  const board = Array(42).fill(0);
  board.splice(35, 7, 2, 2, 2, 0, 1, 1, 1);
  const modes = gameModes("connect-four");
  assert.deepEqual(
    modes.map((m) => depths[m]),
    [1, 2, 3, 4, 5, 6, 7],
  );
  for (const mode of modes) assert.equal(four(board, mode), 3);
});
