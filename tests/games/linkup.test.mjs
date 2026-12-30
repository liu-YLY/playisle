import test from "node:test";
import assert from "node:assert/strict";
import {
  ensureMove,
  findPair,
  fresh,
  route,
  sizes,
  validCells,
} from "../../src/games/linkup/rules.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";
import { gameModes } from "../../src/platform/catalog.ts";
import { icons } from "../../src/shared/ui/islands.ts";

test("Straight, one turn and two turns favor fewer corners and shorter routes", () => {
  assert.deepEqual(route([1, 0, 1, 0, 0, 0], 3, 0, 2), [
    [0, 0],
    [2, 0],
  ]);
  assert.deepEqual(route([1, 2, 0, 1], 2, 0, 3), [
    [0, 0],
    [0, 1],
    [1, 1],
  ]);
  // Two rows below the pair are free, but only one is needed.
  assert.deepEqual(route([0, 2, 0, 1, 2, 1, 0, 0, 0, 0, 0, 0], 3, 3, 5), [
    [0, 1],
    [0, 2],
    [2, 2],
    [2, 1],
  ]);
});
test("Outside lanes on every edge are usable; crossing a tile or a third bend is not", () => {
  const board = [1, 2, 1, 2, 2, 2, 1, 2, 1];
  for (const [a, b, axis, lane] of [
    [0, 2, 1, -1],
    [6, 8, 1, 3],
    [0, 6, 0, -1],
    [2, 8, 0, 3],
  ]) {
    const path = route(board, 3, a, b);
    assert.equal(path.length, 4);
    assert.equal(path[1][axis], lane);
    assert.equal(path[2][axis], lane);
  }
  for (const [a, b] of [
    [0, 0],
    [0, 1],
    [0, 3],
  ])
    assert.equal(route([1, 2, 2, 1], 2, a, b), null);
  assert.equal(route([0, 0, 0, 0], 2, 0, 3), null);
});
test("Repair a deadlock without filling holes or changing any tile counts", () => {
  const board = [0, 0, 0, 0, 1, 2, 0, 2, 1];
  assert.equal(findPair(board, 3), null);
  const before = board.slice();
  assert.ok(ensureMove(board, 3));
  assert.deepEqual(board.map(Boolean), before.map(Boolean));
  assert.deepEqual(board.slice().sort(), before.sort());
  assert.ok(findPair(board, 3));
  assert.equal(ensureMove(board, 3), false);
});
test("All levels have complete pairs, matching icons and legal play through the last match", () => {
  assert.deepEqual(Object.keys(sizes), gameModes("linkup"));
  for (const [mode, { cols, rows, kinds }] of Object.entries(sizes)) {
    assert.ok(icons.length >= kinds);
    const { cells } = fresh(mode);
    assert.equal(cells.length, cols * rows);
    assert.equal(new Set(cells).size, kinds);
    for (let left = cells.length; left; left -= 2) {
      assert.equal(cells.filter(Boolean).length, left);
      assert.ok(validCells(cells, mode));
      const { a, b } = findPair(cells, cols);
      cells[a] = cells[b] = 0;
      ensureMove(cells, cols);
    }
    assert.ok(cells.every((n) => !n));
  }
});
test("Backup rejects odd counts, wrong size, a deadlock, a finished board and invalid hint status", () => {
  const cells = Array(36).fill(0);
  const data = { "linkup:classic:run": { cells, ms: 3100, assisted: true } };
  const load = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-30",
        data,
      }),
    );
  assert.throws(load);
  cells[0] = 1;
  assert.throws(load);
  cells[1] = 1;
  assert.deepEqual(load().data, data);
  assert.equal(validCells(cells, "medium"), false);
  assert.equal(validCells(Array(36).fill(1), "classic"), false);
  cells[1] = 2;
  cells[6] = 2;
  cells[7] = 1;
  assert.throws(load);
  ensureMove(cells, 6);
  data["linkup:classic:run"].assisted = "false";
  assert.throws(load);
});
test("daily shuffles resume at the same cursor, including a forced repair", () => {
  const a = fresh("daily", 20261230),
    b = fresh("daily", 20261230);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.cells, fresh("daily", 20261231).cells);
  const before = a.cursor;
  const copy = JSON.parse(JSON.stringify(b));
  const dead = [0, 0, 0, 0, 1, 2, 0, 2, 1],
    other = dead.slice();
  ensureMove(dead, 3, a);
  ensureMove(other, 3, copy);
  assert.notEqual(a.cursor, before);
  assert.equal(a.cursor, copy.cursor);
  assert.deepEqual(dead, other);
  const load = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-30",
        data: { "linkup:daily:run": b },
      }),
    );
  assert.deepEqual(load().data["linkup:daily:run"], b);
  delete b.cursor;
  assert.throws(load);
});
