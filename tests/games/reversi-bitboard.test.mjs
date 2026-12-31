import assert from "node:assert/strict";
import test from "node:test";
import {
  flip,
  flipsFor,
  gen,
  legalMoves,
} from "../../src/games/reversi/bitboard.ts";
import { initial, legal, play } from "../../src/games/reversi/rules.ts";
import fixtures from "../fixtures/reversi.json" with { type: "json" };

function toBits(board, side) {
  let lo = 0;
  let hi = 0;
  for (let at = 0; at < 64; at++) {
    if (board[at] !== side) continue;
    if (at < 32) lo |= 1 << at;
    else hi |= 1 << (at - 32);
  }
  return [lo, hi];
}

function bitsToCells(lo, hi) {
  const cells = [];
  for (let i = 0; i < 32; i++) if (lo & (1 << i)) cells.push(i);
  for (let i = 0; i < 32; i++) if (hi & (1 << i)) cells.push(32 + i);
  return cells;
}

function verify(state) {
  for (const side of [1, -1]) {
    const options = legal(state.board, side);
    const expected = options.map(({ at }) => at);
    const [ml, mh] = toBits(state.board, side);
    const [ol, oh] = toBits(state.board, -side);
    legalMoves(ml, mh, ol, oh);
    assert.deepEqual(bitsToCells(gen.lo, gen.hi), expected);
    for (const move of options) {
      flipsFor(ml, mh, ol, oh, move.at);
      assert.deepEqual(
        bitsToCells(flip.lo, flip.hi).sort((a, b) => a - b),
        move.flips.slice().sort((a, b) => a - b),
      );
    }
  }
}

test("bitboard move generation matches rules across fixtures and random play", () => {
  for (const moves of [
    fixtures.passes,
    fixtures.draw,
    fixtures.expertWin,
    fixtures.expertPass,
  ]) {
    let state = initial();
    verify(state);
    for (const at of moves) {
      state = play(
        state,
        state.options.find((move) => move.at === at),
      );
      verify(state);
      if (!state.turn) break;
    }
  }
  let seed = 1234567;
  const random = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x80000000;
  };
  for (let g = 0; g < 12; g++) {
    let state = initial();
    while (state.turn) {
      verify(state);
      state = play(
        state,
        state.options[Math.floor(random() * state.options.length)],
      );
    }
    verify(state);
  }
});
