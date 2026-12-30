import assert from "node:assert/strict";
import test from "node:test";
import { candidates } from "../../src/games/sudoku/rules.ts";
import { feasible } from "../../src/games/nonogram/rules.ts";
import { beforePush, replay, trapped } from "../../src/games/sokoban/rules.ts";
import { partner } from "../../src/games/linkup/rules.ts";
import { moves, play, recommend, start } from "../../src/games/match3/rules.ts";

test("Sudoku candidates use only the three peer groups", () => {
  const board = Array(81).fill(0);
  board[5] = 1;
  board[45] = 2;
  board[10] = 3;
  board[80] = 4;
  assert.deepEqual(candidates(board, 0), [4, 5, 6, 7, 8, 9]);
});
test("nonogram checks keep unknown cells flexible and enforce gaps and crosses", () => {
  assert.ok(feasible("01001", [2, 1]));
  assert.ok(!feasible("21112", [1, 2]));
  assert.ok(!feasible("10201", [3]));
  assert.ok(!feasible("01000", [0]));
  assert.ok(feasible("20200", [0]));
});
test("push rollback preserves previous pushes and walking up to the last push", () => {
  const path = "ULUR";
  const before = beforePush(1, path);
  assert.equal(before, "ULU");
  assert.equal(replay(1, before).pushes, 1);
});
test("a box on a corner goal is not trapped", () => {
  const b = replay(0, "");
  assert.ok(trapped(b, 7));
  const goal = replay(1, "");
  assert.equal(trapped(goal, 10), false);
});
test("linkup can target the later tile, including an outside route", () => {
  const pair = partner([1, 2, 2, 1], 4, 3);
  assert.equal(pair.b, 0);
  assert.equal(pair.path.length, 4);
});
test("suggesting a move maximizes only the first wave and never advances random drops", () => {
  const r = start(0),
    before = structuredClone(r);
  const { a, b, count } = recommend(r.cells);
  assert.deepEqual(r, before);
  assert.equal(play(r, a, b).waves[0].removed.length, count);
  assert.equal(
    count,
    Math.max(
      ...moves(r.cells).map(([i, j]) => play(r, i, j).waves[0].removed.length),
    ),
  );
});
