import assert from "node:assert/strict";
import test from "node:test";
import { dailyPuzzle } from "../../src/games/gomoku/daily-puzzles.ts";
import { cells, line, validMoves } from "../../src/games/gomoku/rules.ts";

function dates(count) {
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
  );
}

function winningPoints(grid, color) {
  return grid.flatMap((v, at) => {
    if (v) return [];
    grid[at] = color;
    const won = line(grid, at);
    grid[at] = 0;
    return won ? [at] : [];
  });
}

// Enumerate every empty attack point. A four can only be answered by blocking
// its sole winning point or winning somewhere else immediately.
function forcingMoves(grid, color, turns) {
  const wins = winningPoints(grid, color);
  if (wins.length || turns === 1) return wins;
  return grid.flatMap((v, at) => {
    if (v) return [];
    grid[at] = color;
    const blocks = winningPoints(grid, color);
    let forces = false;
    if (blocks.length && !winningPoints(grid, 3 - color).length) {
      if (blocks.length > 1) forces = true;
      else {
        const [block] = blocks;
        grid[block] = 3 - color;
        forces = forcingMoves(grid, color, turns - 1).length > 0;
        grid[block] = 0;
      }
    }
    grid[at] = 0;
    return forces ? [at] : [];
  });
}

test("Gomoku daily puzzles have a verified finish and unique forcing moves", () => {
  for (const date of dates(18)) {
    const { moves, solution } = dailyPuzzle(date);
    const color = 1 + (moves.length % 2);
    assert.ok(validMoves(moves), date);
    const grid = cells(moves);
    const turns = (solution.length + 1) / 2;
    if (turns > 1)
      assert.deepEqual(forcingMoves(grid, color, turns - 1), [], date);
    for (let i = 0; i < solution.length; i += 2) {
      const at = solution[i];
      assert.equal(grid[at], 0, date);
      if (i === solution.length - 1) {
        grid[at] = color;
        assert.ok(line(grid, at), date);
        break;
      }
      assert.deepEqual(forcingMoves(grid, color, turns - i / 2), [at], date);
      grid[at] = color;
      assert.deepEqual(winningPoints(grid, 3 - color), [], date);
      const blocks = winningPoints(grid, color);
      assert.equal(blocks.length, i === solution.length - 3 ? 2 : 1, date);
      const block = solution[i + 1];
      assert.ok(blocks.includes(block), date);
      grid[block] = 3 - color;
    }
  }
});

test("Gomoku daily rotation is stable on the same date and across month boundaries", () => {
  const bank = dates(144).map(dailyPuzzle);
  assert.deepEqual(dailyPuzzle("2027-01-01"), bank[0]);
  assert.equal(
    new Set(bank.map(({ moves }) => cells(moves).join(""))).size,
    144,
  );
  for (const { moves, solution } of bank) {
    assert.ok(validMoves([...moves, ...solution.slice(0, -1)]));
    assert.ok(line(cells([...moves, ...solution]), solution.at(-1)));
  }
});
