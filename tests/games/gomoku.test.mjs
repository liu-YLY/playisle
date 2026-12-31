import test from "node:test";
import assert from "node:assert/strict";
import {
  analyze,
  coachCandidates,
  coachPlan,
} from "../../src/games/gomoku/analysis.ts";
import { expertMove } from "../../src/games/gomoku/expert.ts";
import {
  cells,
  choose,
  forbidden,
  line,
  undo,
  validMoves,
} from "../../src/games/gomoku/rules.ts";
test("Gomoku recognizes five and overlines along each axis without wrapping", () => {
  for (const step of [1, 15, 14, 16]) {
    const moves = Array.from({ length: 6 }, (_, i) => 8 + i * step);
    const grid = cells([]);
    moves.forEach((n) => (grid[n] = 1));
    assert.equal(line(grid, moves[2]).length, 6);
  }
  const a = cells([]);
  [13, 14, 15, 16, 17].forEach((n) => (a[n] = 2));
  assert.equal(line(a, 15), undefined);
});
test("every difficulty takes a direct win before blocking, blocks a single exit", () => {
  for (const mode of [
    "rookie",
    "easy",
    "club",
    "normal",
    "hard",
    "first",
    "dan1",
    "dan2",
    "dan3",
    "dan4",
  ]) {
    assert.equal(choose([0, 15, 1, 16, 2, 17, 3, 18, 66], mode), 19);
    assert.equal(choose([0, 15, 1, 16, 2, 17, 3], mode), 4);
    const moves = [112, 113, 96];
    assert(!moves.includes(choose(moves, mode)));
  }
});
test("undo cancels one pending move or the entire AI turn, local undo is one stone", () => {
  assert.deepEqual(undo([1, 3, 4], false), [1, 3]);
  assert.deepEqual(undo([1, 3, 4, 5], false), [1, 3]);
  assert.deepEqual(undo([1, 3, 4, 5], true), [1, 3, 4]);
  assert(!validMoves([1, 1]));
  assert(!validMoves([1, 225]));
});
test("analysis ranks five distinct legal opening moves with reproducible scores", () => {
  assert.equal(analyze([])[0].p, 112);
  const moves = Object.freeze([112, 113, 96]);
  const ranked = analyze(moves);
  assert.equal(ranked.length, 5);
  assert.equal(new Set(ranked.map(({ p }) => p)).size, 5);
  for (const [i, { p, score }] of ranked.entries()) {
    assert(!moves.includes(p));
    assert(Number.isInteger(score));
    if (i) assert(ranked[i - 1].score >= score);
  }
  assert.deepEqual(analyze(moves), ranked);
});
test("analysis ranks an immediate white win above blocking and a black open four above quiet moves", () => {
  const whiteWins = analyze([0, 15, 1, 16, 2, 17, 3, 18, 66]);
  assert.equal(whiteWins[0].p, 19);
  assert.equal(whiteWins[0].reason, "win");
  assert.equal(whiteWins[1].p, 4);
  assert.equal(whiteWins[1].reason, "block");
  assert(whiteWins[0].score > whiteWins[1].score);

  const blackForks = analyze([110, 16, 111, 34, 112, 53], true);
  assert.deepEqual(
    blackForks
      .slice(0, 2)
      .map(({ p }) => p)
      .sort(),
    [109, 113],
  );
  assert(blackForks.slice(0, 2).every(({ reason }) => reason === "fork"));
  assert.equal(blackForks[0].score, blackForks[1].score);
  assert(blackForks[1].score > blackForks[2].score);
});
test("analysis detects a required block only when the opponent's reply could legally win", () => {
  const moves = [109, 16, 110, 34, 111, 53, 113, 72, 114];
  assert.equal(forbidden(cells(moves), 112), "长连");
  const free = analyze(moves);
  assert.equal(free[0].p, 112);
  assert.equal(free[0].reason, "block");
  assert(free.slice(1).every(({ reason }) => reason === "loss"));
  assert(
    analyze(moves, true).every(
      ({ reason }) => reason !== "block" && reason !== "loss",
    ),
  );
});
test("analysis removes a forbidden black block and respects exact-five precedence", () => {
  const moves = [111, 48, 113, 64, 97, 80, 127, 96, 32, 12];
  assert.equal(forbidden(cells(moves), 112), "双三");
  assert.equal(analyze(moves)[0].p, 112);
  assert(
    analyze(moves, true).every(
      ({ p, reason }) => p !== 112 && reason === "loss",
    ),
  );

  const exactFive = [
    108, 16, 109, 34, 110, 53, 111, 72, 97, 173, 127, 190, 96, 206, 128, 200,
  ];
  assert(
    analyze(exactFive, true).some(
      ({ p, reason }) => p === 112 && reason === "win",
    ),
  );
});
test("analysis recognizes a white threat whose only black reply is forbidden", () => {
  const moves = [111, 48, 113, 64, 97, 80, 127, 20, 32];
  assert.equal(forbidden(cells([...moves, 96]), 112), "双三");
  const restricted = analyze(moves, true);
  assert.equal(restricted[0].p, 96);
  assert.equal(restricted[0].reason, "threat");
  assert(restricted[0].score > analyze(moves)[0].score);
});
test("analysis returns the last legal position and no candidates from a completed game", () => {
  const black = [],
    white = [];
  for (let p = 0; p < 225; p++) {
    const color = ((p % 15) + 2 * Math.floor(p / 15)) % 4 < 2 ? black : white;
    color.push(p);
  }
  const full = black.flatMap((p, i) =>
    i < white.length ? [p, white[i]] : [p],
  );
  const nearlyFull = full.slice(0, -1);
  assert(validMoves(nearlyFull));
  assert.deepEqual(analyze(nearlyFull), [
    { p: full.at(-1), score: 0, reason: "draw" },
  ]);
  assert.deepEqual(analyze(full), []);
  assert.deepEqual(analyze([0, 15, 1, 16, 2, 17, 3, 18, 4]), []);
});

test("coach first recommendation follows the level-three policy", () => {
  const moves = [112, 97, 96, 128, 111, 113, 81, 126, 110, 109, 66, 51, 68, 82];
  for (const restricted of [false, true]) {
    const listed = coachCandidates(moves, restricted);
    assert.equal(listed.length, 5);
    assert.equal(new Set(listed.map(({ p }) => p)).size, 5);
    const policy = choose(moves, "normal", moves.length % 2 === 0, restricted);
    assert.equal(listed[0].p, policy);
    assert.equal(listed[0].p, 67);
  }
  const opening = coachCandidates([]);
  assert.equal(opening.length, 5);
  assert.equal(opening[0].p, 112);
  assert.deepEqual(coachCandidates([0, 15, 1, 16, 2, 17, 3, 18, 4]), []);
});

test("coach plan adapts the first recommendation to stronger sparring levels", () => {
  const moves = [112, 97, 96, 128, 111, 113, 81, 126, 110, 109, 66, 51, 68, 82];
  const normal = coachPlan(moves, false, "normal");
  assert.equal(normal.adapted, false);
  assert.equal(normal.fallback, false);
  assert.equal(normal.candidates[0].p, 67);
  const hard = coachPlan(moves, false, "hard");
  assert.equal(hard.adapted, true);
  assert.equal(
    hard.candidates[0].p,
    choose(moves, "hard", moves.length % 2 === 0, false),
  );
  assert.equal(new Set(hard.candidates.map(({ p }) => p)).size, 5);
  const dan4 = coachPlan(moves, false, "dan4");
  assert.equal(dan4.adapted, true);
  assert.equal(dan4.candidates[0].p, expertMove(moves, false, { tier: 4 }));
  assert.equal(new Set(dan4.candidates.map(({ p }) => p)).size, 5);
  const fallback = coachPlan(moves, false, "dan4", true);
  assert.equal(fallback.adapted, false);
  assert.equal(fallback.fallback, true);
  assert.equal(fallback.candidates[0].p, 67);
  assert.equal(coachPlan([], false, "dan4").adapted, false);
});
test("coach plan keeps forbidden black recommendations legal", () => {
  const moves = [111, 48, 113, 64, 97, 80, 127, 96, 32, 12];
  assert.equal(forbidden(cells(moves), 112), "双三");
  const plan = coachPlan(moves, true, "hard");
  assert.equal(plan.adapted, true);
  assert.notEqual(plan.candidates[0].p, 112);
  assert.ok(!forbidden(cells(moves), plan.candidates[0].p));
});

test("coach plan raises the engine for white at higher sparring levels", (t) => {
  // Give both calls the same search budget regardless of host load.
  let ticks = 0;
  t.mock.method(performance, "now", () => ++ticks * 0.5);
  const moves = [
    112, 97, 96, 128, 111, 113, 81, 126, 110, 109, 66, 51, 68, 82, 83,
  ];
  const cases = [
    ["hard", 4],
    ["first", 4],
    ["dan1", 4],
    ["dan2", 4],
    ["dan3", 4],
    ["dan4", 5],
    ["dan5", 5],
  ];
  for (const [mode, tier] of cases) {
    ticks = 0;
    const plan = coachPlan(moves, false, mode, false, true);
    assert.equal(plan.adapted, true);
    assert.equal(plan.engineMode, `dan${tier}`);
    ticks = 0;
    assert.equal(
      plan.candidates[0].p,
      expertMove(moves, false, { tier }),
      mode,
    );
    assert.equal(new Set(plan.candidates.map(({ p }) => p)).size, 5, mode);
  }
  const normal = coachPlan(moves, false, "normal", false, true);
  assert.equal(normal.adapted, false);
});

test("six-dan coach puts the search result first for either playing side", () => {
  const moves = [112, 97, 96, 128, 111, 113, 81, 126, 110, 109, 66, 51, 68, 82];
  for (const second of [false, true]) {
    const path = second ? [...moves, 83] : moves;
    const plan = coachPlan(path, false, "dan6", false, second, 0);
    assert.equal(plan.engineMode, "dan6");
    assert.equal(plan.candidates[0].p, 0);
    assert.equal(new Set(plan.candidates.map(({ p }) => p)).size, 5);
  }
  const fallback = coachPlan(moves, false, "dan6", true);
  assert.equal(fallback.fallback, true);
  assert.deepEqual(fallback.candidates, coachCandidates(moves));
});
