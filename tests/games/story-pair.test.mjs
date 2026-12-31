import test from "node:test";
import assert from "node:assert/strict";
import * as paper from "../../src/games/last-edition/storage.ts";
import * as well from "../../src/games/echo-well/storage.ts";

for (const [name, game] of [
  ["末版之前", paper],
  ["回声井", well],
]) {
  test(
    name + " has no dead ends, all endings reachable, and saves replay legally",
    () => {
      const reached = new Set();
      const seen = new Set();
      function visit(path) {
        const key = path.slice().sort().join(",");
        if (seen.has(key)) return;
        seen.add(key);
        const options = game.story.routes(path);
        assert.ok(options.length);
        for (const step of options) {
          if (game.story.endings.includes(step)) {
            assert.equal(path.length, 12);
            reached.add(step);
          } else {
            assert.ok(path.length < 12);
            visit([...path, step]);
          }
        }
      }
      visit([]);
      assert.deepEqual(reached, new Set(game.story.endings));
      const first = game.story.routes([])[0];
      assert.ok(game.storage.run({ path: [first] }));
      assert.ok(!game.storage.run({ path: [first, first] }));
      assert.ok(!game.storage.run({ path: [game.story.endings[0]] }));
    },
  );
}
