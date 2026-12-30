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
