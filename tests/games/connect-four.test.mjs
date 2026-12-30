import test from "node:test";
import assert from "node:assert/strict";
import {
  fresh as empty,
  landing,
  play,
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
  assert.equal(play(a, 2, 2).outcome, "draw");
  const b = { cells: cells.slice(), moves: 41 };
  b.cells[1] = 0;
  b.cells[4] = 2;
  assert(!winner(b.cells));
  assert.equal(play(b, 1, 2).outcome, "loss");
});

test("A missing computer move cannot fall into a neighboring column", () => {
  const board = empty();
  assert.equal(play(board, -1, 1), undefined);
  assert.deepEqual(board, empty());
});
