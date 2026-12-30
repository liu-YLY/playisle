const assert = require("node:assert/strict");
module.exports = async ({ p, url }) => {
  const tab = await p.context().browser().newPage();
  try {
    await tab.goto(url);
    const save = (key, data) =>
      tab.evaluate(
        ([k, v]) =>
          localStorage.setItem("arcade:v1:" + k + ":run", JSON.stringify(v)),
        [key, data],
      );
    const open = async (path) => {
      await tab.goto(url + "play/" + path);
      await tab.click("dialog button:first-child");
    };
    // Some browsers round the first saved action to zero milliseconds.
    const { fresh, puzzle } = await import("../../src/games/sudoku/rules.ts");
    const s = fresh(123);
    const i = puzzle("easy", 123).clues.indexOf(0);
    s.values[i] = 2;
    s.history.push([i, 0, 0]);
    await save("sudoku:easy", s);
    await open("sudoku/?mode=easy");
    await tab.waitForFunction(
      () => document.querySelector("#score").textContent !== "00:00",
      null,
      { timeout: 2500 },
    );
    const { deal } = await import("../../src/games/memory/rules.ts");
    await save("memory:classic", deal());
    await open("memory/?mode=classic");
    await tab.waitForFunction(
      () => document.querySelector("#time").textContent !== "00:00",
      null,
      { timeout: 3000 },
    );
    const { bank, fresh: picture } =
      await import("../../src/games/nonogram/rules.ts");
    const run = picture(bank.classic[0], 0);
    run.history.push(run.cells);
    run.cells = "2" + run.cells.slice(1);
    await save("nonogram:classic", run);
    await open("nonogram/?mode=classic");
    await tab.selectOption("#puzzle", { index: 1 });
    assert.match(await tab.innerText("dialog h2"), /切换题目/);
    await tab.goto(url + "play/fifteen/");
    for (const key of ["ArrowLeft", "ArrowRight"])
      await tab.keyboard.press("Control+" + key);
    assert.equal(await tab.innerText("#score"), "0");
    await tab.goto(url + "play/sokoban/");
    const board = tab.locator("#board");
    const rect = await board.boundingBox();
    await tab.mouse.move(rect.x + 100, rect.y + 100);
    await tab.mouse.down({ button: "right" });
    await tab.mouse.move(rect.x + 100, rect.y + 150);
    await tab.mouse.up({ button: "right" });
    assert.equal(await tab.innerText("#score"), "0");
    for (const other of [false, true]) {
      await tab.mouse.move(rect.x + 100, rect.y + 100);
      await tab.mouse.down();
      await board.evaluate(
        (el, other) =>
          el.dispatchEvent(
            new PointerEvent("pointercancel", { pointerId: other ? 2 : 1 }),
          ),
        other,
      );
      await tab.mouse.move(rect.x + 100, rect.y + 150);
      await tab.mouse.up();
      assert.equal(await tab.innerText("#score"), other ? "1" : "0");
    }
    await save("2048:classic", {
      cells: [2, 4, 8, 16, 8, 16, 32, 64, 16, 32, 64, 128, 32, 64, 1024, 1024],
      score: 0,
      continued: false,
    });
    await open("2048/");
    await tab.keyboard.press("ArrowLeft");
    assert.match(await tab.innerText("dialog h2"), /2048/);
    assert.equal(
      await tab.evaluate(() =>
        localStorage.getItem("arcade:v1:2048:classic:run"),
      ),
      null,
    );
    // Advance through midnight with no real user saves.
    await tab.clock.install({ time: new Date(2026, 5, 1, 23, 59, 30) });
    await tab.goto(url + "play/linkup/?mode=daily");
    await tab.click("#hint");
    await tab.clock.fastForward(31000);
    await tab.waitForSelector(".bonus:has-text('20260602')", { timeout: 3500 });
    assert.equal(await tab.locator("dialog[open]").count(), 0);
  } finally {
    await tab.close();
  }
};
