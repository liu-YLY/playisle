const assert = require("node:assert/strict");

module.exports = async ({ p, click, text, snap, url, resume }) => {
  const { dailyPuzzle } =
    await import("../../src/games/gomoku/daily-puzzles.ts");
  const { moves, solution } = dailyPuzzle("2027-02-01");
  const date = new Date(2027, 1, 1, 10);
  const entry = '[data-daily="gomoku"]';
  const point = (at) => `#board button:nth-child(${at + 1})`;
  const stones = () => p.locator("#board span").count();
  const formal = () =>
    p.evaluate(() =>
      Object.entries(localStorage)
        .filter(([k]) => k.includes(":gomoku:") && !k.includes(":daily:"))
        .sort(),
    );
  const completed = () =>
    p.evaluate(() =>
      JSON.parse(localStorage.getItem("arcade:v1:gomoku:daily:completion")),
    );
  const button = (name) => p.getByRole("button", { name, exact: true });

  await p.clock.setFixedTime(date);
  await p.goto(url + "play/gomoku/?mode=local");
  await p.locator("#board button").first().waitFor();
  if (await p.locator("dialog").isVisible()) await resume();
  await click("#board button:enabled >> nth=0");
  await click('.matchSettings a[href="?mode=daily"]');
  await p.locator("#daily-title").waitFor();
  // Leaving the formal match flushes its play time before the daily page loads.
  const before = await formal();
  assert.ok(before.some(([key]) => key === "arcade:v1:gomoku:local:run"));
  assert.equal(await stones(), moves.length);
  assert.match(await text("#tip"), /3 手内/);
  await snap("gomokuDaily");

  const wrong = Array.from({ length: 225 }, (_, at) => at).find(
    (at) => at !== solution[0] && !moves.includes(at),
  );
  await click(point(wrong));
  assert.match(await text("#tip"), /换个落点/);
  assert.equal(await stones(), moves.length);
  await click("#daily-solution");
  assert.match(await text(".reviewCaption"), /连成五子/);
  await button("起点").click();
  assert.match(await text(".reviewCaption"), /题面/);
  await button("下一步").click();
  assert.match(await text(".reviewCaption"), /冲四/);
  await button("继续对局").click();
  assert.equal(await stones(), moves.length);

  for (let i = 0; i < solution.length; i += 2) {
    await click(point(solution[i]));
    const played = Math.min(solution.length, i + 2);
    assert.equal(await stones(), moves.length + played);
    if (played > i + 1)
      assert.equal(
        await p.locator(point(solution[i + 1]) + " .white").count(),
        1,
      );
  }
  assert.match(await text("dialog h2"), /每日关卡通关/);
  assert.equal((await completed()).assisted, true);
  await snap("gomokuDailyComplete");
  await button("再来一局").click();
  assert.equal(await stones(), moves.length);
  for (let i = 0; i < solution.length; i += 2) await click(point(solution[i]));
  assert.equal((await completed()).assisted, false);
  assert.deepEqual(await formal(), before);
  await button("返回大厅").click();
  assert.match(await text(entry + " span"), /^✓/);
  assert.equal(await text(".dailyPanel small"), "0/2");
  await click(entry);
  assert.match(await text("#daily-title"), /已通关/);
  assert.equal(await stones(), moves.length);

  await p.clock.setFixedTime(new Date(2027, 1, 2, 10));
  await p.reload();
  assert.match(await text("#daily-title"), /02-02$/);
  assert.equal(await stones(), dailyPuzzle("2027-02-02").moves.length);
  await click(".homeLink");
  assert.equal(await text(entry + " span"), "选玩");
  assert.deepEqual(await formal(), before);
};
