import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseBackup,
  snapshot,
  restore,
  previousBackup,
  undoKey,
} from "../src/platform/backup.ts";
import { recordSegment, totals } from "../src/platform/statistics.ts";
const legacy = JSON.parse(
  readFileSync(new URL("./fixtures/v1.json", import.meta.url)),
);
function store(data = {}) {
  const raw = new Map(Object.entries(data));
  return {
    getItem: (k) => raw.get(k) ?? null,
    setItem: (k, v) => raw.set(k, v),
    removeItem: (k) => raw.delete(k),
  };
}
test("V1.0 saves and settings survive round trip, both minefields remain independent", () => {
  const storage = store(legacy),
    exported = snapshot(storage);
  assert.equal(
    Object.keys(exported.data).filter((k) => k.endsWith(":run")).length,
    9,
  );
  assert.equal(Object.keys(exported.data).length, Object.keys(legacy).length);
  const destination = store({
    other: "unchanged",
    "arcade:v1:unknown": "kept",
    "arcade:v1:memory:classic:best": "18",
  });
  const before = snapshot(destination);
  restore(destination, parseBackup(JSON.stringify(exported)), before);
  for (const [k, v] of Object.entries(legacy))
    assert.equal(destination.getItem(k), v);
  assert.equal(destination.getItem("other"), "unchanged");
  assert.equal(destination.getItem("arcade:v1:unknown"), "kept");
  assert.deepEqual(snapshot(destination).data, exported.data);
  restore(destination, previousBackup(destination), snapshot(destination));
  assert.deepEqual(snapshot(destination).data, before.data);
});
test("malformed backups, unknown keys and unsupported versions never reach storage", () => {
  const good = snapshot(store(legacy));
  for (const b of [
    { ...good, version: 2 },
    { ...good, data: {} },
    { ...good, data: { unknown: 1 } },
    { ...good, data: { "2048:classic:best": "<img>" } },
    { ...good, data: { "snake:classic:run": { body: [] } } },
    { ...good, data: { "memory:classic:run": { deck: Array(16).fill(9) } } },
  ]) {
    assert.throws(() => parseBackup(JSON.stringify(b)));
  }
  assert.throws(() => parseBackup("broken"));
});
test("restore aborts if a live game changed after preview", () => {
  const s = store(legacy),
    before = snapshot(s);
  s.setItem("arcade:v1:dark", "false");
  assert.throws(() => restore(s, before, before), /变化/);
  assert.equal(s.getItem("arcade:v1:dark"), "false");
  assert.equal(s.getItem(undoKey), null);
});
test("failed write restores original data and previous undo snapshot", () => {
  const s = store({ ...legacy, [undoKey]: "prior" }),
    before = snapshot(s),
    write = s.setItem;
  s.setItem = (k, v) => {
    if (k === "arcade:v1:recent" && v === '"snake"') throw Error("quota");
    write(k, v);
  };
  assert.throws(() =>
    restore(s, { ...before, data: { dark: false, recent: "snake" } }, before),
  );
  assert.deepEqual(snapshot(s).data, before.data);
  assert.equal(s.getItem(undoKey), "prior");
});
test("count only active segments and assign time to local calendar days", () => {
  const s = { days: {}, rounds: 0 };
  recordSegment(s, 3000, false, new Date(2026, 0, 2, 0, 0, 1));
  assert.deepEqual(s.days, { "2026-01-01": 2000, "2026-01-02": 1000 });
  recordSegment(s, 500, true, new Date(2026, 0, 2, 1, 5));
  assert.equal(s.rounds, 1);
  assert.equal(totals(s), 3500);
});
