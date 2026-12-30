const assert = require("node:assert/strict");
module.exports = async ({ p, url, click, text, snap, resume, mobile }) => {
  const { bank, dailyPuzzle, fresh } =
    await import("../../src/games/nonogram/rules.ts");
  const sudoku = await import("../../src/games/sudoku/rules.ts");
  const cells = ".loom button";
  const cell = (n) => cells + " >> nth=" + n;
  const state = async (mode = "classic") =>
    p.evaluate(
      (m) =>
        JSON.parse(localStorage.getItem("arcade:v1:nonogram:" + m + ":run")),
      mode,
    );
  const seed = await p.evaluate(() => {
    const d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  });
  const drag = async (a, b) => {
    const start = await p.locator(cell(a)).boundingBox(),
      end = await p.locator(cell(b)).boundingBox();
    const point = (rect) => ({
      x: rect.x + rect.width / 2,
      y: rect.y + rect.height / 2,
    });
    const from = point(start),
      to = point(end);
    if (mobile) {
      const c = await p.context().newCDPSession(p);
      for (const [type, touchPoints] of [
        ["touchStart", [from]],
        ["touchMove", [{ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }]],
        ["touchMove", [to]],
        ["touchEnd", []],
      ]) {
        // Model a deliberate drag rather than a one-frame flick.
        if (type === "touchMove") await p.waitForTimeout(80);
        if (type === "touchEnd") await p.waitForTimeout(120);
        await c.send("Input.dispatchTouchEvent", { type, touchPoints });
      }
      await c.detach();
      // Leave a separate gesture interval before the next touchscreen tap.
      await p.waitForTimeout(500);
    } else {
      await p.mouse.move(from.x, from.y);
      await p.mouse.down();
      await p.mouse.move(to.x, to.y);
      await p.mouse.up();
    }
  };
  await p.goto(url);
  await click(".wall .orchid a");
  await p.waitForSelector(cells);
  assert.equal(await p.locator(cells).count(), 25);
  await drag(0, 4);
  await p.waitForSelector("#undo:enabled");
  const drawn = await state();
  assert.equal(drawn.cells.slice(0, 5), "11111");
  assert.equal(drawn.history.length, 1);
  await click("#undo");
  // Wait for the touch-generated click to reach the UI before reading storage.
  await p.waitForSelector("#undo:disabled");
  assert.equal(await p.locator('.loom button[data-value="0"]').count(), 25);
  assert.equal((await state()).cells, "0".repeat(25));
  await click('[data-tool="2"]');
  await click(cell(0));
  await click('[data-tool="0"]');
  await click(cell(0));
  await click("#undo");
  await p.reload();
  await resume();
  assert.equal(await p.locator(cell(0)).innerText(), "×");
  await click("#pause");
  const paused = await state();
  await resume();
  await p.selectOption(".modeBar select", "hard");
  await p.waitForSelector(cell(224));
  await p.selectOption("#puzzle", "castle");
  assert.ok(
    await p
      .locator(".loom span")
      .evaluateAll((labels) =>
        labels.every(
          (el) =>
            el.scrollHeight <= el.clientHeight + 1 &&
            el.scrollWidth <= el.clientWidth + 1,
        ),
      ),
  );
  await snap("nonogram");
  await click("#zoom");
  await click('[data-tool="pan"]');
  const hint = () => p.locator(".corner").boundingBox();
  const before = await hint();
  await drag(65, 16);
  assert.ok(
    await p
      .locator("#board")
      .evaluate((b) => b.scrollLeft > 0 && b.scrollTop > 0),
  );
  assert.deepEqual(await hint(), before);
  assert.equal(await state("hard"), null);
  await snap("nonogramZoom");
  assert.equal((await state()).cells, paused.cells);
  const fill = async (game, mode, run) =>
    p.evaluate(
      ([k, v]) =>
        localStorage.setItem("arcade:v1:" + k + ":run", JSON.stringify(v)),
      [game + ":" + mode, run],
    );
  async function finishPic(mode, pic, time) {
    const run = fresh(pic, mode === "daily" ? seed : 0);
    const answer = pic.rows.join(""),
      gap = answer.indexOf("1");
    run.cells = answer.replace("1", "0");
    run.ms = time;
    await fill("nonogram", mode, run);
    await p.goto(url + "play/nonogram/?mode=" + mode);
    await resume();
    await click(cell(gap));
    await p.waitForSelector(".pixelArt");
    assert.ok((await text("dialog p")).includes(await text("#score")));
    assert.match(await text("dialog h2"), new RegExp(pic.name));
    assert.equal(await state(mode), null);
  }
  await finishPic("classic", bank.classic[0], 10000);
  await snap("nonogramSolved");
  await resume();
  assert.equal(await p.locator("#puzzle").inputValue(), bank.classic[1].id);
  await click(".homeLink");
  await click('[data-daily="nonogram"]');
  await p.waitForSelector(".loom");
  const clues = () => p.locator(".rowClue").allTextContents();
  const original = await clues();
  await click("#restart");
  await resume();
  assert.deepEqual(await clues(), original);
  await finishPic("daily", dailyPuzzle(seed), 12000);
  await click("dialog button:last-child");
  assert.equal(await text(".dailyPanel small"), "1/2");
  const first = await text('[data-daily="nonogram"] span');
  await finishPic("daily", dailyPuzzle(seed), 30000);
  await click("dialog button:last-child");
  assert.equal(await text(".dailyPanel small"), "1/2");
  assert.equal(await text('[data-daily="nonogram"] span'), first);
  const s = sudoku.fresh(seed),
    { answer, clues: given } = sudoku.puzzle("normal", seed),
    gap = given.indexOf(0);
  s.values = answer.map((v, i) => (given[i] || i === gap ? 0 : v));
  s.ms = 31000;
  await fill("sudoku", "daily", s);
  await click('[data-daily="sudoku"]');
  await resume();
  await click("#board button:nth-child(" + (gap + 1) + ")");
  await click(".digits button:nth-child(" + answer[gap] + ")");
  await click("dialog button:last-child");
  assert.equal(await text(".dailyPanel small"), "2/2");
  await snap("dailyComplete");
  const tomorrow = await p.evaluate(() => {
    const d = new Date();
    return new Date(
      d.getFullYear(),
      d.getMonth(),
      d.getDate() + 1,
      10,
    ).getTime();
  });
  await p.clock.setFixedTime(new Date(tomorrow));
  await p.reload();
  assert.equal(await text(".dailyPanel small"), "0/2");
  await click('[data-daily="nonogram"]');
  await p.waitForSelector(".loom");
  assert.notDeepEqual(await clues(), original);
};
