const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const legacy = require("../fixtures/v1.json");
module.exports = async function profile({ p, url, width, click, text, snap }) {
  const data = () => p.evaluate(() => ({ ...localStorage }));
  await click(".profileLink");
  await p.waitForSelector("#rounds");
  assert.equal(p.url(), url + "stats/");
  assert.equal(await text("#rounds"), "10 局");
  assert.equal(await p.locator("#manage").count(), 0);
  assert.equal(
    await p.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .some((r) => r.name.includes("/backup-panel-")),
    ),
    false,
  );
  await snap("profile");
  await click("#backup");
  const download = p.waitForEvent("download");
  await click("#download");
  const contents = await fs.readFile(await (await download).path());
  const exported = JSON.parse(contents);
  assert.equal(exported.data["gomoku:local:results"].win, 1);
  assert.equal(exported.data["gomoku:hard:run"].moves.length, 2);
  assert.equal(exported.data["sudoku:daily:run"].hints, 1);
  assert.equal(exported.data["connect-four:classic:results"].win, 1);
  assert.equal(exported.data["2048:classic:stats"].rounds, 1);
  const upload = (buffer) =>
    p.setInputFiles("#file", {
      buffer,
      name: "island.json",
      mimeType: "application/json",
    });
  const oldData = await data();
  await upload(Buffer.from("oops"));
  await p.waitForFunction(() =>
    document.querySelector("#message").textContent.includes("JSON"),
  );
  assert.deepEqual(await data(), oldData);
  await upload(contents);
  await p.waitForSelector("#apply");
  await click("#cancel");
  assert.deepEqual(await data(), oldData);
  await click("#close");
  // In this isolated test profile replace the game keys with a fixture captured on V1.0.
  await p.evaluate((old) => {
    for (const k of Object.keys(localStorage))
      if (k.startsWith("arcade:v1:")) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(old)) localStorage.setItem(k, v);
    localStorage.setItem("unrelated", "keep");
  }, legacy);
  await p.reload();
  await p.waitForSelector("#rounds");
  assert.equal(await text("#rounds"), "0 局");
  assert.equal(await p.locator(".resume").count(), 9);
  assert.deepEqual(await data(), { ...legacy, unrelated: "keep" });
  if (width === 1280) {
    for (const path of [
      "catch-cat",
      "snake",
      "2048",
      "minesweeper/?mode=classic",
      "minesweeper/?mode=medium",
      "memory",
      "breakout",
      "connect-four",
      "fifteen",
    ]) {
      await p.goto(url + "play/" + path + (path.includes("?") ? "" : "/"));
      await p.waitForSelector("dialog[open]");
      assert.match(await text("dialog h2"), /继续上次/);
      await click("dialog button:first-child");
      await click("#pause");
      assert.equal(await text("dialog h2"), "已暂停");
    }
    await p.goto(url + "stats/");
  }
  await click("#backup");
  let other;
  if (width === 1280) {
    other = await p.context().newPage();
    await other.goto(url + "play/fifteen/");
    await other.click("dialog button:first-child");
  }
  await p.waitForSelector("#manage[open]");
  assert.equal(await p.locator("#manage").count(), 1);
  const original = await data();
  await upload(contents);
  await p.waitForSelector("#apply");
  await snap("import");
  await click("#apply");
  await p.waitForSelector("#undo:visible");
  assert.equal(await text("#rounds"), "10 局");
  if (other) {
    const after = await data();
    await other.goto("about:blank");
    await other.close();
    assert.deepEqual(await data(), after);
  }
  await click("#undo");
  await click("#apply");
  await p.waitForFunction(
    () => document.querySelector("#rounds")?.textContent === "0 局",
  );
  const restored = await data();
  for (const [k, v] of Object.entries(original))
    assert.equal(restored[k], v, k);
  assert.equal(
    restored["arcade:v1:2048:classic:stats"],
    original["arcade:v1:2048:classic:stats"],
  );
};
