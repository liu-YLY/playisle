import assert from "node:assert/strict";
import test from "node:test";
import {
  blackAllowed,
  expertPosition,
  isWin,
} from "../../src/games/gomoku/expert-position.ts";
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

test("incremental patterns match board rules on play, undo and another branch", () => {
  const grid = cells([109, 79, 110, 80, 111, 81, 113, 142]);
  const position = expertPosition(grid);
  const verify = () => {
    for (const [point, value] of grid.entries()) {
      if (value) continue;
      assert.equal(
        blackAllowed(position.black[point]),
        !forbidden(grid, point),
        String(point),
      );
      grid[point] = 1;
      assert.equal(
        isWin(position.black[point]),
        !!line(grid, point),
        String(point),
      );
      grid[point] = 2;
      assert.equal(
        isWin(position.white[point]),
        !!line(grid, point),
        String(point),
      );
      grid[point] = 0;
    }
  };
  const initial = [
    position.black.slice(),
    position.white.slice(),
    position.nearby.slice(),
  ];
  for (const branch of [
    [
      [114, 1],
      [82, 2],
      [0, 1],
      [77, 2],
    ],
    [
      [97, 1],
      [82, 2],
      [127, 1],
      [128, 2],
    ],
  ]) {
    for (const [point, stone] of branch) {
      grid[point] = stone;
      position.update(point, stone, 1);
      verify();
    }
    for (const [point, stone] of branch.slice().reverse()) {
      grid[point] = 0;
      position.update(point, stone, -1);
    }
    assert.deepEqual(
      [position.black, position.white, position.nearby],
      initial,
    );
  }
});
