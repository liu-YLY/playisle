const assert = require("node:assert/strict");
const { classic, medium } = require("../../src/games/nonogram/puzzles.json");
module.exports = async ({ p, url }) => {
  const other = await p.context().newPage();
  other.setDefaultTimeout(4000);
  try {
    const run = () =>
      p.evaluate(() =>
        JSON.parse(localStorage.getItem("arcade:v1:sudoku:easy:run")),
      );
    const sudoku = url + "play/sudoku/?mode=easy";
    await p.goto(sudoku);
    await p.focus(".modeBar select");
    await p.keyboard.press("3");
    assert.equal(await run(), null);
    await p.click(".digits button:first-child");
    await p.click("#pause");
    await other.goto(sudoku);
    await other.click("dialog button:first-child");
    await other.click("#erase");
    await other.click("#pause");
    const latest = await run();
    assert.equal(latest.history.length, 2);
    await p.goto(url + "play/connect-four/");
    assert.deepEqual(
      await run(),
      latest,
      "leaving an older tab must not roll back another tab's work",
    );
    await p.focus("select");
    await p.keyboard.press("2");
    assert.equal(await p.innerText("#score"), "0");

    // Open both sizes before either is solved, so both start with the same records.
    const setup = async (tab, mode, pic) => {
      const { fresh } = await import("../../src/games/nonogram/rules.ts");
      const saved = fresh(pic, 0);
      const answer = pic.rows.join("");
      saved.cells = answer.replace("1", "0");
      saved.ms = 17000;
      await tab.evaluate(
        ([k, v]) => localStorage.setItem(k, JSON.stringify(v)),
        ["arcade:v1:nonogram:" + mode + ":run", saved],
      );
      await tab.goto(url + "play/nonogram/?mode=" + mode);
      await tab.click("dialog button:first-child");
      return tab.locator(".loom button").nth(answer.indexOf("1"));
    };
    const last = await setup(p, "classic", classic[1]);
    const next = await setup(other, "medium", medium[0]);
    const rect = await last.boundingBox();
    await p.mouse.move(rect.x + 5, rect.y + 5);
    await p.mouse.down();
    await p.evaluate(() => document.querySelector("#pause").click());
    await p.mouse.up();
    assert.match(await p.innerText("dialog h2"), /织出了/);
    await next.click();
    await other.waitForSelector(".pixelArt");
    const records = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("arcade:v1:nonogram:classic:records")),
    );
    assert.ok(records[classic[1].id] && records[medium[0].id]);
    await p.click("dialog button:first-child");
    assert.equal(await p.inputValue("#puzzle"), classic[2].id);
  } finally {
    await other.close();
  }
};
