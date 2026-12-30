const assert = require("node:assert/strict");
module.exports = async ({ p, click, text, url, resume }) => {
  const moves = [112, 128, 111];
  const settings = "#thinkingTime";
  await p.goto(url + "play/gomoku/?mode=dan5");
  await p.waitForSelector("#board button");
  assert.equal(await p.locator(settings).count(), 0);
  await p.evaluate((moves) => {
    localStorage.setItem(
      "arcade:v1:gomoku:dan6:run",
      JSON.stringify({ moves }),
    );
  }, moves);
  await p.goto(url + "play/gomoku/?mode=dan6");
  assert.deepEqual(
    await p
      .locator(settings + " option")
      .evaluateAll((options) => options.map((option) => option.value)),
    ["3", "5", "10"],
  );
  assert.equal(await p.locator(settings).inputValue(), "3");
  await resume();
  await p.waitForFunction(
    () => document.querySelector("#score")?.textContent === "4",
    undefined,
    { timeout: 4800 },
  );
  assert.equal(await p.locator("#board .white").count(), 2);

  await p.selectOption(settings, "10");
  await click("#undo");
  assert.equal(await text("#score"), "2");
  await Promise.all([
    p.waitForEvent("worker"),
    click("#board button:nth-child(112)"),
  ]);
  await click("#undo");
  await click("#restart");
  await resume();
  assert.equal(await text("#score"), "0");

  await p.goto(url + "play/connect-four/?mode=master");
  assert.equal(await p.locator(settings).inputValue(), "10");
  await p.selectOption(settings, "5");
  await p.goto(url + "play/reversi/?mode=master");
  assert.equal(await p.locator(settings).inputValue(), "5");
};
