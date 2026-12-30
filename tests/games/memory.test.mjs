import test from "node:test";
import assert from "node:assert/strict";
import { deal, flip } from "../../src/games/memory/rules.ts";
test("each symbol has one partner, same-card and third clicks ignored", () => {
  const s = deal(),
    shown = [];
  assert.deepEqual(
    [...s.deck].sort(),
    [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7],
  );
  flip(s, shown, 0);
  assert.equal(flip(s, shown, 0), "ignore");
  assert.equal(
    flip(
      s,
      shown,
      s.deck.findIndex((n) => n !== s.deck[0]),
    ),
    "miss",
  );
  assert.equal(flip(s, shown, 5), "ignore");
  assert.equal(s.attempts, 1);
});
test("last pair wins once", () => {
  const s = deal(),
    shown = [];
  for (let i = 0; i < 8; i++) {
    flip(s, shown, s.deck.indexOf(i));
    assert.equal(
      flip(s, shown, s.deck.lastIndexOf(i)),
      i === 7 ? "won" : "pair",
    );
  }
  assert.equal(flip(s, shown, 1), "ignore");
  assert.equal(s.attempts, 8);
});
test("memory boards finish only on their last complete group", () => {
  for (const [mode, groups, n] of [
    ["easy", 6, 2],
    ["advanced", 10, 2],
    ["hard", 15, 2],
    ["triple", 8, 3],
    ["challenge", 8, 2],
  ]) {
    const run = deal(mode),
      shown = [];
    if (mode === "challenge") run.attempts = 7;
    assert.equal(run.deck.length, groups * n);
    for (let v = 0; v < groups; v++) {
      const group = run.deck.flatMap((x, i) => (x === v ? [i] : []));
      assert.equal(group.length, n);
      group.forEach((i, j) =>
        assert.equal(
          flip(run, shown, i, mode),
          j < n - 1 ? "first" : v === groups - 1 ? "won" : "pair",
        ),
      );
    }
    assert.equal(run.attempts, groups + (mode === "challenge" ? 7 : 0));
  }
});
test("two alike in a triple are a miss and lock input until covered", () => {
  const run = deal("triple"),
    shown = [];
  for (const i of [run.deck.indexOf(0), run.deck.lastIndexOf(0)])
    flip(run, shown, i, "triple");
  assert.equal(run.attempts, 0);
  assert.equal(flip(run, shown, run.deck.indexOf(1), "triple"), "miss");
  assert.equal(flip(run, shown, run.deck.indexOf(2), "triple"), "ignore");
  assert.deepEqual(run.matched, []);
});
