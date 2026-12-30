import test from "node:test";
import assert from "node:assert/strict";
import { fresh } from "../../src/games/sudoku/rules.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";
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
import { defaultMode, gameModes } from "../../src/platform/catalog.ts";
import { depths, choose as four } from "../../src/games/connect-four/rules.ts";
test("old defaults and four-in-a-row difficulty modes", () => {
  assert.equal(defaultMode("connect-four"), "classic");
  assert.equal(defaultMode("gomoku"), "normal");
  assert.equal(defaultMode("sudoku"), "normal");
  const board = Array(42).fill(0);
  board.splice(35, 7, 2, 2, 2, 0, 1, 1, 1);
  const modes = gameModes("connect-four").filter((m) => m !== "local");
  assert.deepEqual(modes, [
    "intro",
    "easy",
    "casual",
    "classic",
    "advanced",
    "hard",
    "expert",
    "master",
  ]);
  assert.deepEqual(
    modes.slice(0, -2).map((m) => depths[m]),
    [1, 2, 3, 4, 5, 6],
  );
  for (const mode of modes) assert.equal(four(board, mode), 3);
});
