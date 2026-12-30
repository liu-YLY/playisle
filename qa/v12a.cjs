const assert = require("node:assert/strict");
const legacy = require("../tests/fixtures/v11c.json");
module.exports = async ({ p, click, text, snap, url, resume }) => {
  const tab = (name) => click('nav button:text-is("' + name + '")');
  const home = async () => {
    await click(".homeLink");
    await p.waitForSelector(".wall");
  };
  await p.goto(url + "stats/");
  await click("#backup");
  await p.setInputFiles("#file", {
    buffer: Buffer.from(JSON.stringify(legacy)),
    name: "v11c.json",
    mimeType: "application/json",
  });
  assert.match(await text("#comparison div:last-child"), /5 份进度/);
  await click("#apply");
  await p.waitForSelector("#undo:visible");
  await p.goto(url);
  const heart = '[data-favorite="gomoku"]';
  await click(heart);
  assert.equal(p.url(), url);
  await p.reload();
  assert.equal(await p.locator(heart).getAttribute("aria-pressed"), "true");
  assert.equal(await p.locator("#runs a:visible").count(), 3);
  assert.match(await text("#runs a:first-child"), /第 2 关/);
  await snap("library");
  await tab("收藏");
  assert.equal(await p.locator(".wall a").count(), 1);
  await click(heart);
  assert.match(await text(".empty h2"), /没有收藏/);
  await click(".empty button");
  await click(heart);
  await click("#expand");
  assert.equal(await p.locator("#runs a:visible").count(), 5);
  await snap("allruns");
  await click('#runs a[href$="mode=dan1"]');
  await resume();
  assert.equal(await p.locator(".modeBar select").inputValue(), "dan1");
  assert.equal(await text("#score"), "2");
  await home();
  assert.match(await text("#runs a:first-child"), /初段/);
  await click("#expand");
  await click('#runs a[href$="mode=local"]');
  await resume();
  await click("#board button:nth-child(171)");
  await p.waitForSelector("dialog[open]");
  assert.match(await text("dialog h2"), /黑方胜/);
  await click("dialog button:last-child");
  await p.waitForSelector("#runs");
  assert.equal(await p.locator('#runs a[href$="mode=local"]').count(), 0);
  assert.equal(await p.locator('#runs a[href*="gomoku"]').count(), 2);
  await click(".wall .yellow a");
  await p.waitForSelector(".tile");
  await home();
  await tab("最近");
  assert.deepEqual(await p.locator(".wall h2").allTextContents(), [
    "五子棋",
    "推箱子",
  ]);
  await click(".profileLink");
  await click("#backup");
  const download = p.waitForEvent("download");
  await click("#download");
  const data = JSON.parse(
    await require("node:fs/promises").readFile(await (await download).path()),
  ).data;
  assert.deepEqual(data.favorites, ["gomoku"]);
  assert.deepEqual(data.playOrder, [
    "gomoku:local:run",
    "gomoku:dan1:run",
    "sokoban:classic:run",
  ]);
  assert.deepEqual(
    data["bubbles:classic:run"],
    legacy.data["bubbles:classic:run"],
  );
  assert.deepEqual(
    data["sokoban:classic:records"],
    legacy.data["sokoban:classic:records"],
  );
};
