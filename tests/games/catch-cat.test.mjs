import test from "node:test";
import assert from "node:assert/strict";
import {
  edge,
  escapeStep,
  neighbors,
  newCat,
  trap,
} from "../../src/games/catch-cat/rules.ts";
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
test("all three island puzzles close on the last allowed turn, otherwise time runs out", () => {
  for (const [mode, route] of Object.entries({
    cove: [38, 82],
    reef: [57, 63, 28],
    cape: [16, 56, 64, 104],
  })) {
    let state = newCat(mode);
    route.forEach((n, i) => {
      const result = trap(state, n, mode);
      assert.equal(result.outcome, i === route.length - 1 ? "win" : "playing");
      state = result.state;
    });
  }
  const first = trap(newCat("cove"), 0, "cove");
  assert.equal(trap(first.state, 1, "cove").outcome, "timeout");
});
