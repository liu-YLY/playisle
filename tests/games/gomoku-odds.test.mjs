import assert from "node:assert/strict";
import test from "node:test";
import { estimate, reviewOdds } from "../../src/games/gomoku/odds.ts";
import data from "../../src/games/gomoku/odds-data.json" with { type: "json" };

test("fixed-policy estimates respect terminal positions and report held-out calibration", () => {
  assert.deepEqual(estimate({ p: 0, score: 999999, reason: "win" }, [], true), {
    win: 100,
    draw: 0,
  });
  assert.deepEqual(
    estimate({ p: 0, score: -999998, reason: "loss" }, [112], false),
    { win: 0, draw: 0 },
  );
  assert.deepEqual(estimate({ p: 0, score: 0, reason: "draw" }, [], false), {
    win: 0,
    draw: 100,
  });
  assert(data.report.every(({ brier, baseline }) => brier < baseline));
  for (const { rates, draws } of data.model) {
    assert(
      rates.every(
        (rate, i) => rate >= (rates[i - 1] ?? 0) && rate + draws[i] <= 100,
      ),
    );
  }
});

test("sampled reviews cover both sides and distinguish a completed draw", () => {
  const positions = [[], []];
  for (let p = 0; p < 225; p++) {
    const row = Math.floor(p / 15);
    positions[((p % 15) + 2 * row) % 4 < 2 ? 0 : 1].push(p);
  }
  const moves = positions[0].flatMap((p, i) =>
    positions[1][i] === undefined ? [p] : [p, positions[1][i]],
  );
  const sampled = reviewOdds(moves.slice(0, 34), false).slice(0, -2);
  assert(sampled.some(({ move }) => move % 2 === 0));
  assert(sampled.some(({ move }) => move % 2 === 1));
  assert.deepEqual(reviewOdds(moves, false).at(-1), {
    move: 225,
    black: 0,
    note: "本局和棋",
  });
});
