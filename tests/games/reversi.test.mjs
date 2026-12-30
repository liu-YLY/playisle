import test from "node:test";
import assert from "node:assert/strict";
import {
  counts,
  initial,
  legal,
  play,
  position,
  replay,
  undoIndex,
} from "../../src/games/reversi/rules.ts";
import { choose, depths } from "../../src/games/reversi/ai.ts";
import { gameModes } from "../../src/platform/catalog.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";
import games from "../fixtures/reversi.json" with { type: "json" };
test("Black opens with four choices; flipping leaves the previous position intact", () => {
  const s = initial();
  assert.deepEqual(
    s.options.map((m) => m.at),
    [19, 26, 37, 44],
  );
  const next = play(s, s.options[0]);
  assert.equal(next.turn, -1);
  assert.deepEqual(counts(next.board), { black: 4, white: 1 });
  assert.deepEqual(counts(s.board), { black: 2, white: 2 });
});
test("Capture all eight directions but never wrap to the next row", () => {
  const board = Array(64).fill(0);
  for (const d of [-9, -8, -7, -1, 1, 7, 8, 9]) {
    board[27 + d] = -1;
    board[27 + 2 * d] = 1;
  }
  const s = position(board, 1);
  const next = play(
    s,
    s.options.find((m) => m.at === 27),
  );
  assert.deepEqual(counts(next.board), { black: 17, white: 0 });
  assert.equal(next.turn, 0);
  board.fill(0);
  board[8] = -1;
  board[9] = 1;
  assert.equal(legal(board, 1).length, 0);
});
test("Forced passes for either player and undo to the last human decision", () => {
  const h = replay(games.passes);
  assert.equal(h[57].passed, true);
  assert.equal(h[57].turn, 1);
  assert.equal(h[59].passed, true);
  assert.equal(h[59].turn, -1);
  assert.equal(undoIndex(h, false), 57);
  assert.equal(undoIndex(h, true), 58);
  assert.equal(undoIndex(h.slice(0, 58), false), 56);
  const last = play(h[59], h[59].options[0]);
  assert.deepEqual(counts(last.board), { black: 46, white: 18 });
  assert.equal(last.turn, 0);
  const draw = replay(games.draw).at(-1);
  assert.deepEqual(counts(draw.board), { black: 32, white: 32 });
  assert.equal(draw.turn, 0);
});
test("All seven strategies make legal moves and expert resolves a fixed endgame", () => {
  const s = replay(games.passes.slice(0, 54)).at(-1);
  const levels = gameModes("reversi").filter((m) => m !== "local");
  assert.deepEqual(
    levels.slice(2).map((m) => depths[m]),
    [1, 2, 3, 4, 5],
  );
  for (const mode of levels)
    assert.ok(s.options.map((m) => m.at).includes(choose(s, mode)));
  assert.equal(choose(s, "expert"), 62);
});
test("Backup allows a pending computer turn but rejects illegal and settled games", () => {
  const load = (moves) =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-30",
        data: { "reversi:expert:run": { moves } },
      }),
    );
  assert.doesNotThrow(() => load(games.passes));
  for (const moves of [[], [0], [19, 19], games.draw])
    assert.throws(() => load(moves));
});
