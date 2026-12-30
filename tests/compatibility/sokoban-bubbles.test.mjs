import test from "node:test";
import assert from "node:assert/strict";
import { fresh } from "../../src/games/bubbles/rules.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";
function run(n = 20) {
  return { ...fresh(), grid: Array(n).fill(0), current: 1, next: 2 };
}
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
