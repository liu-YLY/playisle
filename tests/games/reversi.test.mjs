import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../../src/games/reversi/analysis.ts";
import {
  counts,
  initial,
  legal,
  legalCount,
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
test("All eight strategies make legal moves and expert resolves a fixed endgame", () => {
  const s = replay(games.passes.slice(0, 54)).at(-1);
  const levels = gameModes("reversi").filter((m) => m !== "local");
  assert.deepEqual(
    levels.slice(2).map((m) => depths[m]),
    [1, 2, 3, 4, 8, 16],
  );
  for (const mode of levels)
    assert.ok(s.options.map((m) => m.at).includes(choose(s, mode)));
  assert.equal(choose(s, "expert"), 62);
});
test("Expert finds endgame wins and searches correctly when the opponent passes", () => {
  const win = replay(games.expertWin).at(-1);
  // The old search took corner 0 and could lose by six. Move 26 wins by 16.
  assert.equal(choose(win, "expert"), 26);

  const state = replay(games.expertPass).at(-1);
  // Keeping the move at 31 wins by 34 instead of the old corner move's 20.
  const at = choose(state, "expert");
  assert.equal(at, 31);
  const next = play(
    state,
    state.options.find((move) => move.at === at),
  );
  assert.equal(next.passed, true);
  assert.equal(next.turn, state.turn);
});
test("Master solves a 13-empty ending beyond expert's exact search range", () => {
  const state = replay(games.draw.slice(0, 47)).at(-1);
  // Move 50 loses by 12 under best play. Expert's move 7 loses by 20.
  assert.equal(choose(state, "expert"), 7);
  assert.equal(choose(state, "master"), 50);
});

test("Master returns its completed choice when its supplied budget expires", (t) => {
  const state = replay(games.expertWin.slice(0, 20)).at(-1);
  let initialCheck = true;
  const clock = t.mock.method(performance, "now", () => {
    if (initialCheck) {
      initialCheck = false;
      return 0;
    }
    return 25;
  });
  assert.equal(choose(state, "master", 5), 59);
  assert.ok(clock.mock.callCount() >= 2);
});

test("Backup allows a pending computer turn but rejects illegal and settled games", () => {
  const load = (moves, mode = "expert") =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-30",
        data: { [`reversi:${mode}:run`]: { moves } },
      }),
    );
  assert.doesNotThrow(() => load(games.passes));
  assert.doesNotThrow(() => load(games.passes, "master"));
  for (const moves of [[], [0], [19, 19], games.draw])
    assert.throws(() => load(moves));
});

test("Reversi analysis scores legal moves, identifies corners and warns of exposed corners", () => {
  const state = replay(games.passes.slice(0, 30)).at(-1);
  const ranked = analyze(state);
  assert.equal(ranked.length, 5);
  assert(ranked.every(({ p }) => state.options.some(({ at }) => at === p)));
  assert.equal(ranked[0].p, 7);
  assert.equal(ranked[0].reason, "corner");
  const risk = ranked.find(({ reason }) => reason === "corner-risk");
  assert(risk);
  assert(
    play(
      state,
      state.options.find(({ at }) => at === risk.p),
    ).options.some(({ at }) => [0, 7, 56, 63].includes(at)),
  );
  assert.deepEqual(analyze(state), ranked);
});

test("Reversi analysis uses the actual mover after passes and scores terminal results from that side", () => {
  const history = replay(games.passes);
  const black = analyze(history[57]);
  assert.deepEqual(
    black.map(({ p }) => p),
    [30, 46],
  );
  assert.equal(black[0].reason, "pass");
  assert(black[0].score > black[1].score);

  const white = analyze(history[59]);
  assert.equal(white[0].p, 8);
  assert.equal(white[0].reason, "loss");
  assert(white[0].score < 0);
  assert.deepEqual(analyze(play(history[59], history[59].options[0])), []);

  const draw = replay(games.draw.slice(0, -1)).at(-1);
  assert.deepEqual(analyze(draw), [
    { p: games.draw.at(-1), score: 0, reason: "draw" },
  ]);
});

test("legalCount matches legal move generation across sample positions", () => {
  for (const moves of [
    games.passes,
    games.draw,
    games.expertWin,
    games.expertPass,
  ]) {
    for (let i = 0; i <= moves.length; i += 7) {
      const state = replay(moves.slice(0, i)).at(-1);
      assert.equal(legalCount(state.board, 1), legal(state.board, 1).length);
      assert.equal(legalCount(state.board, -1), legal(state.board, -1).length);
    }
  }
});
