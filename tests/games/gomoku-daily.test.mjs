import assert from "node:assert/strict";
import test from "node:test";
import { dailyPuzzle } from "../../src/games/gomoku/daily-puzzles.ts";
import { cells, line, side, validMoves } from "../../src/games/gomoku/rules.ts";

function dates(count) {
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
  );
}

const windows = cells([]).flatMap((_, at) =>
  [
    [1, 0],
    [0, 1],
    [1, 1],
    [-1, 1],
  ].flatMap(([dx, dy]) => {
    const x = (at % side) + 4 * dx;
    const y = Math.floor(at / side) + 4 * dy;
    return x < 0 || x >= side || y >= side
      ? []
      : [Array.from({ length: 5 }, (_, i) => at + i * (dx + dy * side))];
  }),
);

function threats(grid, color) {
  const wins = new Set();
  const fours = new Set();
  for (const window of windows) {
    const empty = [];
    for (const at of window) {
      if (grid[at] === 3 - color) {
        empty.length = 0;
        break;
      }
      if (!grid[at]) empty.push(at);
      if (empty.length > 2) break;
    }
    if (empty.length === 1) wins.add(empty[0]);
    if (empty.length === 2) for (const at of empty) fours.add(at);
  }
  return { wins: [...wins], fours };
}

// A four can only be answered by blocking its sole winning point or winning
// immediately elsewhere. Every possible four comes from a three in a window of five.
function forcingMoves(grid, color, turns, firstOnly = false) {
  const { wins, fours } = threats(grid, color);
  if (wins.length || turns === 1) return wins;
  const enemy = 3 - color;
  const danger = threats(grid, enemy).wins;
  if (danger.length > 1 || (danger.length && !fours.has(danger[0]))) return [];
  const winning = [];
  for (const at of danger.length ? danger : fours) {
    grid[at] = color;
    const blocks = threats(grid, color).wins;
    let forces = false;
    if (blocks.length && !threats(grid, enemy).wins.length) {
      if (blocks.length > 1) forces = true;
      else {
        grid[blocks[0]] = enemy;
        forces = forcingMoves(grid, color, turns - 1, true).length > 0;
        grid[blocks[0]] = 0;
      }
    }
    grid[at] = 0;
    if (forces) winning.push(at);
    if (firstOnly && winning.length) break;
  }
  return winning;
}

function verifyForcingLine(grid, color, solution, date) {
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
    assert.deepEqual(threats(grid, 3 - color).wins, [], date);
    const blocks = threats(grid, color).wins;
    assert.equal(blocks.length, i === solution.length - 3 ? 2 : 1, date);
    const block = solution[i + 1];
    assert.ok(blocks.includes(block), date);
    grid[block] = 3 - color;
  }
}

test("Gomoku normal daily puzzles have a verified finish and unique forcing moves", () => {
  for (const date of dates(18)) {
    const { moves, solution } = dailyPuzzle(date);
    assert.ok(validMoves(moves), date);
    verifyForcingLine(cells(moves), 1 + (moves.length % 2), solution, date);
  }
});

test("Every Gomoku hard daily puzzle has a shortest four- or five-turn forcing solution", () => {
  const lengths = new Map();
  let defensive = 0;
  for (const date of dates(16)) {
    const { moves, defense, solution } = dailyPuzzle(date, "daily-hard");
    assert.ok(validMoves(moves), date);
    assert.equal(moves[0], 112, date);
    moves.forEach((at, i) => {
      if (i === 0) return;
      assert.ok(
        moves
          .slice(0, i)
          .some(
            (prior) =>
              Math.max(
                Math.abs((at % side) - (prior % side)),
                Math.abs(Math.floor(at / side) - Math.floor(prior / side)),
              ) <= 2,
          ),
        date + " setup move " + (i + 1),
      );
    });
    const own = 1 + (moves.length % 2);
    const enemy = 3 - own;
    const grid = cells(moves);
    const turns = (solution.length + 1) / 2;
    lengths.set(turns, (lengths.get(turns) ?? 0) + 1);
    assert.deepEqual(threats(grid, own).wins, [], date);
    assert.deepEqual(
      threats(grid, enemy).wins,
      defense ? [solution[0]] : [],
      date,
    );
    if (!defense) {
      verifyForcingLine(grid, own, solution, date);
      continue;
    }

    // Skipping the initial block would lose at once. The block is quiet, so
    // every empty point is a possible reply before we start the forcing search.
    defensive++;
    const [block, reply, ...attack] = solution;
    assert.equal(grid[block], 0, date);
    grid[block] = own;
    assert.deepEqual(threats(grid, own).wins, [], date);
    assert.deepEqual(threats(grid, enemy).wins, [], date);
    grid.forEach((stone, at) => {
      if (stone) return;
      grid[at] = enemy;
      assert.ok(
        forcingMoves(grid, own, turns - 1, true).length,
        date + " reply " + at,
      );
      grid[at] = 0;
    });
    assert.equal(grid[reply], 0, date);
    grid[reply] = enemy;
    verifyForcingLine(grid, own, attack, date);
  }
  assert.deepEqual(
    lengths,
    new Map([
      [4, 8],
      [5, 8],
    ]),
  );
  assert.equal(defensive, 7);
});

test("Gomoku daily rotations preserve the normal schedule and have a legal finish for every variation", () => {
  for (const [mode, cycle] of [
    ["daily", 144],
    ["daily-hard", 128],
  ]) {
    const bank = dates(cycle + 1).map((date) => dailyPuzzle(date, mode));
    assert.deepEqual(bank.pop(), bank[0]);
    assert.equal(
      new Set(bank.map(({ moves }) => cells(moves).join(""))).size,
      cycle,
    );
    for (const { moves, solution } of bank) {
      assert.ok(validMoves([...moves, ...solution.slice(0, -1)]));
      assert.ok(line(cells([...moves, ...solution]), solution.at(-1)));
    }
  }
});
