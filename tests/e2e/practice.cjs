const assert = require("node:assert/strict");
module.exports = async ({ p, url, click, text, snap, save, resume }) => {
  const visit = (game) => p.goto(url + "play/" + game);
  const all = () => p.evaluate(() => ({ ...localStorage }));
  await p.goto(url);
  await save("memory", {
    deck: Array.from({ length: 16 }, (_, i) => i % 8),
    matched: [0, 8],
    attempts: 1,
    ms: 1200,
  });
  const old = await all();
  await visit("flight/?train=1");
  await p.selectOption('[aria-label="练习波次"]', "5");
  assert.match(await text("#wave"), /第 5/);
  await p.selectOption('[aria-label="练习速度"]', "0.5");
  await click("#fly");
  await snap("waveTraining");
  await click("#pause");
  await visit("breakout/?mode=stages&train=1");
  await p.selectOption('[aria-label="选择关卡"]', "7");
  await click("#serve");
  await snap("serveTraining");
  await visit("memory/?mode=classic&train=1");
  await click("#peek");
  assert.equal(await p.locator("#board .shown").count(), 16);
  const faces = await p
    .locator("#board button")
    .evaluateAll((bs) =>
      bs.map((b) => b.getAttribute("aria-label").split("，")[1]),
    );
  await snap("flashTraining");
  await click("#pause");
  await resume();
  assert.equal(await p.locator("#board .shown").count(), 0);
  for (const name of new Set(faces)) {
    for (const [i, v] of faces.entries())
      if (v === name) await click("#board button:nth-child(" + (i + 1) + ")");
  }
  assert.match(await text("dialog h2"), /全部配对/);
  await visit("match3/?mode=stages&train=1");
  await p.selectOption('[aria-label="选择关卡"]', "14");
  await click("#suggest");
  const marked = await p
    .locator(".suggested")
    .evaluateAll((bs) =>
      bs.map((b) => Array.from(b.parentElement.children).indexOf(b) + 1),
    );
  assert.equal(marked.length, 2);
  await snap("swapTraining");
  for (const i of marked) await click("#board button:nth-child(" + i + ")");
  await p.waitForFunction(
    () => Number(document.querySelector("#score").textContent) > 0,
  );
  await p.goto(url);
  assert.deepEqual(await all(), old);
  await visit("memory/?mode=classic");
  await resume();
  assert.equal(await p.locator(".matched").count(), 2);
  await p.goto(url);
  await save("sokoban", { level: 1, path: "URULLD" });
  await visit("sokoban/");
  await resume();
  assert.match(await text("#tip"), /死角/);
  await click("#undoPush");
  assert.equal(await text("#score"), "4");
  await save("linkup", {
    cells: [1, 1, 2, 2, ...Array(32).fill(0)],
    ms: 4000,
    assisted: false,
  });
  await visit("linkup/?mode=classic");
  await resume();
  await click(".tiles button:nth-child(4)");
  await click("#hint");
  assert.equal(
    await p.locator(".tiles button:nth-child(4).suggest").count(),
    1,
  );
  await save("nonogram", {
    id: "tent",
    cells: "0".repeat(20) + "10000",
    history: [],
    seed: 0,
    ms: 5000,
  });
  await visit("nonogram/?mode=classic");
  await resume();
  await click("#inspectLines");
  assert.equal(await p.locator(".rowClue.conflict").count(), 1);
  await snap("lineCheck");
  await visit("sudoku/?mode=intro");
  if (await p.locator("dialog[open]").count()) await resume();
  const hints = await text("#hint");
  await click("#candidates");
  assert.match(await text("#tip"), /可填|没有可填/);
  assert.equal(await text("#hint"), hints);
  await snap("candidates");
};
