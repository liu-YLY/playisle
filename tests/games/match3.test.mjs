import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  matches,
  moves,
  play,
  stages,
  start,
  status,
} from "../../src/games/match3/rules.ts";
const routes = JSON.parse(
  readFileSync(new URL("../fixtures/match3.json", import.meta.url)),
);
const stripes = () =>
  Array.from({ length: 64 }, (_, i) => ((i % 8) + (i >> 3)) % 6);
test("row boundaries and non-scoring swaps leave the deal intact", () => {
  const r = start(0);
  for (const pair of [
    [7, 8],
    [1, 10],
    [0, 1],
  ])
    assert.equal(play(r, ...pair), null);
  assert.deepEqual(r, start(0));
});
test("crosses count once and never bridge across rows", () => {
  const c = stripes();
  for (const i of [19, 26, 27, 28, 35]) c[i] = 5;
  assert.deepEqual(
    matches(c).sort((a, b) => a - b),
    [19, 26, 27, 28, 35],
  );
});
test("a fixed last swap resolves all three waves before judging the goal", () => {
  const r = { ...start(0), left: 1, score: 300 };
  const m = play(r, 19, 20);
  assert.deepEqual(
    m.waves.map((x) => x.points),
    [30, 80, 90],
  );
  assert.equal(m.run.score, 500);
  assert.equal(status(m.run), "won");
  assert.equal(play(m.run, 0, 1), null);
  assert.equal(status(play({ ...r, score: 290 }, 19, 20).run), "lost");
});
test("a dead refill is replaced without an extra move or score", () => {
  const cells = stripes();
  cells.splice(0, 4, 0, 0, 1, 0);
  const m = play({ ...start(0), cells, seed: 6 }, 2, 3);
  assert.equal(m.shuffled, true);
  assert.equal(moves(m.waves.at(-1).cells).length, 0);
  assert.equal(m.run.score, 30);
  assert.equal(m.run.left, 17);
  assert.ok(moves(m.run.cells).length);
  assert.deepEqual(matches(m.run.cells), []);
});
test("every fixed level can be cleared from a fresh deal across saves", () => {
  assert.equal(routes.length, stages.length);
  for (const [i, path] of routes.entries()) {
    let r = start(i);
    for (const pair of path) {
      assert.deepEqual(matches(r.cells), []);
      r = play(JSON.parse(JSON.stringify(r)), ...pair).run;
    }
    assert.equal(status(r), "won");
  }
});
