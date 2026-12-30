const assert = require("node:assert/strict");

module.exports = async ({ p, url, click, text, snap, mobile }) => {
  await p.goto(url + "play/connect-four/?mode=expert");
  await click("#board button:nth-child(4)");
  await click("#pause");
  assert.equal(await text("dialog h2"), "已暂停");
  await click("#motion");
  const sound = await text("#sound");
  await click("#pauseAudio");
  assert.notEqual(await text("#sound"), sound);
  await snap("pause");
  await p.waitForTimeout(650);
  assert.equal(await text("#score"), "1");
  if (!mobile) {
    await click("#focusPlay");
    await click(".choices button:first-child");
    await p.waitForFunction(() =>
      document.activeElement?.matches(".compactPause"),
    );
    await p.keyboard.press("p");
    await click("#focusPlay");
    await click(".choices button:first-child");
    await p.waitForFunction(() => document.activeElement?.matches("#pause"));
  } else await click(".choices button:first-child");

  await p.waitForSelector("#board .gold");
  assert.equal(await text("#score"), "2");
  const state = () =>
    p.evaluate(() => localStorage.getItem("arcade:v1:connect-four:expert:run"));
  const saved = await state();
  await p.reload();
  await p.waitForSelector("dialog[open]");
  assert.ok(
    await p.evaluate(() =>
      document.documentElement.classList.contains("reduce-motion"),
    ),
  );
  await click(".choices button:last-child");
  assert.equal(await text("dialog h2"), "重新开始？");
  if (!mobile)
    assert.equal(
      await p.evaluate(() => document.activeElement.textContent),
      "取消",
    );
  await p.keyboard.press("Escape");
  assert.match(await text("dialog h2"), /继续上次/);
  assert.equal(await state(), saved);
  await click(".choices button:first-child");
  await click("#restart");
  await click(".choices button:first-child");
  assert.equal(await state(), null);
  await p.goto(url + "stats/");
  assert.ok(
    await p.evaluate(() =>
      document.documentElement.classList.contains("reduce-motion"),
    ),
  );
  await p.goto(url);
  assert.equal(await p.locator("#motion").isChecked(), true);
  await click("#motion");
  assert.equal(
    await p.evaluate(() =>
      document.documentElement.classList.contains("reduce-motion"),
    ),
    false,
  );
};
