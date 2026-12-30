import test from "node:test";
import assert from "node:assert/strict";
import { slide, stuck } from "../../src/games/2048/rules.ts";
test("merge once per tile and only in direction of travel", () => {
  const a = slide([2, 2, 2, 2, 2, 2, 4, 0, ...Array(8).fill(0)], "Left");
  assert.deepEqual(a.cells.slice(0, 8), [4, 4, 0, 0, 4, 4, 0, 0]);
  assert.equal(a.gain, 12);
  assert.deepEqual(
    slide([2, 2, 2, ...Array(13).fill(0)], "Right").cells.slice(0, 4),
    [0, 0, 2, 4],
  );
  assert.equal(slide([2, ...Array(15).fill(0)], "Up").changed, false);
  assert.equal(slide([2, ...Array(15).fill(0)], "Down").cells[12], 2);
});
test("full board ends only without adjacent pairs", () => {
  const a = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
  assert(stuck(a));
  a[0] = 4;
  assert(!stuck(a));
});
test("large boards merge once on the last column and never across rows", () => {
  for (const side of [5, 6]) {
    const cells = Array(side ** 2).fill(0);
    for (let i = 1; i <= 4; i++) cells[side * i - 1] = 2;
    const moved = slide(cells, "Down");
    assert.equal(moved.gain, 8);
    assert.equal(moved.cells.at(-1), 4);
    assert.equal(moved.cells.at(-1 - side), 4);
    const full = Array.from(
      cells,
      (_, i) => 2 ** (1 + (((i % side) + Math.floor(i / side)) % 2)),
    );
    assert.ok(stuck(full));
    full[0] = full[side];
    assert.ok(!stuck(full));
  }
});
