import { dailySeed } from "../../src/platform/daily.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../../src/games/sudoku/solver.ts";
import { bank } from "../../src/games/sudoku/puzzles.ts";
import {
  conflict,
  edit,
  fresh,
  puzzle,
  undo as revert,
} from "../../src/games/sudoku/rules.ts";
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
