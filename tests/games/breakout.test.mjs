import test from "node:test";
import assert from "node:assert/strict";
import {
  barY,
  fresh,
  paddle,
  radius,
  step,
  tick,
} from "../../src/games/breakout/rules.ts";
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
