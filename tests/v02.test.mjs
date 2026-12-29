import { better } from "../src/records.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { advance, nextTurn, speed, fresh } from "../src/snake/rules.ts";
import {
  reveal,
  adjacent,
  fresh as minefield,
  modes,
} from "../src/minesweeper/rules.ts";
import { shift, shuffle, solved, complete } from "../src/fifteen/rules.ts";

test("one legal turn per tick, no reversal", () => {
  assert.equal(nextTurn("Right", undefined, "Left"), undefined);
  assert.equal(
    nextTurn("Right", nextTurn("Right", undefined, "Up"), "Left"),
    "Up",
  );
});
test("wall and body collisions versus vacating tail", () => {
  const s = fresh();
  s.body = [19, 18, 17, 16];
  assert.equal(advance(s, "Right"), "loss");
  s.body = [21, 20, 40, 41, 42];
  assert.equal(advance(s, "Down"), "loss");
  s.body.pop();
  assert.equal(advance(s, "Down"), "move");
});
test("apple avoids body, speed increases every five apples, last cell wins", () => {
  const s = fresh();
  s.food = 209;
  assert.equal(advance(s, "Right"), "eat");
  assert(!s.body.includes(s.food));
  assert.equal(speed(4), speed(8));
  assert(speed(9) < speed(8));
  assert(speed(400) > 0);
  s.body = Array.from({ length: 399 }, (_, i) => 398 - i);
  s.food = 399;
  assert.equal(advance(s, "Right"), "win");
});
test("a flag does not start the round, first reveal is safe with exact mine count", () => {
  for (const [mode, { size, total }] of Object.entries(modes)) {
    const s = minefield(size);
    s.flags[0] = true;
    assert.equal(reveal(s, 0, mode), "ignored");
    assert.equal(s.mines.length, 0);
    reveal(s, 1, mode);
    assert.equal(s.open[1], true);
    assert(!s.mines.includes(1));
    assert.equal(new Set(s.mines).size, total);
  }
});
test("no edge wrap, cascade skips flags and last safe reveal wins", () => {
  const s = minefield(9);
  s.mines = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  s.flags[80] = true;
  assert.equal(adjacent(17, 9, s.mines), 2);
  assert.equal(reveal(s, 72, "classic"), "playing");
  assert(!s.open[80]);
  assert(s.open[79]);
  assert.equal(reveal(s, 9, "classic"), "loss");
  s.flags[80] = false;
  assert.equal(reveal(s, 80, "classic"), "win");
});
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
