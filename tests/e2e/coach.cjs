const assert = require("node:assert/strict");

module.exports = async ({ p, url, click }) => {
  await p.goto(url + "play/gomoku/?coach=1&mode=local");
  const board = p.locator("#board button");
  const data = () =>
    p.evaluate(() =>
      Object.entries(localStorage).filter(([key]) =>
        key.startsWith("arcade:v1:"),
      ),
    );
  const before = await data();
  const candidates = p.locator("#board [data-candidate]");
  await candidates.nth(4).waitFor();
  assert.equal(await candidates.count(), 5);
  await board.nth(112).click();
  await candidates.nth(4).waitFor();
  assert.equal(await board.nth(112).getAttribute("data-candidate"), null);
  await click("#pause");
  assert.equal(await candidates.count(), 0);
  await click("dialog .choices button:first-child");
  await candidates.nth(4).waitFor();
  await click("#undo");
  await candidates.nth(4).waitFor();
  assert.equal(await board.nth(112).locator(".black").count(), 0);

  for (const p of [112, 0, 113, 1, 114, 2, 115, 3, 116])
    await board.nth(p).click();
  await p.waitForSelector('dialog[data-kind="result"][open]');
  assert.equal(await p.locator("dialog h2").textContent(), "黑方胜！");
  assert.deepEqual(await data(), before);
};
