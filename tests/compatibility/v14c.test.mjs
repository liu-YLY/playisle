import assert from "node:assert/strict";
import test from "node:test";
import { slots } from "../../src/platform/library.ts";
import {
  parseBackup,
  previousBackup,
  restore,
  snapshot,
} from "../../src/platform/storage/backup.ts";
import { store } from "../fixtures/storage.mjs";
import v14 from "../fixtures/v14c.json" with { type: "json" };
import v11 from "../fixtures/v11c.json" with { type: "json" };

test("all 61 V1.4-C slots still resolve and survive replacement and undo", () => {
  const registered = new Set(slots.map(({ slot }) => slot));
  const runs = Object.keys(v14.data).filter((k) => k.endsWith(":run"));
  assert.equal(runs.length, 61);
  for (const k of runs) assert.ok(registered.has(k), k);
  const storage = store();
  restore(storage, v11, snapshot(storage));
  const incoming = parseBackup(JSON.stringify(v14));
  restore(storage, incoming, snapshot(storage));
  assert.deepEqual(snapshot(storage).data, v14.data);
  restore(storage, previousBackup(storage), snapshot(storage));
  assert.deepEqual(snapshot(storage).data, v11.data);
});
