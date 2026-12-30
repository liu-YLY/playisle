import test from "node:test";
import assert from "node:assert/strict";
import {
  barY,
  bricks,
  fresh,
  paddle,
  radius,
  span,
  tick,
} from "../../src/games/breakout/rules.ts";
import { stages, validStage } from "../../src/games/breakout/stages.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";
function hit(s, i) {
  const b = bricks[i];
  Object.assign(s, {
    x: b.x + 20,
    y: b.y + b.h + radius + 1,
    vx: 0,
    vy: -380,
    active: true,
  });
  return tick(s);
}
test("all layouts require separate hits on reinforced bricks and finish exactly once", () => {
  for (const [n, grid] of stages.entries()) {
    const s = fresh(n);
    let last;
    grid.forEach((value, i) => {
      if (!value) return;
      if (value === 2) {
        const before = s.score;
        assert.equal(hit(s, i), "crack");
        assert.equal(s.score, before);
      }
      last = hit(s, i);
      assert.ok(validStage(s.stage, s.remaining, s.score));
    });
    assert.equal(last, "win");
    assert.equal(tick(s), undefined);
  }
});
test("power changes are temporary, frozen at rest and reset after a miss", () => {
  const s = fresh(0);
  hit(s, 10);
  assert.equal(span(s), 128);
  hit(s, 13);
  s.y = 260;
  tick(s);
  assert.ok(260 - s.y < 3);
  s.y = 450;
  s.vy = 280;
  assert.equal(tick(s), "miss");
  assert.equal(s.stage.slow, 0);
  assert.equal(span(s), 84);
  assert.equal(s.lives, 2);
});
test("campaign backup excludes impossible armor, invalid speed and locked stages", () => {
  const r = fresh(0);
  hit(r, 10);
  const parse = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-30",
        data: { "breakout:stages:run": r },
      }),
    );
  assert.deepEqual(parse().data["breakout:stages:run"], r);
  r.stage.armor[10] = true;
  assert.throws(parse);
  r.stage.armor[10] = false;
  r.vy = 700;
  assert.throws(parse);
  Object.assign(r, fresh(1));
  assert.throws(parse);
});
test("every layout clears through real bounces with a moving paddle", () => {
  for (let i = 0; i < stages.length; i++) {
    const s = fresh(i);
    s.active = true;
    let outcome;
    for (let frame = 0; frame < 120 * 240 && s.active; frame++) {
      if (s.vy > 0 && s.y > barY - 100)
        paddle(s, s.x + Math.sin(frame / 97) * 31);
      outcome = tick(s);
    }
    assert.equal(outcome, "win", "level " + (i + 1));
  }
});
