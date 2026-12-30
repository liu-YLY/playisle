import assert from "node:assert/strict";
import test from "node:test";
import { computerTurn } from "../../src/platform/computer-turn.ts";

test("computer move deadline recovers once and ignores obsolete replies", (t) => {
  let next = 0;
  const timers = new Map();
  globalThis.window = {
    setTimeout(callback) {
      timers.set(++next, callback);
      return next;
    },
  };
  t.after(() => delete globalThis.window);
  t.mock.method(globalThis, "clearTimeout", (id) => timers.delete(id));
  const clock = computerTurn();
  const moves = [];
  let stopped = 0;
  const worker = { terminate: () => stopped++ };
  const run = (id) => {
    const callback = timers.get(id);
    timers.delete(id);
    callback();
  };
  const schedule = () =>
    clock.schedule(
      () => worker,
      (at) => moves.push(at),
      () => 4,
      2950,
    );

  schedule();
  run(1);
  run(2);
  const staleReply = worker.onmessage;
  staleReply({ data: 5 });
  assert.deepEqual(moves, [4]);
  assert.equal(stopped, 1);

  schedule();
  run(3);
  clock.cancel();
  assert.equal(timers.size, 0);
  worker.onmessage({ data: 6 });
  assert.deepEqual(moves, [4]);
  assert.equal(stopped, 2);
});
