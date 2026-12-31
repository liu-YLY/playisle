import assert from "node:assert/strict";
import test from "node:test";
import { createZobristKeys } from "../../src/games/gomoku/expert-keys.ts";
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
  side,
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

test("sixth dan keeps lower-ranked fours when checking an opponent's forced win", (t) => {
  const moves = [
    112, 176, 151, 167, 182, 68, 40, 22, 36, 192, 99, 123, 121, 124, 39, 62, 55,
    128, 117, 31, 87, 153, 110, 186, 35, 71, 185, 183, 51,
  ];
  const board = cells([...moves, 125]);
  const winningPoints = (stone) => {
    const points = [];
    for (const [at, value] of board.entries()) {
      if (value) continue;
      board[at] = stone;
      if (line(board, at)) points.push(at);
      board[at] = 0;
    }
    return points;
  };
  for (const [attack, replies] of [
    [38, [37]],
    [83, [67]],
    [41, [42]],
    [69, [27, 97]],
  ]) {
    board[attack] = 1;
    assert.deepEqual(winningPoints(2), []);
    assert.deepEqual(winningPoints(1), replies);
    if (replies.length === 1) board[replies[0]] = 2;
  }

  // Stop after a completed depth regardless of the machine's wall clock.
  let now = 0;
  let depth = 0;
  t.mock.method(performance, "now", () => now);
  const move = expertMove(moves, false, {
    tier: 6,
    budgetMs: 1000,
    report(iteration) {
      depth = iteration.depth;
      if (depth === 4) now = 1000;
    },
  });
  assert.equal(depth, 4);
  assert(validMoves([...moves, move]));
  assert.notEqual(move, 125);
});

test("expert stats report transposition probes, hits and always-replace stores", () => {
  let stats;
  expertMove([112, 110, 113, 140, 155, 127, 126, 95], false, {
    tier: 4,
    budgetMs: 500,
    stats: (value) => (stats = value),
  });
  assert(stats);
  assert(stats.nodes > 0);
  assert(stats.ttProbes > 0 && stats.ttProbes <= stats.nodes);
  assert(stats.ttHits > 0 && stats.ttHits <= stats.ttProbes);
  assert(stats.ttCutoffs > 0 && stats.ttCutoffs <= stats.ttHits);
  assert(stats.ttStores > 0);
  assert(stats.ttCollisions >= 0 && stats.ttCollisions <= stats.ttStores);

  for (const moves of [[], [0, 15, 1, 16, 2, 17, 3, 18, 66]]) {
    let zero;
    expertMove(moves, false, {
      tier: 4,
      budgetMs: 200,
      stats: (value) => (zero = value),
    });
    assert.deepEqual(zero, {
      nodes: 0,
      ttProbes: 0,
      ttHits: 0,
      ttCutoffs: 0,
      ttStores: 0,
      ttCollisions: 0,
    });
  }
});

test("Zobrist keys distinguish two boards that previously shared a cached score", () => {
  // These boards occurred with White to move in the sixth-dan search.
  const current = [
    [55, 83, 94, 97, 98, 99, 100, 109, 110, 111, 112, 126, 141],
    [69, 78, 81, 84, 85, 96, 108, 113, 125, 127, 128, 140],
  ];
  const cached = [
    [94, 97, 98, 99, 112, 126, 140, 141, 142],
    [78, 81, 84, 85, 100, 113, 127, 128],
  ];
  const { zobrist1, zobrist2 } = createZobristKeys(side * side * 2);
  const key = (stones, values) =>
    stones.reduce(
      (hash, points, color) =>
        points.reduce((value, at) => value ^ values[at * 2 + color], hash),
      0,
    ) >>> 0;
  // The White-to-move salt is the same for both boards.
  assert.notDeepEqual(
    [key(current, zobrist1), key(current, zobrist2)],
    [key(cached, zobrist1), key(cached, zobrist2)],
  );
});
