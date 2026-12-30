import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../../src/games/connect-four/analysis.ts";
import {
  choose,
  fresh as empty,
  fromDrops,
  landing,
  play,
  puzzles,
  search,
  winner,
} from "../../src/games/connect-four/rules.ts";
test("four directions, no wrap and full column rejects move", () => {
  for (const line of [
    [0, 1, 2, 3],
    [0, 7, 14, 21],
    [3, 9, 15, 21],
    [1, 9, 17, 25],
    [4, 5, 6, 7],
  ]) {
    const { cells } = empty();
    line.forEach((n) => (cells[n] = 1));
    assert.equal(!!winner(cells), line[0] !== 4);
  }
  const s = empty();
  for (let i = 0; i < 6; i++) play(s, 1, 1 + (i % 2));
  assert.equal(play(s, 1, 1), undefined);
  assert.equal(s.moves, 6);
});
test("no duplicate move, search blocks immediate threat and preserves board", () => {
  const s = empty();
  for (const col of [0, 6, 1, 6, 2]) play(s, col, 1 + (s.moves % 2));
  const before = s.cells.slice();
  assert.equal(play(s, 3, 1), undefined);
  assert.equal(search(s.cells).col, 3);
  assert.equal(choose(s.cells, "expert"), 3);
  assert.deepEqual(s.cells, before);
});
test("alpha-beta agrees with exhaustive shallow search", () => {
  function exhaustive(cells, depth, max) {
    if (!depth) return search(cells, 0).score;
    const results = [];
    for (let c = 0; c < 7; c++) {
      const a = cells.slice();
      a[landing(a, c)] = max ? 2 : 1;
      results.push(exhaustive(a, depth - 1, !max));
    }
    return (max ? Math.max : Math.min)(...results);
  }
  const s = empty();
  play(s, 3, 1);
  assert.equal(search(s.cells, 3).score, exhaustive(s.cells, 3, true));
});
test("last drop can win instead of drawing", () => {
  const cells = "112211222112211122112221122111221122211221"
    .split("")
    .map(Number);
  assert(!winner(cells));
  const a = { cells: cells.slice(), moves: 41 };
  a.cells[2] = 0;
  assert.deepEqual(analyze(a.cells, 2), [{ p: 2, score: 0, reason: "draw" }]);
  assert.equal(play(a, 2, 2).outcome, "draw");
  assert.deepEqual(analyze(a.cells, 1), []);
  const b = { cells: cells.slice(), moves: 41 };
  b.cells[1] = 0;
  b.cells[4] = 2;
  assert(!winner(b.cells));
  assert.equal(play(b, 1, 2).outcome, "loss");
  assert.deepEqual(analyze(b.cells, 1), []);
});

test("Connect Four expert and master find the only forced win beyond the old horizon", () => {
  const drops = [..."32454200666163146655543440233001"].map(Number);
  // The computer moves first in these positions, so swap the colors as the UI does.
  for (const mirrored of [false, true]) {
    const state = fromDrops(mirrored ? drops.map((col) => 6 - col) : drops);
    const cells = Object.freeze(state.cells.map((n) => (n ? 3 - n : 0)));
    // The win takes nine plies against best defense.
    for (const mode of ["expert", "master"])
      assert.equal(choose(cells, mode), mirrored ? 4 : 2);
  }
});

test("Connect Four expert and master preserve a draw when the old horizon chose a loss", () => {
  const state = fromDrops([..."6413452152166006130555233442543"].map(Number));
  for (const mode of ["expert", "master"])
    assert([1, 2].includes(choose(state.cells, mode)));
});

test("Connect Four expert and master see horizontal and diagonal wins across the bitboard lanes", () => {
  for (const { moves, solution } of [puzzles[1], puzzles[2]]) {
    for (const mirrored of [false, true]) {
      const state = fromDrops(mirrored ? moves.map((col) => 6 - col) : moves);
      for (const mode of ["expert", "master"])
        assert.equal(
          choose(state.cells, mode),
          mirrored ? 6 - solution : solution,
        );
    }
  }
});

test("Connect Four master uses the supplied deadline and keeps the last completed move", (t) => {
  const state = fromDrops([2, 5, 3, 5]);
  const board = state.cells.map((n) => (n ? 3 - n : 0));
  let checks = 0;
  t.mock.method(performance, "now", () => (checks++ < 2 ? 0 : 250));
  // One depth finishes before the deadline and finds the fork in column 2.
  assert.equal(choose(board, "master", 250), 1);
  assert.equal(checks, 3);
});

test("Connect Four master opens in the center at the longest setting", () => {
  assert.equal(choose(empty().cells, "master", 9_350), 3);
});

test("A missing computer move cannot fall into a neighboring column", () => {
  const board = empty();
  assert.equal(play(board, -1, 1), undefined);
  assert.deepEqual(board, empty());
});

test("Connect Four analysis prioritizes direct wins, required blocks and double threats", () => {
  const win = fromDrops([0, 6, 0, 6, 0, 6]);
  const ranked = analyze(win.cells, 1);
  assert.equal(ranked[0].p, 0);
  assert.equal(ranked[0].reason, "win");
  assert(ranked[0].score > ranked[1].score);
  assert.equal(ranked[1].p, 6);
  assert.equal(ranked[1].reason, "block");

  const block = fromDrops([0, 6, 1, 6, 2]);
  const defense = analyze(block.cells, 2);
  assert.equal(defense[0].p, 3);
  assert.equal(defense[0].reason, "block");
  assert(defense.slice(1).every(({ reason }) => reason === "loss"));

  const fork = fromDrops([1, 6, 2, 5]);
  const attack = analyze(fork.cells, 1);
  assert.equal(attack[0].p, 3);
  assert.equal(attack[0].reason, "fork");
  assert(attack[0].score > attack[1].score);
});

test("Connect Four analysis accounts for gravity and keeps the original position intact", () => {
  const trap = fromDrops([0, 0, 2, 1, 4, 1, 4, 2]);
  const board = Object.freeze(trap.cells.slice());
  const ranked = analyze(board, 1);
  assert.equal(ranked.length, 5);
  assert(!ranked.some(({ p }) => p === 3));
  assert.deepEqual(analyze(board, 1), ranked);
  assert.equal(play(trap, 3, 1).outcome, "playing");
  assert.equal(play(trap, 3, 2).outcome, "loss");
});
