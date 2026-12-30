import test from "node:test";
import assert from "node:assert/strict";
import * as gomoku from "../../src/games/gomoku/rules.ts";
import * as four from "../../src/games/connect-four/rules.ts";
import * as reversi from "../../src/games/reversi/rules.ts";
import { puzzles } from "../../src/games/reversi/puzzles.ts";
import {
  parseBackup,
  previousBackup,
  restore,
  snapshot,
} from "../../src/platform/storage/backup.ts";
import { store } from "../fixtures/storage.mjs";
import v14 from "../fixtures/v14c.json" with { type: "json" };

test("Gomoku restricts black overlines and crossing threats, not single open fours or exact fives", () => {
  const reason = (tiles) => {
    const g = gomoku.cells([]);
    for (const i of tiles) g[i] = 1;
    return gomoku.forbidden(g, 112);
  };
  assert.equal(reason([111, 113, 97, 127]), "双三");
  assert.equal(reason([110, 111, 113, 82, 97, 127]), "双四");
  assert.equal(reason([110, 111, 113]), undefined);
  assert.equal(reason([109, 110, 111, 113, 114]), "长连");
  assert.equal(reason([110, 111, 113, 114, 97, 127, 96, 128]), undefined);
  const moves = [111, 0, 113, 2, 97, 4, 127, 6, 112];
  assert.equal(gomoku.validMoves(moves), true);
  assert.equal(gomoku.validMoves(moves, true), false);
  assert.notEqual(gomoku.choose(moves.slice(0, -1), "normal", true, true), 112);
  assert.equal(gomoku.choose([0, 15, 1, 16, 2, 17, 3, 18], "normal", true), 4);
});
test("undo as second player preserves the computer opener and accounts for forced passes", () => {
  assert.deepEqual(gomoku.undo([112, 113, 114], false, true), [112]);
  assert.deepEqual(gomoku.undo([112, 113], false, true), [112]);
  const h = reversi.replay([...puzzles[2].moves, 62, 39, 56, 46, 30]);
  assert.equal(h[57].passed, true);
  assert.equal(reversi.undoIndex(h, false, true), 58);
  assert.equal(reversi.undoIndex(h.slice(0, 58), false, true), 55);
  assert.equal(reversi.undoIndex(h.slice(0, 2), false, true), 1);
  assert.deepEqual(reversi.analysis(reversi.initial()), {
    blackMoves: 4,
    whiteMoves: 4,
    free: 60,
    blackCorners: 0,
    whiteCorners: 0,
    offered: [],
    risky: [],
  });
});
test("Reversi corner warnings only list moves that let the opponent take a corner", () => {
  const position = reversi.replay(puzzles[0].moves.slice(0, 6)).at(-1);
  assert.deepEqual(reversi.analysis(position).risky, ["B2", "G7"]);
});
test("every line puzzle is legal and has exactly one immediate winning move", () => {
  for (const p of gomoku.puzzles) {
    assert.ok(gomoku.validMoves(p.moves));
    const wins = gomoku
      .cells(p.moves)
      .flatMap((v, i) =>
        !v && gomoku.line(gomoku.cells([...p.moves, i]), i) ? [i] : [],
      );
    assert.deepEqual(wins, [p.solution], p.title);
  }
  for (const p of four.puzzles) {
    const start = four.fromDrops(p.moves);
    assert.ok(start);
    const wins = Array.from({ length: 7 }, (_, c) => c).filter(
      (c) => four.play(structuredClone(start), c, 1 + (start.moves % 2))?.line,
    );
    assert.deepEqual(wins, [p.solution], p.title);
  }
});
test("exhaustive Reversi finishes confirm the unique best move and final margins", () => {
  function solve(s) {
    if (!s.turn) return s.board.reduce((a, b) => a + b, 0);
    const scores = s.options.map((m) => solve(reversi.play(s, m)));
    return s.turn === 1 ? Math.max(...scores) : Math.min(...scores);
  }
  puzzles.forEach((p, i) => {
    const s = reversi.replay(p.moves).at(-1);
    const scores = s.options
      .map((m) => [m.at, solve(reversi.play(s, m)) * s.turn])
      .sort((a, b) => b[1] - a[1]);
    assert.deepEqual(scores[0], [p.solution, [4, -4, 43][i]]);
    assert.ok(scores[0][1] > scores[1][1]);
  });
});
test("four in a row keeps legacy history opaque and rejects fake drop suffixes", () => {
  const base = four.fromDrops([0, 1, 0, 2]);
  const run = {
    ...four.fromDrops([0, 1, 0, 2, 3, 3]),
    drops: [3, 3],
    second: true,
  };
  assert.deepEqual(four.rewind(run.cells, run.moves, run.drops), base.cells);
  const data = {
    ...v14.data,
    "connect-four:classic:run": run,
    "connect-four:local:run": { ...four.fromDrops([1, 1]), drops: [1, 1] },
    "gomoku:normal:run": { moves: [112, 113], second: true, restricted: true },
    "reversi:easy:run": { moves: [19], second: true },
  };
  const load = (patch) =>
    parseBackup(JSON.stringify({ ...v14, data: { ...data, ...patch } }));
  const s = store();
  restore(s, v14, snapshot(s));
  restore(s, load({}), snapshot(s));
  assert.deepEqual(snapshot(s).data, data);
  restore(s, previousBackup(s), snapshot(s));
  assert.deepEqual(snapshot(s).data, v14.data);
  for (const patch of [
    { "connect-four:local:run": run },
    { "connect-four:classic:run": { ...run, drops: [3, 6] } },
    { "connect-four:classic:run": { ...run, drops: [3, 0] } },
    {
      "gomoku:normal:run": {
        moves: [111, 0, 113, 2, 97, 4, 127, 6, 112],
        restricted: true,
      },
    },
    { "reversi:easy:run": { moves: [19], second: "false" } },
  ])
    assert.throws(() => load(patch), /损坏/);
});
