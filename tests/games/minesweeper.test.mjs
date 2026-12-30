import assert from "node:assert/strict";
import test from "node:test";
import {
  adjacent,
  fresh as minefield,
  modes,
  reveal,
} from "../../src/games/minesweeper/rules.ts";
test("a flag does not start the round, first reveal is safe with exact mine count", () => {
  for (const [mode, { size, total }] of Object.entries(modes)) {
    const s = minefield(size);
    s.flags[0] = true;
    assert.equal(reveal(s, 0, mode), "ignored");
    assert.equal(s.mines.length, 0);
    reveal(s, 1, mode);
    assert.equal(s.open[1], true);
    assert(!s.mines.includes(1));
    assert.equal(new Set(s.mines).size, total);
  }
});
test("no edge wrap, cascade skips flags and last safe reveal wins", () => {
  const s = minefield(9);
  s.mines = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  s.flags[80] = true;
  assert.equal(adjacent(17, 9, s.mines), 2);
  assert.equal(reveal(s, 72, "classic"), "playing");
  assert(!s.open[80]);
  assert(s.open[79]);
  assert.equal(reveal(s, 9, "classic"), "loss");
  s.flags[80] = false;
  assert.equal(reveal(s, 80, "classic"), "win");
});
import { chord, validSpec } from "../../src/games/minesweeper/rules.ts";
test("chording requires matching flag count and exposes mistakes", () => {
  const s = minefield(6);
  s.custom = { size: 6, total: 1 };
  s.mines = [0];
  s.open[7] = true;
  assert.deepEqual(chord(s, 7, 6), []);
  s.flags[1] = true;
  assert.equal(reveal(s, chord(s, 7, 6)[0], "custom"), "loss");
  s.flags[1] = false;
  s.flags[0] = true;
  assert.ok(!chord(s, 7, 6).includes(0));
  assert.ok(validSpec(6, 18));
  assert.ok(!validSpec(6, 19));
});
