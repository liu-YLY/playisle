const assert = require("node:assert/strict");
module.exports = async ({ p, click, text, resume, snap, url, mobile }) => {
  const { start, play } = await import("../../src/games/match3/rules.ts");
  const slot = "arcade:v1:match3:";
  const storage = (k) =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)), slot + k);
  const cell = (i) => "#board button:nth-child(" + (i + 1) + ")";
  const pair = async (a, b) => {
    await click(cell(a));
    await click(cell(b));
  };
  const idle = () => p.waitForSelector('#board[aria-busy="false"]');
  const visit = (mode) => p.goto(url + "play/match3/?mode=" + mode);
  await visit("stages");
  await snap("match3");
  await pair(0, 1);
  await idle();
  assert.equal(await text("#left"), "剩余 18 步");
  assert.equal(await storage("stages:run"), null);
  const { x, y, width, height } = await p.locator(cell(19)).boundingBox();
  const from = x + width / 2,
    to = from + width + 2,
    cy = y + height / 2;
  if (mobile) {
    const c = await p.context().newCDPSession(p);
    for (const [type, touchPoints] of [
      ["touchStart", [{ x: from, y: cy }]],
      ["touchMove", [{ x: to, y: cy }]],
      ["touchEnd", []],
    ])
      await c.send("Input.dispatchTouchEvent", { type, touchPoints });
    await c.detach();
  } else {
    await p.mouse.move(from, cy);
    await p.mouse.down();
    await p.mouse.move(to, cy);
    await p.mouse.up();
  }
  const stable = play(start(0), 19, 20).run;
  assert.deepEqual(await storage("stages:run"), stable);
  await pair(10, 11);
  await click("#pause");
  await resume();
  assert.equal(await text("#score"), "200");
  assert.deepEqual(
    await p
      .locator("#board button")
      .evaluateAll((bs) => bs.map((b) => Number(b.dataset.kind))),
    stable.cells,
  );
  await pair(10, 11);
  await p.reload();
  await resume();
  assert.deepEqual(await storage("stages:run"), play(stable, 10, 11).run);
  await p.goto(url);
  await p.evaluate(
    ([s, r]) => {
      localStorage.setItem(
        s + "stages:run",
        JSON.stringify({ ...r, left: 6, score: 360 }),
      );
      localStorage.setItem(
        s + "classic:run",
        JSON.stringify({ ...r, level: -1, left: 1, score: 900 }),
      );
    },
    [slot, start(0)],
  );
  await visit("classic");
  await resume();
  await pair(19, 20);
  await p.reload();
  assert.equal(await text("#best"), "1100");
  assert.equal(await storage("classic:run"), null);
  assert.equal((await storage("classic:stats")).rounds, 1);
  await visit("stages");
  await resume();
  await pair(19, 20);
  await click("#pause");
  await resume();
  await p.waitForSelector("dialog h2:has-text('通过')");
  assert.equal(await text("#best"), "1");
  await resume();
  assert.equal(
    await p.locator("select[aria-label=选择关卡]").inputValue(),
    "1",
  );
  assert.equal((await storage("stages:stats")).rounds, 1);
  // The replacement at 13 is another blue gem, so the SVG is reused.
  await pair(4, 12);
  await idle();
  await p.waitForFunction(
    () =>
      document.querySelectorAll("#board svg").length === 64 &&
      [...document.querySelectorAll("#board svg")].every(
        (el) => !el.getAnimations().length,
      ),
  );
  assert.equal(
    await p
      .locator(cell(13) + " svg")
      .evaluate((el) => getComputedStyle(el).opacity),
    "1",
  );
  await p.goto(url + "stats/");
  assert.match(await text('a[href*="match3/?mode=classic"]'), /最高 1100 分/);
  assert.match(await text('a[href*="match3/?mode=stages"]'), /已通关 1 关/);
};
