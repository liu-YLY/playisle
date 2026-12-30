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
  assert.match(await p.locator(".coachPanel ol").innerText(), /参考胜率/);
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
  await p
    .locator("dialog")
    .getByRole("button", { name: "复盘", exact: true })
    .click();
  await click("dialog .reviewCoach > button");
  await p.locator("dialog .reviewCoach canvas").waitFor();
  assert.match(
    await p.locator("dialog .reviewCoach").innerText(),
    /黑方参考胜率/,
  );
  assert.deepEqual(await data(), before);

  for (const [id, expected, at] of [
    ["connect-four", 5, 3],
    ["reversi", 4, 19],
  ]) {
    await p.goto(url + "play/" + id + "/?coach=1&mode=local");
    await candidates.nth(expected - 1).waitFor();
    assert.equal(await candidates.count(), expected);
    await board.nth(at).click();
    assert.equal(await p.locator("#score").textContent(), "1");
    await click("#undo");
    await candidates.nth(expected - 1).waitFor();
    assert.equal(await p.locator("#score").textContent(), "0");
    assert.deepEqual(await data(), before);
  }
};
