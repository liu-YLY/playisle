import assert from "node:assert/strict";
import test from "node:test";
import { estimate } from "../../src/games/gomoku/odds.ts";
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
