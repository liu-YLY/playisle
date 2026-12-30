const assert = require("node:assert/strict");
module.exports = async ({ p, url, click, text, resume, snap }) => {
  const card = (i) => "#board button:nth-child(" + i + ")";
  const visit = (mode) => p.goto(url + "play/memory/?mode=" + mode);
  await p.goto(url);
  await p.evaluate(() => {
    for (const [mode, count, attempts] of [
      ["challenge", 16, 7],
      ["triple", 24, 0],
    ]) {
      localStorage.setItem(
        "arcade:v1:memory:" + mode + ":run",
        JSON.stringify({
          deck: Array.from({ length: count }, (_, i) => i % 8),
          matched: [],
          attempts,
          ms: 1000,
        }),
      );
    }
  });
  await visit("triple");
  await resume();
  for (const i of [1, 9, 17, 2, 10]) await click(card(i));
  assert.equal(await text("#score"), "1");
  assert.equal(await p.locator(".shown").count(), 2);
  await snap("memoryTriple");
  await p.selectOption(".modeBar select", "challenge");
  await resume();
  assert.equal(await text("#score"), "7");
  await click(card(1));
  await click(card(9));
  assert.equal(await text("#lives"), "剩余机会 1");
  await click(card(2));
  await click(card(3));
  assert.equal(await text("dialog h2"), "挑战结束");
  assert.equal(await text("#best"), "—");
  assert.equal(
    await p.evaluate(() =>
      localStorage.getItem("arcade:v1:memory:challenge:run"),
    ),
    null,
  );
  await visit("triple");
  await resume();
  assert.equal(await p.locator(".matched").count(), 3);
  assert.equal(await p.locator(".shown").count(), 0);
  assert.equal(await text("#score"), "1");
  await p.selectOption(".modeBar select", "hard");
  await p.waitForSelector(card(30));
  await snap("memoryHard");
};
