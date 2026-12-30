import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { selectGames } from "../../scripts/game-selection.mjs";
import { store } from "../fixtures/storage.mjs";

globalThis.__PLAYISLE_GAME_IDS__ = ["snake", "gomoku"];
const { allGames, catalog } = await import("../../src/platform/catalog.ts");
const { library } = await import("../../src/platform/library.ts");
const { parseBackup, restore, snapshot, previousBackup } =
  await import("../../src/platform/storage/backup.ts");

test("selection retains catalog order and rejects unknown or duplicate entries", () => {
  assert.equal(selectGames(allGames), allGames);
  assert.deepEqual(
    selectGames(allGames, { include: ["snake", "gomoku"] }).map(
      (game) => game.id,
    ),
    ["gomoku", "snake"],
  );
  for (const include of [[], ["unknown"], ["snake", "snake"], "gomoku"])
    assert.throws(() => selectGames(allGames, { include }), /include/);
});

test("a restricted catalog hides shortcuts while preserving an all-games backup", () => {
  const imported = parseBackup(
    readFileSync(new URL("../fixtures/v14c.json", import.meta.url), "utf8"),
  );
  const storage = store({});
  globalThis.localStorage = storage;
  try {
    assert.deepEqual(
      catalog.map((game) => game.id),
      ["gomoku", "snake"],
    );
    assert.deepEqual(library().progress, []);
    restore(storage, imported, snapshot(storage));
    assert.ok(library().progress.length > 0);
    assert.ok(library().progress.every(({ game }) => catalog.includes(game)));
    assert.deepEqual(snapshot(storage).data, imported.data);
    restore(storage, previousBackup(storage), snapshot(storage));
    assert.deepEqual(snapshot(storage).data, {});
  } finally {
    delete globalThis.localStorage;
  }
});
