const assert = require("node:assert/strict");
module.exports = async function checkV1({
  p,
  click,
  text,
  snap,
  save,
  resume,
  mobile,
}) {
  const board = "#board button",
    home = async () => {
      await click(".homeLink");
      await p.waitForSelector(".wall");
    };
  const state = (id) =>
    p.evaluate(
      (id) =>
        JSON.parse(localStorage.getItem("arcade:v1:" + id + ":classic:run")),
      id,
    );
  await click('nav button:text-is("棋类")');
  assert.equal(await p.locator(".wall a").count(), 2);
  await click(".wall .gold a");
  await p.waitForSelector(".legend");
  const coins = () => p.locator("#board .red,#board .gold").count();
  const column = (n) => board + ":nth-child(" + n + ")";
  await click(column(1));
  await p.waitForSelector("#board .gold");
  assert.equal(await coins(), 2);
  await p.evaluate(() => {
    const c = document.querySelectorAll("#board button");
    c[2].click();
    c[3].click();
  });
  await p.waitForTimeout(650);
  assert.equal(await coins(), 4);
  await snap("four");
  await click(column(4));
  await click("#restart");
  await resume();
  await p.waitForTimeout(550);
  assert.equal(await coins(), 0);
  await click(column(3));
  await p.reload();
  await resume();
  await p.waitForSelector("#board .gold");
  assert.equal(await coins(), 2);
  await home();
  const cells = Array(42).fill(0);
  cells.splice(35, 7, 1, 1, 1, 0, 2, 2, 2);
  await save("connect-four", { cells, moves: 6 });
  await click(".wall .gold a");
  await resume();
  await click(column(4));
  assert.match(await text("dialog h2"), /你赢/);
  assert.equal(await text("#best"), "1");
  await click("dialog button:last-child");
  await p.waitForSelector(".pink");
  const deck = Array.from({ length: 16 }, (_, n) => n % 8);
  await save("memory", { deck, attempts: 0, matched: [], ms: 0 });
  await click(".wall .pink a");
  await resume();
  await click(column(1));
  await click(column(1));
  assert.equal(await text("#score"), "0");
  await click(column(2));
  await click(column(3));
  assert.equal(await p.locator(".shown").count(), 2);
  await click("#restart");
  await resume();
  await p.waitForTimeout(850);
  assert.equal(await text("#score"), "0");
  assert.equal(await p.locator(".shown").count(), 0);
  await home();
  await save("memory", { deck, attempts: 0, matched: [], ms: 0 });
  await click(".wall .pink a");
  await resume();
  for (let i = 1; i <= 8; i++) {
    await click(column(i));
    await click(column(i + 8));
    if (i === 2) {
      await click(column(3));
      await p.reload();
      await resume();
      assert.equal(await p.locator(".shown").count(), 0);
      assert.equal(await p.locator(".matched").count(), 4);
      await snap("memory");
    }
  }
  assert.match(await text("dialog h2"), /全部配对/);
  assert.equal(await text("#best"), "8");
  await click("dialog button:last-child");
  await click(".wall .aqua a");
  await p.waitForSelector("#serve");
  await snap("breakout");
  await click("#serve");
  const { x, y, width } = await p.locator("canvas").boundingBox();
  if (mobile) {
    const c = await p.context().newCDPSession(p);
    for (const [type, touchPoints] of [
      ["touchStart", [{ x: x + 100, y: y + 150 }]],
      ["touchMove", [{ x: x + width * 0.8, y: y + 150 }]],
      ["touchEnd", []],
    ])
      await c.send("Input.dispatchTouchEvent", { type, touchPoints });
  } else await p.mouse.move(x + width * 0.8, y + 140);
  await p.waitForFunction(
    () => Number(document.querySelector("#score").textContent) > 0,
  );
  await click("#pause");
  const paused = await state("breakout");
  assert(Math.abs(paused.bar - 320) < 3);
  await p.waitForTimeout(240);
  assert.deepEqual(await state("breakout"), paused);
  await p.reload();
  await resume();
  await p.waitForTimeout(140);
  await click("#pause");
  assert.notEqual((await state("breakout")).y, paused.y);
  await click("dialog button:last-child");
  await p.waitForSelector(".wall");
  const remaining = Array(40).fill(false);
  remaining[0] = true;
  await save("breakout", {
    ...paused,
    x: 25,
    y: 24,
    vx: 0,
    vy: 250,
    remaining,
    score: 390,
  });
  await click(".wall .aqua a");
  await resume();
  await p.waitForSelector("dialog[open]");
  assert.match(await text("dialog h2"), /清空/);
  assert.equal(await text("#best"), "400");
  assert.equal(await state("breakout"), null);
  await click("dialog button:last-child");
  await p.waitForSelector(".wall");
};
