const assert = require("node:assert/strict");
module.exports = async ({ p, url, click, snap, text, resume }) => {
  const visit = (id, query) => p.goto(url + "play/" + id + "/?" + query);
  const cell = (i) => "#board button:nth-child(" + (i + 1) + ")";
  const read = (k) =>
    p.evaluate((k) => JSON.parse(localStorage.getItem("arcade:v1:" + k)), k);
  const save = (k, v) =>
    p.evaluate(
      ([k, v]) => localStorage.setItem("arcade:v1:" + k, JSON.stringify(v)),
      [k, v],
    );
  const score = (n) =>
    p.waitForFunction(
      (n) => document.querySelector("#score").textContent === String(n),
      n,
    );
  const dismiss = () => click("dialog .choices button:first-child");
  await visit("connect-four", "mode=local");
  for (const col of [0, 6, 1, 6]) await click(cell(col));
  await click("#undo");
  await score(3);
  await p.reload();
  await resume();
  await score(3);
  for (const col of [6, 2, 5, 3]) await click(cell(col));
  assert.match(await text("dialog h2"), /红方胜/);
  const result = await read("connect-four:local:results");
  assert.equal(result.win, 1);
  await click('dialog .choices button:text-is("复盘")');
  await click(".reviewKeys button:first-child");
  assert.match(await text(".reviewCaption"), /^0 \/ 7/);
  await click(".reviewKeys button:last-child");
  assert.equal(await p.locator(".lastMove").count(), 1);
  await snap("fourReplay");
  await dismiss();
  assert.match(await text("dialog h2"), /红方胜/);
  assert.deepEqual(await read("connect-four:local:results"), result);
  assert.equal((await read("connect-four:local:stats")).rounds, 1);
  await p.goto(url);
  const { fromDrops } = await import("../../src/games/connect-four/rules.ts");
  const legacy = fromDrops([0, 1, 2, 3]);
  await save("connect-four:casual:run", legacy);
  await visit("connect-four", "mode=casual");
  await resume();
  assert.equal(await p.locator("#undo").isDisabled(), true);
  await click(cell(2));
  await score(6);
  await click("#review");
  await click(".reviewKeys button:first-child");
  assert.match(await text(".reviewCaption"), /4 \/ 6 手 · 旧档起点/);
  await dismiss();
  await click("#undo");
  assert.deepEqual(await read("connect-four:casual:run"), legacy);
  await visit("gomoku", "mode=local");
  if (await p.locator("dialog[open]").count()) {
    await click("dialog .choices button:last-child");
    await dismiss();
  }
  await click("#restricted");
  for (const at of [111, 0, 113, 2, 97, 4, 127, 6, 112]) await click(cell(at));
  await score(8);
  assert.match(await text("#tip"), /双三/);
  await snap("gomokuBan");
  await p.reload();
  await resume();
  assert.equal(await p.getAttribute("#restricted", "aria-pressed"), "true");
  await click("#review");
  assert.match(await text(".reviewCaption"), /^7 \/ 8/);
  await click(".reviewKeys button:last-child");
  assert.match(await text(".reviewCaption"), /^8 \/ 8/);
  await click(".reviewKeys button:nth-child(2)");
  assert.match(await text(".reviewCaption"), /^7 \/ 8/);
  await dismiss();
  await score(8);
  for (const [id, mode] of [
    ["gomoku", "club"],
    ["connect-four", "hard"],
    ["reversi", "easy"],
  ]) {
    await visit(id, "mode=" + mode);
    await click("#second");
    await score(1);
    const k = id + ":" + mode + ":run";
    assert.ok((await read(k)).second);
    await p.reload();
    await resume();
    assert.equal(await p.getAttribute("#second", "aria-pressed"), "true");
    assert.equal(await p.locator("#undo").isDisabled(), true);
    await click("#board button:enabled >> nth=0");
    await click("#review");
    await p.waitForTimeout(560);
    assert.equal(await text("#score"), "2");
    await dismiss();
    await score(3);
    await click("#undo");
    await score(1);
    await click("#second");
    await click(".choices button:last-child");
    await score(1);
  }
  await click("#analysis");
  assert.match(await text("dialog p"), /可落点/);
  assert.equal(await p.locator(".positionStats td").count(), 6);
  await snap("mobility");
  await dismiss();
  await p.goto(url);
  const all = () => p.evaluate(() => ({ ...localStorage }));
  const before = await all();
  for (const [id, at] of [
    ["gomoku", 111],
    ["connect-four", 1],
    ["reversi", 47],
  ]) {
    await visit(id, "puzzle=1");
    await snap(id + "Puzzle");
    await click(cell(at));
    assert.equal(await text("dialog h2"), "解题成功！");
    assert.equal(await p.locator(".lastMove").count(), 1);
    await dismiss();
    await p.waitForURL("**/?puzzle=2");
  }
  assert.deepEqual(await all(), before);
};
