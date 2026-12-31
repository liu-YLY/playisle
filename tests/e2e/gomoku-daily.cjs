const assert = require("node:assert/strict");

module.exports = async ({ p, click, text, snap, url, resume }) => {
  const { dailyPuzzle } =
    await import("../../src/games/gomoku/daily-puzzles.ts");
  const { moves, solution } = dailyPuzzle("2027-02-01");
  const hard = dailyPuzzle("2027-02-01", "daily-hard");
  const date = new Date(2027, 1, 1, 10);
  const entry = '[data-daily="gomoku"]';
  const point = (at) => `#board button:nth-child(${at + 1})`;
  const stones = () => p.locator("#board span").count();
  const formal = () =>
    p.evaluate(() =>
      Object.entries(localStorage)
        .filter(
          ([k]) => k.includes(":gomoku:") && !/:(daily|daily-hard):/.test(k),
        )
        .sort(),
    );
  const completed = (mode = "daily") =>
    p.evaluate(
      (m) =>
        JSON.parse(localStorage.getItem(`arcade:v1:gomoku:${m}:completion`)),
      mode,
    );
  const button = (name) =>
    p.locator("dialog").getByRole("button", { name, exact: true });
  const hardLink = '.dailyModes a[href="?mode=daily-hard"]';
  const normalLink = '.dailyModes a[href="?mode=daily"]';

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

  const normalResult = await completed();
  await click(hardLink);
  assert.match(await text("#daily-title"), /^困难 02-01$/);
  assert.equal(await p.locator(hardLink).getAttribute("aria-current"), "page");
  assert.match(await text("#tip"), /5 手内成五/);
  assert.equal(await stones(), hard.moves.length);
  assert.equal(await completed("daily-hard"), null);
  await snap("gomokuDailyHard");
  const incorrect = Array.from({ length: 225 }, (_, at) => at).find(
    (at) => at !== hard.solution[0] && !hard.moves.includes(at),
  );
  await click(point(incorrect));
  assert.match(await text("#tip"), /挡不住对手成五/);
  assert.equal(await stones(), hard.moves.length);
  await click("#daily-solution");
  await button("起点").click();
  await button("下一步").click();
  assert.match(await text(".reviewCaption"), /先挡住对手的成五点/);
  await button("下一步").click();
  assert.match(await text(".reviewCaption"), /寻找反击/);
  await button("继续对局").click();
  await click(point(hard.solution[0]));
  assert.equal(await stones(), hard.moves.length + 2);
  await click(normalLink);
  assert.match(await text("dialog h2"), /切换关卡难度/);
  await button("取消").click();
  assert.match(p.url(), /mode=daily-hard$/);
  assert.equal(await stones(), hard.moves.length + 2);
  for (let i = 2; i < hard.solution.length; i += 2)
    await click(point(hard.solution[i]));
  assert.match(await text("dialog p"), /5 手成五/);
  assert.equal((await completed("daily-hard")).assisted, true);
  assert.deepEqual(await completed(), normalResult);
  assert.deepEqual(await formal(), before);
  await snap("gomokuDailyHardComplete");

  await p.clock.setFixedTime(new Date(2027, 1, 2, 10));
  await p.reload();
  assert.match(await text("#daily-title"), /^困难 02-02$/);
  assert.equal(
    await stones(),
    dailyPuzzle("2027-02-02", "daily-hard").moves.length,
  );
  await click(normalLink);
  assert.match(await text("#daily-title"), /02-02$/);
  assert.equal(await stones(), dailyPuzzle("2027-02-02").moves.length);
  await click(".homeLink");
  assert.equal(await text(entry + " span"), "选玩");
  assert.deepEqual(await formal(), before);
};
