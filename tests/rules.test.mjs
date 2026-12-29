import test from "node:test";
import assert from "node:assert/strict";
import { slide, stuck } from "../src/2048/rules.ts";
import {
  neighbors,
  trap,
  edge,
  newCat,
  escapeStep,
} from "../src/catch-cat/rules.ts";
test("odd and even rows connect reciprocally without wrapping", () => {
  assert.deepEqual(neighbors(60), [59, 49, 50, 61, 72, 71]);
  assert.deepEqual(neighbors(0), [1, 11]);
  for (let i = 0; i < 121; i++)
    for (const n of neighbors(i)) assert.ok(neighbors(n).includes(i));
});
test("random board starts with eight distinct walls and a route", () => {
  const s = newCat();
  assert.equal(new Set(s.walls).size, 8);
  assert(!s.walls.includes(60));
  assert.notEqual(escapeStep(60, s.walls), undefined);
});
test("last exit closed wins even with open cells inside", () => {
  const walls = Array.from({ length: 121 }, (_, n) => n).filter(
    (n) => edge(n) && n !== 5,
  );
  const s = { cat: 60, walls, steps: 3 };
  assert.equal(trap(s, 60), undefined);
  assert.equal(trap(s, 0), undefined);
  assert.equal(trap(s, 5).outcome, "win");
  assert.equal(trap(s, 1), undefined);
  assert.equal(trap(s, 59).outcome, "playing");
  assert.equal(s.walls.length, 39);
});
test("cat escapes through only available edge", () => {
  const result = trap({ cat: 16, walls: [6], steps: 0 }, 30);
  assert.equal(result.outcome, "loss");
  assert.equal(result.state.cat, 5);
});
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
