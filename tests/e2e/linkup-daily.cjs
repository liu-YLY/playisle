const assert = require("node:assert/strict");
module.exports = async ({ p, url, click, text, resume, snap }) => {
  await p.goto(url);
  const total = await text(".dailyPanel small");
  await click('[data-daily="linkup"]');
  await p.waitForSelector("#share");
  const cells = () =>
    p
      .locator(".tiles button")
      .evaluateAll((bs) => bs.map((b) => b.dataset.kind));
  const board = await cells();
  await snap("bonus");
  await click("#hint");
  await click("#share");
  const link = await p.locator("dialog input[readonly]").inputValue();
  assert.deepEqual([...new URL(link).searchParams.keys()], ["puzzle", "v"]);
  assert.ok(link.startsWith(url + "play/linkup/"));
  const saved = () =>
    p.evaluate(() => localStorage.getItem("arcade:v1:linkup:daily:run"));
  await p.goto(url);
  const before = await saved();
  assert.equal(JSON.parse(before).assisted, true);
  await p.goto(link);
  assert.deepEqual(await cells(), board);
  assert.match(await text("#badge"), /独立/);
  await click("#hint");
  await p.goto(url);
  assert.equal(await saved(), before);
  assert.equal(await text(".dailyPanel small"), total);
  await click('[data-daily="linkup"]');
  await resume();
  assert.match(await text("#badge"), /已用提示/);
  await p.goto(url);
  await p.evaluate(() => {
    const key = "arcade:v1:linkup:daily:run";
    const final = JSON.parse(localStorage.getItem(key));
    final.cells.fill(0);
    final.cells[0] = final.cells[1] = 1;
    localStorage.setItem(key, JSON.stringify(final));
  });
  await click('[data-daily="linkup"]');
  await resume();
  await click(".tiles button:nth-child(1)");
  await click(".tiles button:nth-child(2)");
  await p.waitForSelector("dialog h2:has-text('全部连上')");
  await p.goto(url);
  assert.match(await text('[data-daily="linkup"] span'), /提示/);
  assert.equal(await text(".dailyPanel small"), total);
};
