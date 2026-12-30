import test from "node:test";
import assert from "node:assert/strict";
import { levels, initial, move, won, replay } from "../src/sokoban/rules.ts";
import solutions from "./fixtures/solutions.json" with { type: "json" };
import {
  fresh,
  trace,
  settle,
  validBoard,
  center,
} from "../src/bubbles/rules.ts";
import { parseBackup } from "../src/platform/backup.ts";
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
test("Backups accept both new games and reject impossible moves and detached bubbles", () => {
  const data = {
    "sokoban:classic:records": { 0: { steps: 1, pushes: 1 } },
    "sokoban:classic:run": { level: 0, path: "L" },
    "bubbles:classic:run": fresh(),
  };
  const load = () =>
    parseBackup(
      JSON.stringify({
        version: 1,
        format: "playisle",
        createdAt: new Date().toISOString(),
        data,
      }),
    );
  assert.deepEqual(load().data, data);
  data["sokoban:classic:run"].path = "LL";
  assert.throws(load);
  data["sokoban:classic:run"].path = "L";
  const r = run(30);
  r.grid[0] = 1;
  r.grid[24] = 2;
  data["bubbles:classic:run"] = r;
  assert.throws(load);
});
