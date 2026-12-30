const assert = require("node:assert/strict");
module.exports = async ({ p, click, text, snap, url, resume }) => {
  const back = async () => {
    await click(".homeLink");
    await p.waitForSelector(".wall");
  };
  const dot = (i) => "#board button:nth-child(" + (i + 1) + ")";
  const mode = (m) => '.modeBar a[href="?mode=' + m + '"]';
  await click(".wall .peach a");
  await p.waitForSelector(".gomoku");
  await click(dot(112));
  await click("#undo");
  await p.waitForTimeout(600);
  assert.equal(await text("#score"), "0");
  await p.evaluate(() => {
    const b = document.querySelectorAll("#board button");
    b[112].click();
    b[113].click();
  });
  await p.waitForSelector("#board .white");
  assert.equal(await text("#score"), "2");
  await click("#undo");
  assert.equal(await text("#score"), "0");
  await click(dot(110));
  await click("#restart");
  await resume();
  await p.waitForTimeout(550);
  assert.equal(await text("#score"), "0");
  await p.selectOption(".modeBar select", "hard");
  await p.waitForURL("**/?mode=hard");
  await click(dot(112));
  await p.reload();
  await resume();
  await p.waitForSelector("#board .white");
  assert.equal(await text("#score"), "2");
  await p.selectOption(".modeBar select", "dan4");
  await p.waitForURL("**/?mode=dan4");
  await click(dot(112));
  await p.waitForSelector("#board .white", { timeout: 12000 });
  assert.equal(await text("#score"), "2");
  // Resume an official fourth-dan game with a fake black winning point.
  await p.evaluate(() =>
    localStorage.setItem(
      "arcade:v1:gomoku:dan4:run",
      JSON.stringify({
        moves: [109, 79, 110, 80, 111, 81, 113, 142, 114],
        restricted: true,
      }),
    ),
  );
  await p.reload();
  await resume();
  await p.waitForFunction(
    () => document.querySelector("#score")?.textContent === "10",
  );
  assert.equal(
    await p.locator(`${dot(78)} .white.last, ${dot(82)} .white.last`).count(),
    1,
  );
  await p.selectOption(".modeBar select", "local");
  await p.waitForURL("**/?mode=local");
  for (const i of [110, 96, 111, 112, 125, 98, 140, 80, 155, 109])
    await click(dot(i));
  await click("#order");
  await snap("gomoku");
  await click("#undo");
  assert.equal(await text("#score"), "9");
  await click(dot(109));
  await click(dot(170));
  assert.match(await text("dialog h2"), /黑方胜/);
  await click("dialog button:last-child");
  await click(".wall .lime a");
  await p.waitForSelector(".sudoku");
  const blank = "#board button:not(.given)";
  await click(blank + " >> nth=0");
  await click("#note");
  await click(".digits button:nth-child(2)");
  await click(".digits button:nth-child(5)");
  assert.equal(await p.locator(".selected i").count(), 9);
  await p.reload();
  await resume();
  assert.equal(await p.locator("#board i").count(), 9);
  await click("#undo");
  assert.equal(
    await p
      .locator("#board i")
      .allTextContents()
      .then((a) => a.join("")),
    "2",
  );
  await click("#erase");
  assert.equal(await p.locator("#board i").count(), 0);
  await click("#hint");
  assert.equal(await text("#hint"), "提示 2");
  await p.evaluate(() =>
    localStorage.setItem(
      "arcade:v1:sudoku:daily:run",
      JSON.stringify({ seed: 20201010 }),
    ),
  );
  await click(mode("daily"));
  await p.waitForURL("**/?mode=daily");
  await p.waitForSelector("#filled");
  const given = () => p.locator(".given").allTextContents();
  assert.equal(await p.locator("dialog[open]").count(), 0);
  const originals = await given();
  await click("#restart");
  await resume();
  assert.deepEqual(await given(), originals);
  await click("#hint");
  await click("#check");
  await snap("sudoku");
  await back();
  const { puzzle, fresh } = await import("../../src/games/sudoku/rules.ts");
  const run = fresh(41),
    { clues, answer } = puzzle("easy", run.seed);
  const gap = clues.indexOf(0);
  run.values = answer.map((v, i) => (clues[i] || i === gap ? 0 : v));
  run.ms = 24000;
  await p.evaluate(
    (s) => localStorage.setItem("arcade:v1:sudoku:easy:run", JSON.stringify(s)),
    run,
  );
  await p.goto(url + "play/sudoku/?mode=easy");
  await resume();
  await click(dot(gap));
  await click(".digits button:nth-child(" + answer[gap] + ")");
  assert.match(await text("dialog h2"), /数独完成/);
  assert.notEqual(await text("#best"), "—");
  await click("dialog button:last-child");
  await p.waitForSelector(".wall");
};
