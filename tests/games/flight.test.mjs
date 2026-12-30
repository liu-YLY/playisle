import test from "node:test";
import assert from "node:assert/strict";
import { fresh, sortie, tick } from "../../src/games/flight/rules.ts";
test("shield absorbs a volley once and immunity prevents stacked damage", () => {
  const s = sortie(fresh());
  s.time = 1;
  s.shield = 1;
  s.immune = 0;
  s.fire = Array.from({ length: 4 }, () => ({ x: s.x, y: s.y, vx: 0, vy: 0 }));
  tick(s, 0, 0);
  assert.equal(s.lives, 3);
  assert.equal(s.shield, 0);
});
test("boss is counted once, leaving the checkpoint unchanged", () => {
  const c = { wave: 5, score: 300, lives: 2 },
    s = sortie(c);
  s.time = 1440;
  tick(s, 0, 0);
  const boss = s.enemies[0];
  boss.hp = 1;
  boss.y = 80;
  s.shots = [{ x: 180, y: 80, vx: 0, vy: -7 }];
  assert.equal(tick(s, 0, 0), "win");
  assert.equal(tick(s, 0, 0), undefined);
  assert.equal(s.score, 1300);
  assert.equal(sortie(c).score, 300);
});
test("all five waves can be completed from the previous checkpoint", () => {
  let checkpoint = fresh();
  for (let i = 1; i <= 5; i++) {
    const s = sortie(checkpoint);
    let result;
    while (!s.done && s.time < 6000) {
      const target = s.enemies.find((e) => e.boss) ?? s.enemies[0];
      const x = target?.boss
        ? 180 + 116 * Math.sin((target.age + 40) * 0.025)
        : (target?.x ?? s.x);
      result = tick(s, Math.sign(x - s.x), 0);
    }
    assert.equal(result, i === 5 ? "win" : "next");
    checkpoint = { wave: i + 1, score: s.score, lives: s.lives };
  }
});
