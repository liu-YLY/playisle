import assert from "node:assert/strict";
import test from "node:test";
import {
  advance,
  fresh,
  nextTurn,
  speed,
} from "../../src/games/snake/rules.ts";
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
