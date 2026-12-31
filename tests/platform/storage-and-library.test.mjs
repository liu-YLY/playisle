import {
  play as matchPlay,
  start as matchStart,
} from "../../src/games/match3/rules.ts";
import { store } from "../fixtures/storage.mjs";
import { library, played } from "../../src/platform/library.ts";
import { progressRules } from "../../src/platform/storage/progress.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseBackup,
  previousBackup,
  restore,
  snapshot,
  undoKey,
} from "../../src/platform/storage/backup.ts";
import { recordSegment, totals } from "../../src/platform/statistics.ts";
const legacy = JSON.parse(
  readFileSync(new URL("../fixtures/v1.json", import.meta.url)),
);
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

test("Gomoku daily difficulty records are separate in the same backup", () => {
  const normal = "gomoku:daily:completion";
  const hard = "gomoku:daily-hard:completion";
  const normalResult = { seed: 20270201, seconds: 5, assisted: true };
  const hardResult = { seed: 20270201, seconds: 31, assisted: false };
  const storage = store({
    ...legacy,
    ["arcade:v1:" + normal]: JSON.stringify(normalResult),
    ["arcade:v1:" + hard]: JSON.stringify(hardResult),
  });
  const exported = snapshot(storage);
  const data = parseBackup(JSON.stringify(exported)).data;
  assert.deepEqual(data[normal], normalResult);
  assert.deepEqual(data[hard], hardResult);
  exported.data[hard].seed = 20270230;
  assert.throws(() => parseBackup(JSON.stringify(exported)), /损坏/);
});

const v11c = parseBackup(
  readFileSync(new URL("../fixtures/v11c.json", import.meta.url), "utf8"),
);
test("Legacy saves retain separate difficulty slots; browsing, completion and expired puzzles do not create shortcuts", () => {
  const s = store(legacy);
  globalThis.localStorage = s;
  try {
    assert.equal(library().progress.length, 9);
    assert.equal(library().progress[0].game.id, "fifteen");
    for (const k of Object.keys(legacy)) s.removeItem(k);
    for (const [k, v] of Object.entries(v11c.data))
      s.setItem("arcade:v1:" + k, JSON.stringify(v));
    assert.deepEqual(
      library().progress.map((s) => s.slot),
      [
        "sokoban:classic:run",
        "bubbles:classic:run",
        "gomoku:hard:run",
        "gomoku:dan1:run",
        "gomoku:local:run",
      ],
    );
    assert.deepEqual(snapshot(s).data, v11c.data);
    played("gomoku", "dan1");
    played("bubbles");
    played("gomoku", "hard");
    assert.deepEqual(
      library().recent.map((s) => s.game.id),
      ["gomoku", "bubbles", "sokoban"],
    );
    s.removeItem("arcade:v1:gomoku:hard:run");
    s.setItem("arcade:v1:sudoku:daily:run", JSON.stringify({ seed: 20010101 }));
    assert.deepEqual(
      library().progress.map((s) => s.slot),
      [
        "bubbles:classic:run",
        "gomoku:dan1:run",
        "sokoban:classic:run",
        "gomoku:local:run",
      ],
    );
  } finally {
    delete globalThis.localStorage;
  }
});
test("Collections and play order survive export, replacement with older saves and undo", () => {
  const s = store(legacy);
  const extra = {
    favorites: ["sokoban", "gomoku"],
    playOrder: ["gomoku:dan1:run", "gomoku:hard:run"],
  };
  const before = { ...v11c, data: { ...v11c.data, ...extra } };
  restore(s, parseBackup(JSON.stringify(before)), snapshot(s));
  assert.deepEqual(snapshot(s).data, before.data);
  restore(s, v11c, snapshot(s));
  assert.deepEqual(snapshot(s).data, v11c.data);
  restore(s, previousBackup(s), snapshot(s));
  assert.deepEqual(snapshot(s).data, before.data);
  for (const invalid of [
    { favorites: ["gone"] },
    { favorites: ["snake", "snake"] },
    { playOrder: ["gomoku:unknown:run"] },
    { playOrder: ["sudoku:daily:best"] },
  ]) {
    assert.throws(() =>
      parseBackup(JSON.stringify({ ...before, data: invalid })),
    );
  }
});

test("A fresh 2048 board is hidden but an unscored slide and a flagged minefield are progress", () => {
  const initial = { score: 0, cells: [2, 4, ...Array(14).fill(0)] };
  assert.equal(progressRules["2048"].started(initial), false);
  initial.cells[2] = 2;
  assert.equal(progressRules["2048"].started(initial), true);
  const field = { mines: [], flags: Array(81).fill(false) };
  assert.equal(progressRules.minesweeper.started(field), false);
  field.flags[8] = true;
  assert.equal(progressRules.minesweeper.started(field), true);
});

test("A backup cannot replace a registered mode or reopen terminal and floating boards", () => {
  const b = snapshot(store(legacy));
  function load(k, v) {
    return parseBackup(JSON.stringify({ ...b, data: { [k]: v } }));
  }
  const four = "connect-four:classic:run";
  const ending = {
    cells: [...Array(35).fill(0), 1, 1, 1, 1, 2, 2, 2],
    moves: 7,
  };
  const floating = { cells: [1, ...Array(41).fill(0)], moves: 1 };
  const memory = b.data["memory:classic:run"];
  const mines = b.data["minesweeper:classic:run"];
  const breakout = b.data["breakout:classic:run"];
  const flags = mines.open.slice();
  for (const [k, v] of [
    [four, ending],
    [four, floating],
    ["catch-cat:classic:run", { current: { cat: 0, walls: [1, 2], steps: 1 } }],
    [
      "catch-cat:classic:run",
      { current: { cat: 60, walls: [59, 61, 49, 50, 71, 72], steps: 1 } },
    ],
    [
      "memory:classic:run",
      { ...memory, matched: memory.deck.map((_, i) => i) },
    ],
    ["minesweeper:classic:run", { ...mines, flags }],
    ["breakout:classic:run", { ...breakout, remaining: Array(40).fill(false) }],
    ["breakout:classic:run", { ...breakout, vy: 0 }],
    ["breakout:classic:run", { ...breakout, vx: 0, vy: -1e-100 }],
    [
      "2048:classic:run",
      { cells: Array(16).fill(0), score: 0, continued: false },
    ],
    ["gomoku:normal:stats", { mode: "local", rounds: 1, days: {} }],
    ["snake:classic:stats", { rounds: 1, days: { "2026-02-30": 2000 } }],
  ])
    assert.throws(() => load(k, v), /损坏/, k);
  assert.doesNotThrow(() =>
    load(four, {
      cells: [...Array(35).fill(0), 1, 1, 1, 0, 2, 2, 0],
      moves: 5,
    }),
  );
});
test("memory backups preserve complete triples and reject mismatched boards or spent lives", () => {
  const triple = {
    deck: Array.from({ length: 24 }, (_, i) => i % 8),
    matched: [0, 8, 16],
    attempts: 1,
    ms: 1024,
  };
  const data = { "memory:triple:run": triple, "memory:triple:bestTime": 14300 };
  const parse = (data) =>
    parseBackup(JSON.stringify({ ...snapshot(store(legacy)), data }));
  assert.deepEqual(parse(data).data, data);
  assert.throws(() =>
    parse({ "memory:triple:run": { ...triple, matched: [0, 8] } }),
  );
  assert.throws(() => parse({ "memory:hard:run": triple }));
  assert.throws(() =>
    parse({
      "memory:challenge:run": {
        ...triple,
        deck: triple.deck.slice(0, 16),
        matched: [],
        attempts: 8,
      },
    }),
  );
});
test("match3 imports stable saves per mode, undo restores pre-match3 keys", () => {
  const storage = store(legacy),
    old = snapshot(storage);
  const level = matchPlay(matchStart(0), 19, 20).run;
  const data = {
    ...old.data,
    "match3:classic:run": { ...level, level: -1, left: 29 },
    "match3:stages:run": level,
    "match3:mode": "stages",
  };
  const parse = (run) =>
    parseBackup(
      JSON.stringify({ ...old, data: { ...data, "match3:stages:run": run } }),
    );
  restore(storage, parse(level), old);
  assert.deepEqual(snapshot(storage).data, data);
  restore(storage, previousBackup(storage), snapshot(storage));
  assert.deepEqual(snapshot(storage).data, old.data);
  for (const change of [
    { cells: Array(64).fill(2) },
    { left: 0 },
    { level: 1 },
    { score: 500 },
    { seed: -1 },
  ]) {
    assert.throws(() => parse({ ...level, ...change }));
  }
});

test("import requires a playable snake, solvable tiles and alternating drops", () => {
  const backup = snapshot(store(legacy));
  const load = (id, run) =>
    parseBackup(
      JSON.stringify({
        ...backup,
        data: { [id + ":classic:run"]: run },
      }),
    );
  const tiles = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 13, 14, 15, 12];
  const snake = { body: [20, 21, 41, 40], dir: "Left", food: 1 };
  const cells = Array(42).fill(0);
  cells[35] = 1;
  cells[28] = 2;
  load("connect-four", { cells, moves: 2 });
  load("fifteen", { tiles, steps: 1, ms: 40 });
  load("snake", snake);
  cells[35] = 2;
  cells[28] = 1;
  assert.throws(() => load("connect-four", { cells, moves: 2 }), /损坏/);
  [tiles[0], tiles[1]] = [tiles[1], tiles[0]];
  const broken = { tiles, steps: 1, ms: 40 };
  assert.throws(() => load("fifteen", broken), /损坏/);
  const original = store({
    ...legacy,
    "arcade:v1:fifteen:classic:run": JSON.stringify(broken),
  });
  assert.throws(() => snapshot(original), /数字华容道.*重新开局/);
  assert.equal(
    original.getItem("arcade:v1:snake:classic:run"),
    legacy["arcade:v1:snake:classic:run"],
  );
  assert.throws(
    () => load("snake", { ...snake, body: [20, 21, 22, 24] }),
    /损坏/,
  );
  assert.throws(
    () => load("snake", { ...snake, body: [21, 20, 19, 18], dir: "Right" }),
    /损坏/,
  );
  assert.throws(() => load("snake", { ...snake, dir: "Up" }), /损坏/);
});
