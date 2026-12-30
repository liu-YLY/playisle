const assert = require("node:assert/strict");
module.exports = async ({ p, url, click, snap, resume, text }) => {
  const visit = (id, mode) => p.goto(url + "play/" + id + "/?mode=" + mode);
  const read = (key) =>
    p.evaluate((k) => JSON.parse(localStorage.getItem("arcade:v1:" + k)), key);
  const save = (key, value) =>
    p.evaluate(
      ([k, v]) => localStorage.setItem("arcade:v1:" + k, JSON.stringify(v)),
      [key, value],
    );
  const cell = (i) => "#board button:nth-child(" + (i + 1) + ")";
  const classic = await read("2048:classic:run");
  await visit("2048", "giant");
  assert.equal(await p.locator(".tile").count(), 36);
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.press("ArrowRight");
  await snap("giant");
  const giant = await read("2048:giant:run");
  assert.equal(giant.cells.length, 36);
  await p.reload();
  await resume();
  assert.deepEqual(await read("2048:giant:run"), giant);
  await visit("2048", "training");
  const values = () => p.locator(".tile").allTextContents();
  const initial = await values();
  await p.keyboard.press("ArrowLeft");
  if (await p.locator("#undo").isDisabled())
    await p.keyboard.press("ArrowRight");
  await click("#undo");
  assert.deepEqual(await values(), initial);
  assert.equal(await read("2048:training:run"), null);
  await save("2048:sprint:run", {
    cells: [2, 4, 8, ...Array(13).fill(0)],
    score: 12,
    continued: false,
    left: 1,
  });
  await visit("2048", "sprint");
  await resume();
  await p.keyboard.press("ArrowLeft");
  assert.equal((await read("2048:sprint:run")).left, 1);
  await p.keyboard.press("ArrowRight");
  assert.match(await text("dialog h2"), /50 步/);
  assert.equal(await read("2048:sprint:run"), null);
  assert.deepEqual(await read("2048:classic:run"), classic);

  await p.emulateMedia({ reducedMotion: "reduce" });
  await visit("catch-cat", "cove");
  assert.match(await text("#tip"), /剩余 8 步/);
  await snap("cove");
  await click(cell(82));
  await p.reload();
  await resume();
  assert.match(await text("#tip"), /剩余 7 步/);
  for (const n of [39, 28, 50, 25, 49]) await click(cell(n));
  await p.waitForSelector("dialog[open]");
  assert.match(await text("dialog h2"), /围住/);
  assert.equal(await read("catch-cat:cove:best"), 6);
  await click("dialog button:first-child");
  await p.waitForURL("**/?mode=reef");
  assert.match(await text("#tip"), /剩余 10 步/);
  const previous = {
    cat: 60,
    walls: [58, 48, 70, 37, 39, 51, 62, 73, 83, 81],
    steps: 0,
  };
  await save("catch-cat:cove:run", {
    previous,
    current: { cat: 72, walls: [...previous.walls, 38], steps: 1 },
  });
  await save("catch-cat:cove:best", 2);
  await visit("catch-cat", "cove");
  await resume();
  assert.match(await text("#tip"), /剩余 1 步/);
  await click("#restart");
  await click("dialog button:first-child");
  assert.match(await text("#tip"), /剩余 8 步/);
  assert.match(await text(".stats"), /历史最少\s*2/);
  await p.emulateMedia({ reducedMotion: null });
  await visit("snake", "gates");
  await snap("gates");
  await click("#start");
  await click("#pause");
  assert.equal((await read("snake:gates:run")).body[0], 208);

  await visit("fifteen", "large");
  assert.equal(await p.locator("#board button").count(), 24);
  await p.goto(url);
  const image = await p.locator(".wall .purple img").first().screenshot();
  await visit("fifteen", "large");
  await p.setInputFiles("#photoFile", {
    name: "tile.png",
    mimeType: "image/png",
    buffer: image,
  });
  await p.waitForSelector("#board.photo");
  await click("#original");
  await p.waitForSelector("dialog img");
  await resume();
  await p.keyboard.press("ArrowUp");
  if (!(await read("fifteen:large:run"))) await p.keyboard.press("ArrowDown");
  await snap("photo");
  assert.deepEqual(Object.keys(await read("fifteen:large:run")).sort(), [
    "ms",
    "steps",
    "tiles",
  ]);
  await p.reload();
  await resume();
  assert.equal(await p.locator("#board.photo").count(), 0);

  await visit("minesweeper", "expert");
  assert.equal(await p.locator(".mineGrid button").count(), 576);
  await click("#zoomOut");
  await visit("minesweeper", "custom");
  await p.fill("[name=side]", "8");
  await p.fill("[name=mines]", "12");
  await click("#layout button");
  await click("#flag");
  await click(".mineGrid button:first-child");
  await p.reload();
  await resume();
  assert.equal(await p.locator(".mineGrid button").count(), 64);
  assert.equal(await text("#left"), "余雷 11");
  await snap("custom");
  await p.fill("[name=mines]", "13");
  await click("#layout button");
  await click("dialog button:last-child");
  assert.equal(await p.inputValue("[name=mines]"), "12");
  assert.equal((await read("minesweeper:custom:run")).custom.total, 12);

  await visit("bubbles", "coral");
  await snap("coral");
  await click("#guide");
  assert.equal(await text("#guide"), "瞄准线关");
  await click("canvas");
  await p.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("arcade:v1:bubbles:coral:run"))?.shots ===
      1,
  );
  await p.reload();
  await resume();
  assert.match(await text("#goal"), /19 发/);
  const { parseBackup } = await import("../../src/platform/storage/backup.ts");
  await p.goto(url + "stats/");
  await click("#backup");
  const download = p.waitForEvent("download");
  await click("#download");
  const file = await (await download).path();
  const data = parseBackup(
    await require("node:fs/promises").readFile(file, "utf8"),
  ).data;
  for (const id of [
    "2048:giant",
    "minesweeper:custom",
    "snake:gates",
    "fifteen:large",
    "bubbles:coral",
  ])
    assert.deepEqual(data[id + ":run"], await read(id + ":run"));
};
