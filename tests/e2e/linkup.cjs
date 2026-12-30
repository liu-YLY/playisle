const assert = require("node:assert/strict");
module.exports = async ({ p, url, click, text, resume, snap, save }) => {
  await p.goto(url);
  await click(".wall .lagoon a");
  await p.waitForSelector(".tiles button");
  const cell = (i) => ".tiles button:nth-child(" + (i + 1) + ")";
  const state = (mode = "classic", type = "run") =>
    p.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)),
      "arcade:v1:linkup:" + mode + ":" + type,
    );
  assert.equal(await state(), null);
  await click(cell(0));
  await click(cell(0));
  assert.equal(await p.locator('.tiles [aria-pressed="true"]').count(), 0);
  await click("#hint");
  const hinted = await state();
  assert.equal(hinted.assisted, true);
  assert.equal(hinted.cells.filter(Boolean).length, 36);
  assert.equal(await p.locator(".suggest").count(), 2);
  await click("#pause");
  const stopped = await state();
  await p.waitForTimeout(200);
  assert.deepEqual(await state(), stopped);
  await resume();
  await p.selectOption(".modeBar select", "medium");
  await p.waitForSelector(cell(47));
  assert.equal(await p.locator(".tiles button").count(), 48);
  await click(cell(0));
  await p.selectOption(".modeBar select", "hard");
  await p.waitForSelector(cell(79));
  assert.equal(await p.locator(".tiles button").count(), 80);
  await snap("linkup");
  await p.selectOption(".modeBar select", "classic");
  await resume();
  assert.deepEqual((await state()).cells, hinted.cells);
  assert.match(await text("#badge"), /已用提示/);
  assert.equal((await state("medium")).cells.length, 48);

  // Replay a fixed board. The first pair has to leave the top edge.
  const board = [1, 2, 3, 3, 2, 1, 4, 4, 5, 5, 6, 6, ...Array(24).fill(0)];
  await save("linkup", { cells: board, ms: 7000, assisted: false });
  await p.reload();
  await resume();
  await click("#hint");
  const points = await p
    .locator(".route polyline")
    .first()
    .getAttribute("points");
  assert.equal(points.split(" ").length, 4);
  assert.ok(
    await p.locator(".route").evaluate((svg) => {
      const l = svg.querySelector("polyline");
      const b = l.getBBox(),
        v = svg.viewBox.baseVal;
      return (
        b.x > 0.08 &&
        b.y > 0.08 &&
        b.x + b.width < v.width - 0.08 &&
        b.y + b.height < v.height - 0.08
      );
    }),
  );
  await snap("linkRoute");
  const match = async (a, b) => {
    await click(cell(a));
    await click(cell(b));
    await p.waitForSelector(cell(a), { state: "hidden" });
  };
  await match(0, 5);
  await p.reload();
  await resume();
  assert.match(await text("#left"), /5 对/);
  for (const [a, b] of [
    [2, 3],
    [1, 4],
    [6, 7],
    [8, 9],
  ])
    await match(a, b);
  await click(cell(10));
  await click(cell(11));
  await p.waitForSelector("dialog[open]");
  assert.match(await text("dialog p"), /不计纪录/);
  assert.equal(await state(), null);
  assert.equal(await state("classic", "best"), null);
  assert.equal((await state("classic", "stats")).rounds, 1);
  await resume();
  assert.equal(await text("#badge"), "独立挑战");
  // The last two pairs form a diagonal deadlock after removing 0 and 1.
  const last = Array(36).fill(0);
  last[0] = last[1] = 3;
  last[14] = last[21] = 1;
  last[15] = last[20] = 2;
  await save("linkup", { cells: last, ms: 3000, assisted: false });
  await p.reload();
  await resume();
  await match(0, 1);
  assert.match(await text("#tip"), /重排/);
  await match(14, 15);
  await click(cell(20));
  await click(cell(21));
  await p.waitForSelector("dialog[open]");
  assert.equal((await state("classic", "stats")).rounds, 2);
  assert.ok(await state("classic", "best"));
  assert.equal(await text("#best"), await text("#score"));
  await click("dialog button:last-child");
  await p.waitForSelector('#runs a[href*="linkup/?mode=medium"]');
  await click('#runs a[href*="linkup/?mode=medium"]');
  await resume();
  assert.equal(await p.locator(".tiles button").count(), 48);
};
