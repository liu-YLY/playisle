import test from "node:test";
import assert from "node:assert/strict";
import { deal, flip } from "../src/memory/rules.ts";
import {
  fresh,
  tick,
  paddle,
  barY,
  radius,
  step,
} from "../src/breakout/rules.ts";
import {
  fresh as empty,
  play,
  winner,
  search,
  landing,
} from "../src/connect-four/rules.ts";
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
const ball = (props) => ({ ...fresh(), active: true, ...props });
test("corner reflects both axes; paddle edge steers outwards", () => {
  const s = ball({ x: 7, y: 7, vx: -130, vy: -190 });
  tick(s);
  assert(s.vx > 0 && s.vy > 0);
  paddle(s, 0);
  assert.equal(s.bar, 42);
  Object.assign(s, { x: 83, y: barY - radius - 1, vy: 265 });
  assert.equal(tick(s), "bounce");
  assert(s.vx > 0 && s.vy < 0);
});
test("brick seam scores only once, last brick ends the round", () => {
  const s = ball({ x: 56, y: 24, vx: 0, vy: 250 });
  assert.equal(tick(s), "brick");
  tick(s);
  assert.equal(s.score, 10);
  s.remaining.fill(false);
  s.remaining[1] = true;
  Object.assign(s, { x: 62, y: 24, vy: 250 });
  assert.equal(tick(s), "win");
  assert(!s.active);
});
test("miss costs one life and resets serve, last miss ends game", () => {
  const s = ball({ y: 446, vy: 250 });
  assert.equal(tick(s), "miss");
  tick(s);
  assert.equal(s.lives, 2);
  Object.assign(s, { lives: 1, y: 446, vy: 250, active: true });
  assert.equal(tick(s), "loss");
});
test("fixed physics step produces same position at 60 and 120 Hz", () => {
  function run(rate) {
    const s = ball({});
    for (let frame = 0; frame < rate; frame++)
      for (let i = 0; i < 1 / rate / step; i++) tick(s);
    return s;
  }
  assert.deepEqual(run(60), run(120));
});
test("four directions, no wrap and full column rejects move", () => {
  for (const line of [
    [0, 1, 2, 3],
    [0, 7, 14, 21],
    [3, 9, 15, 21],
    [1, 9, 17, 25],
    [4, 5, 6, 7],
  ]) {
    const { cells } = empty();
    line.forEach((n) => (cells[n] = 1));
    assert.equal(!!winner(cells), line[0] !== 4);
  }
  const s = empty();
  for (let i = 0; i < 6; i++) play(s, 1, 1 + (i % 2));
  assert.equal(play(s, 1, 1), undefined);
  assert.equal(s.moves, 6);
});
test("no duplicate move, search blocks immediate threat and preserves board", () => {
  const s = empty();
  for (const col of [0, 6, 1, 6, 2]) play(s, col, 1 + (s.moves % 2));
  const before = s.cells.slice();
  assert.equal(play(s, 3, 1), undefined);
  assert.equal(search(s.cells).col, 3);
  assert.deepEqual(s.cells, before);
});
test("alpha-beta agrees with exhaustive shallow search", () => {
  function exhaustive(cells, depth, max) {
    if (!depth) return search(cells, 0).score;
    const results = [];
    for (let c = 0; c < 7; c++) {
      const a = cells.slice();
      a[landing(a, c)] = max ? 2 : 1;
      results.push(exhaustive(a, depth - 1, !max));
    }
    return (max ? Math.max : Math.min)(...results);
  }
  const s = empty();
  play(s, 3, 1);
  assert.equal(search(s.cells, 3).score, exhaustive(s.cells, 3, true));
});
test("last drop can win instead of drawing", () => {
  const cells = "112211222112211122112221122111221122211221"
    .split("")
    .map(Number);
  assert(!winner(cells));
  const a = { cells: cells.slice(), moves: 41 };
  a.cells[2] = 0;
  assert.equal(play(a, 2, 2).outcome, "draw");
  const b = { cells: cells.slice(), moves: 41 };
  b.cells[1] = 0;
  b.cells[4] = 2;
  assert(!winner(b.cells));
  assert.equal(play(b, 1, 2).outcome, "loss");
});

test("A missing computer move cannot fall into a neighboring column", () => {
  const board = empty();
  assert.equal(play(board, -1, 1), undefined);
  assert.deepEqual(board, empty());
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
