import test from "node:test";
import assert from "node:assert/strict";
import {
  center,
  fresh,
  settle,
  trace,
  validBoard,
} from "../../src/games/bubbles/rules.ts";
function run(n = 20) {
  return { ...fresh(), grid: Array(n).fill(0), current: 1, next: 2 };
}
test("A three-bubble bridge pops and drops unsupported colors, retaining a separate anchor", () => {
  const r = run(30);
  r.grid[0] = 2;
  r.grid[4] = 1;
  r.grid[14] = 1;
  r.grid[25] = 3;
  r.combo = 1;
  assert.equal(settle(r, 13), "play");
  assert.deepEqual(r.grid.filter(Boolean), [2]);
  assert.equal(r.score, 80);
  r.current = 2;
  r.grid[1] = 2;
  assert.equal(settle(r, 2), "win");
});
test("Bank shots land on an empty hex and descent preserves horizontal positions", () => {
  const r = run(10);
  r.grid.fill(2);
  r.shots = 5;
  const { path, spot } = trace(r, 1);
  assert.ok(path.some((p, i) => i && p.x < path[i - 1].x));
  assert.ok(!r.grid[spot]);
  const x = center(r, spot).x;
  assert.equal(settle(r, spot), "play");
  assert.equal(center(r, spot + 10).x, x);
  assert.equal(r.grid[spot + 10], 1);
  assert.ok(validBoard(r.grid, r.offset));
});
test("A shot crossing the limit ends the round unless it clears the stack", () => {
  const r = run(120);
  for (let i = 4; i < 120; i += 10) r.grid[i] = 2;
  assert.equal(settle(r, trace(r, 0).spot), "loss");
});
import { blast, targets } from "../../src/games/bubbles/rules.ts";
test("fixed shots solve every target even after a save round trip", () => {
  for (const [mode, angles] of Object.entries({
    lagoon: [0, 0.1, 0.15],
    coral: [0, 0.05, 0, -0.25, 0],
    abyss: [0, 0.1, 0.2, 0, 0.35, 0, 0.15, -0.05, 0.15],
  })) {
    let r = fresh(mode);
    angles.forEach((angle, i) => {
      r = JSON.parse(JSON.stringify(r));
      assert.equal(blast(r, mode), i === 4);
      const result = settle(r, trace(r, angle).spot, mode);
      assert.equal(result, i === angles.length - 1 ? "win" : "play");
    });
    assert.ok(r.score >= targets[mode].score);
  }
  const s = fresh("lagoon");
  s.shots = 17;
  assert.equal(settle(s, trace(s, 0).spot, "lagoon"), "loss");
});
