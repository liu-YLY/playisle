import test from "node:test";
import assert from "node:assert/strict";
import {
  bank,
  clues,
  dailyPuzzle,
  fresh,
  lines,
  solved,
  stroke,
} from "../../src/games/nonogram/rules.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";
import {
  completeDaily,
  completion,
  dailySeed,
} from "../../src/platform/daily.ts";
import { dateKey } from "../../src/platform/statistics.ts";

// Enumerate all possible lines independently of the clue generator. A cell
// fixed by every remaining line is forced in every possible solution.
function candidates(n) {
  const byHint = new Map();
  for (let i = 0; i < 2 ** n; i++) {
    const row = i.toString(2).padStart(n, "0");
    const hint =
      row
        .split("0")
        .filter(Boolean)
        .map((s) => s.length)
        .join() || "0";
    if (!byHint.has(hint)) byHint.set(hint, []);
    byHint.get(hint).push(row);
  }
  return byHint;
}
test("60 distinct pictures are fully forced by row and column clues without guessing", () => {
  const pictures = new Set(),
    ids = new Set();
  for (const [mode, n] of [
    ["classic", 5],
    ["medium", 10],
    ["hard", 15],
  ]) {
    const options = candidates(n);
    assert.equal(bank[mode].length, 20);
    for (const p of bank[mode]) {
      const answer = p.rows.join("");
      assert.equal(p.rows.length, n);
      assert.ok(p.rows.every((r) => r.length === n && /^[01]+$/.test(r)));
      pictures.add(answer);
      ids.add(p.id);
      const cells = Array(n * n).fill("?");
      const sets = lines(p.rows).map((row, k) => ({
        idx: Array.from({ length: n }, (_, i) =>
          k < n ? k * n + i : i * n + k - n,
        ),
        possible: options.get(clues(row).join()),
      }));

      while (cells.includes("?")) {
        const before = cells.join("");
        for (const line of sets) {
          line.possible = line.possible.filter((row) =>
            line.idx.every(
              (at, i) => cells[at] === "?" || cells[at] === row[i],
            ),
          );
          assert.ok(line.possible.length, p.id);
          line.idx.forEach((at, i) => {
            const first = line.possible[0][i];
            if (line.possible.every((row) => row[i] === first))
              cells[at] = first;
          });
        }
        assert.notEqual(cells.join(""), before, p.id + " still ambiguous");
      }
      assert.equal(cells.join(""), answer);
    }
  }
  assert.equal(pictures.size, 60);
  assert.equal(ids.size, 60);
});
test("Empty lines, separated blocks, crossed notes and grouped undo", () => {
  assert.deepEqual(clues("00200"), [0]);
  assert.deepEqual(clues("11211"), [2, 2]);
  const p = bank.classic[0],
    r = fresh(p, 0);
  const before = r.cells;
  assert.equal(stroke(r, before), false);
  r.cells = "111" + before.slice(3);
  stroke(r, before);
  assert.equal(r.history.pop(), before);
  assert.ok(solved(p, p.rows.join("").replaceAll("0", "2")));
});
test("The daily rotation spans year boundaries and repeats after 60 days", () => {
  const ids = new Set();
  for (let i = 0; i < 60; i++) {
    const date = (d) => dailySeed(dateKey(new Date(2026, 11, 27 + d)));
    const p = dailyPuzzle(date(i));
    assert.equal(dailyPuzzle(date(i + 60)).id, p.id);
    ids.add(p.id);
  }
  assert.equal(ids.size, 60);
});
test("Daily completion stays separate, prefers unaided times and expires", () => {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
  };
  try {
    const today = dailySeed(dateKey(new Date()));
    completeDaily("sudoku", today, 14, true);
    completeDaily("sudoku", today, 21);
    completeDaily("sudoku", today, 25);
    assert.equal(completion("sudoku", today).seconds, 21);
    assert.equal(completion("nonogram", today), null);
    completeDaily("nonogram", today, 19);
    completeDaily("nonogram", today, 13);
    assert.equal(completion("nonogram", today).seconds, 13);
    assert.equal(completion("nonogram", today + 1), null);
  } finally {
    delete globalThis.localStorage;
  }
});
test("Invalid puzzle IDs, mismatched dates and malformed strokes cannot be imported", () => {
  const seed = 20261231,
    p = dailyPuzzle(seed),
    r = fresh(p, seed);
  const load = (run) =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31",
        data: { "nonogram:daily:run": run },
      }),
    );
  assert.doesNotThrow(() => load(r));
  for (const patch of [
    { seed: 20261230 },
    { id: "missing" },
    { cells: "2" },
    { history: ["bad"] },
    { cells: p.rows.join("") },
  ])
    assert.throws(() => load({ ...r, ...patch }));
});
