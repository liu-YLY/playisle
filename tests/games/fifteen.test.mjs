import { better } from "../../src/platform/records.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  complete,
  shift,
  shuffle,
  solved,
} from "../../src/games/fifteen/rules.ts";

test("reversible whole row, whole column and illegal diagonal", () => {
  const a = solved();
  assert(!shift(a, 10));
  assert(complete(a));
  assert(shift(a, 12));
  assert.deepEqual(a.slice(12), [0, 13, 14, 15]);
  shift(a, 0);
  shift(a, 12);
  shift(a, 15);
  assert(complete(a));
});
test("shuffle is solvable and not solved, fewer moves beat faster time", () => {
  const a = shuffle();
  assert(!complete(a));
  assert.deepEqual(
    [...a].sort((a, b) => a - b),
    Array.from({ length: 16 }, (_, i) => i),
  );
  const inversions = a.reduce(
    (n, v, i) => n + a.slice(i + 1).filter((k) => k && k < v).length,
    0,
  );
  assert.equal((inversions + Math.floor(a.indexOf(0) / 4)) % 2, 1);
  assert(better(2, 4000, 3, 500));
  assert(better(3, 499, 3, 500));
  assert(!better(4, 300, 3, 500));
});
import { solvable } from "../../src/games/fifteen/rules.ts";
test("odd grids can slide entire columns and reject swapped pairs", () => {
  for (const side of [3, 5]) {
    const tiles = solved(side);
    assert.ok(shift(tiles, side - 1));
    assert.equal(tiles[side - 1], 0);
    assert.ok(solvable(tiles));
    shift(tiles, tiles.length - 1);
    assert.ok(complete(tiles));
    const a = shuffle(side);
    assert.ok(solvable(a) && !complete(a));
    const i = a.indexOf(1),
      j = a.indexOf(2);
    [a[i], a[j]] = [2, 1];
    assert.ok(!solvable(a));
  }
});
