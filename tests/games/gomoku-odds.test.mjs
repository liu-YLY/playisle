import assert from "node:assert/strict";
import test from "node:test";
import { estimate, reviewOdds } from "../../src/games/gomoku/odds.ts";
import data from "../../src/games/gomoku/odds-data.json" with { type: "json" };
import { reviewPosition } from "../../src/games/gomoku/review-position.ts";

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

test("review explains a winning move and the opponent's immediate reply", () => {
  const moves = [112, 0, 113, 1, 114, 2, 115, 3];
  const { candidates, actual } = reviewPosition(moves, false, 116);
  assert.equal(candidates.length, 5);
  assert.deepEqual(
    actual,
    candidates.find(({ at }) => at === 116),
  );
  assert.equal(actual.win, 100);
  assert.equal(actual.explanation, "落子即成五");
  const missed = candidates.find(({ win }) => win === 0);
  assert.equal(missed.explanation, "对手下一手可在 E1 成五");
  assert.deepEqual(reviewPosition([...moves, 116], false).candidates, []);
});

test("review keeps an actual move outside the five candidates and filters forbidden points", () => {
  const { candidates, actual } = reviewPosition([112, 128, 111], false, 224);
  assert.equal(candidates.length, 5);
  assert(!candidates.some(({ at }) => at === 224));
  assert.equal(actual.label, "O15");
  assert.equal(typeof actual.win, "number");

  const moves = [111, 48, 113, 64, 97, 80, 127, 96, 32, 12];
  const checked = reviewPosition(moves, true, 112);
  assert(checked.candidates.length === 5);
  assert(!checked.candidates.some(({ at }) => at === 112));
  assert.equal(checked.actual, undefined);
});
