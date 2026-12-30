import assert from "node:assert/strict";
import test from "node:test";
import { store } from "../fixtures/storage.mjs";
import {
  read,
  revisionKey,
  watchRun,
  write,
  writePreference,
} from "../../src/platform/storage/local.ts";

test("stale games can change preferences but cannot overwrite a newer board", () => {
  const name = "snake:classic:run";
  globalThis.document = { querySelector: () => true };
  const storage = store({ ["arcade:v1:" + name]: "1" });
  globalThis.localStorage = storage;
  watchRun(name);
  assert.equal(read(name, 0), 1);

  storage.setItem("arcade:v1:" + name, "2");
  assert.equal(write(name, 3), undefined);
  assert.equal(writePreference("muted", true), true);
  assert.equal(read("muted", false), true);

  storage.setItem(revisionKey, "1");
  assert.equal(write(name, 4), undefined);
  assert.equal(writePreference("reduceMotion", true), true);
  assert.equal(read("reduceMotion", false), true);
  assert.equal(read(name, 0), 2);
});
