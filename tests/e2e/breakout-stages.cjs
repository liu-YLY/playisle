const assert = require("node:assert/strict");
module.exports = async ({ p, url, click, text, resume, snap }) => {
  const { fresh, bricks } = await import("../../src/games/breakout/rules.ts");
  const r = fresh(0);
  const i = r.remaining.findIndex(Boolean);
  r.score = (r.remaining.filter(Boolean).length - 1) * 10;
  r.remaining = r.remaining.map((_, j) => j === i);
  Object.assign(r, {
    x: bricks[i].x + 20,
    y: bricks[i].y - 8,
    active: true,
    vx: 0,
    vy: 260,
  });
  await p.goto(url);
  const old = () =>
    p.evaluate(() => localStorage.getItem("arcade:v1:breakout:classic:best"));
  const best = await old();
  await p.evaluate(
    (r) =>
      localStorage.setItem("arcade:v1:breakout:stages:run", JSON.stringify(r)),
    r,
  );
  await p.goto(url + "play/breakout/?mode=stages");
  await resume();
  await p.waitForSelector("dialog h2:has-text('通过')");
  assert.equal(await text("#best"), "1");
  await resume();
  assert.equal(
    await p.locator("select[aria-label=选择关卡]").inputValue(),
    "1",
  );
  await snap("brickStages");
  await click("#serve");
  await click("#pause");
  await p.reload();
  await resume();
  assert.equal(
    await p.locator("select[aria-label=选择关卡]").inputValue(),
    "1",
  );
  await p.selectOption("select[aria-label=选择关卡]", "0");
  await click("dialog button:last-child");
  assert.equal(
    await p.locator("select[aria-label=选择关卡]").inputValue(),
    "1",
  );
  await p.selectOption("select[aria-label=选择关卡]", "0");
  await resume();
  assert.equal(
    await p.locator("select[aria-label=选择关卡]").inputValue(),
    "0",
  );
  assert.equal(await text("#best"), "1");
  assert.equal(await old(), best);
};
