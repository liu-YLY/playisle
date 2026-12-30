import assert from "node:assert/strict";
import test from "node:test";
import {
  parseBackup,
  previousBackup,
  restore,
  snapshot,
} from "../../src/platform/storage/backup.ts";
import { store } from "../fixtures/storage.mjs";
import v14 from "../fixtures/v14c.json" with { type: "json" };
import { newCat, trap } from "../../src/games/catch-cat/rules.ts";
import { fresh, settle, trace } from "../../src/games/bubbles/rules.ts";
import { fresh as field, reveal } from "../../src/games/minesweeper/rules.ts";
import { shift, solved } from "../../src/games/fifteen/rules.ts";

test("classic and expanded boards coexist through export, replacement and undo", () => {
  const tiles = solved(5);
  shift(tiles, 4);
  const previous = {
    cat: 60,
    walls: [47, 69, 36, 80, 26, 27, 29, 40, 52, 74, 84, 95, 94, 93, 92],
    steps: 0,
  };
  const current = { cat: 50, walls: [...previous.walls, 57], steps: 1 };
  const cape = newCat("cape");
  const bubbles = fresh("coral");
  settle(bubbles, trace(bubbles, 0).spot, "coral");
  const mines = field(8);
  mines.custom = { size: 8, total: 12 };
  reveal(mines, 2, "custom");
  const data = {
    ...v14.data,
    "2048:giant:run": {
      cells: [2, 2, 4, ...Array(33).fill(0)],
      score: 4,
      continued: false,
    },
    "snake:wrap:run": { body: [20, 39, 38, 37], food: 30, dir: "Right" },
    "minesweeper:custom:run": mines,
    "minesweeper:classic:records": { "8-12": 42 },
    "bubbles:coral:run": bubbles,
    "fifteen:large:run": { tiles, steps: 4, ms: 360 },
    "catch-cat:reef:run": { previous, current },
    "catch-cat:cape:run": {
      previous: cape,
      current: trap(cape, 77, "cape").state,
    },
  };
  const load = (patch = {}) =>
    parseBackup(JSON.stringify({ ...v14, data: { ...data, ...patch } }));
  const s = store();
  restore(s, v14, snapshot(s));
  restore(s, load(), snapshot(s));
  assert.deepEqual(snapshot(s).data, data);
  const second = trap(current, 0, "reef");
  assert.equal(second.outcome, "playing");
  assert.equal(trap(second.state, 1, "reef").outcome, "timeout");
  restore(s, previousBackup(s), snapshot(s));
  assert.deepEqual(snapshot(s).data, v14.data);
  for (const patch of [
    { "2048:classic:run": data["2048:giant:run"] },
    { "2048:sprint:run": { ...v14.data["2048:classic:run"], left: 0 } },
    { "snake:classic:run": data["snake:wrap:run"] },
    {
      "snake:isles:run": { body: [105, 104, 103, 102], dir: "Right", food: 15 },
    },
    { "minesweeper:custom:run": { ...mines, custom: { size: 9, total: 12 } } },
    { "minesweeper:classic:records": { "6-30": 3 } },
    { "bubbles:coral:run": { ...bubbles, shots: 20 } },
    { "fifteen:small:run": data["fifteen:large:run"] },
    { "catch-cat:reef:run": { current: newCat("cove") } },
  ])
    assert.throws(() => load(patch), /损坏/);
});
