import assert from "node:assert/strict";
import test from "node:test";
import { expertMove } from "../../src/games/gomoku/expert.ts";
import {
  cells,
  forbidden,
  line,
  validMoves,
} from "../../src/games/gomoku/rules.ts";

test("fourth dan ignores a forbidden black overline and takes a winning open four", () => {
  const moves = [109, 79, 110, 80, 111, 81, 113, 142, 114];
  assert(validMoves(moves, true));
  // The gap looked like a black win to the old engine, which blocked it.
  assert.equal(forbidden(cells(moves), 112), "长连");
  const p = expertMove(moves, true);
  assert([78, 82].includes(p));
  const whiteWins = p === 78 ? [77, 82] : [78, 83];
  for (const at of whiteWins) {
    const board = cells([...moves, p]);
    board[at] = 2;
    assert(line(board, at));
  }
});

test("fourth dan takes an immediate win or blocks the only legal reply in free play", () => {
  assert.equal(expertMove([0, 15, 1, 16, 2, 17, 3, 18, 66]), 19);
  const moves = [109, 108, 110, 142, 111, 159, 112];
  assert(validMoves(moves));
  assert.equal(expertMove(moves), 113);
});
