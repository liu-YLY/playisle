import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  levels,
  move,
  replay,
  won,
} from "../../src/games/sokoban/rules.ts";
import solutions from "../fixtures/solutions.json" with { type: "json" };
test("Every original map can be completed by replaying legal moves", () => {
  assert.equal(levels.length, 30);
  levels.forEach((map, i) => {
    assert.equal(map.join("").split(".").length - 1, initial(i).boxes.length);
    const path = solutions[i];
    assert.equal(won(replay(i, path)), true);
    assert.equal(won(replay(i, path.slice(0, -1))), false);
  });
});
test("Walls and a second crate stop pushes without changing the board", () => {
  const b = initial(0);
  b.boxes.push(b.player + 2);
  const old = structuredClone(b);
  assert.equal(move(b, "R"), false);
  assert.deepEqual(b, old);
  assert.equal(move(b, "L"), true);
  assert.equal(move(b, "L"), false);
});
