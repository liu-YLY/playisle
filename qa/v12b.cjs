const assert = require("node:assert/strict");
const { passes, draw } = require("../tests/fixtures/reversi.json");
module.exports = async ({ p, click, text, snap, url, resume }) => {
  const cell = (n) => "#board button:nth-child(" + (n + 1) + ")";
  const state = (mode, kind = "run") =>
    p.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)),
      "arcade:v1:reversi:" + mode + ":" + kind,
    );
  const setup = async (mode, moves) => {
    await p.evaluate(
      ([mode, moves]) =>
        localStorage.setItem(
          "arcade:v1:reversi:" + mode + ":run",
          JSON.stringify({ moves }),
        ),
      [mode, moves],
    );
    await p.goto(url + "play/reversi/?mode=" + mode);
    await resume();
  };
  await p.goto(url);
  await click(".wall .seafoam a");
  await p.waitForSelector(".reversi");
  assert.equal(await p.locator("#board .legal").count(), 4);
  assert.equal(await p.locator(".modeBar option").count(), 8);
  await click("#hints");
  assert.equal(await p.locator("#board .legal").count(), 0);
  await click("#hints");
  await p.selectOption(".modeBar select", "expert");
  await p.waitForURL("**/?mode=expert");
  await click(cell(19));
  await click("#undo");
  await p.waitForTimeout(650);
  assert.equal(await text("#score"), "0");
  assert.equal(await state("expert"), null);
  await click(cell(26));
  await click("#pause");
  await p.waitForTimeout(650);
  assert.deepEqual((await state("expert")).moves, [26]);
  await resume();
  await p.waitForSelector('#board[data-turn="1"] .last');
  assert.equal(await text("#score"), "2");
  await snap("reversi");
  await click("#undo");
  await click(cell(19));
  await click('.modeBar a[href="?mode=local"]');
  await p.waitForURL("**/?mode=local");
  await click(cell(19));
  await click(cell(18));
  await p.reload();
  await resume();
  assert.equal(await text("#score"), "2");
  await click("#undo");
  assert.match(await text("#tip"), /白方/);
  assert.deepEqual((await state("expert")).moves, [19]);
  await setup("local", draw.slice(0, -1));
  await click(cell(draw.at(-1)));
  assert.match(await text("dialog h2"), /平局/);
  assert.equal((await state("local", "results")).draw, 1);
  await setup("classic", passes.slice(0, 56));
  await click(cell(56));
  assert.match(await text("#tip"), /白方无棋可下/);
  await p.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished)),
  );
  await snap("reversiPass");
  await click(cell(46));
  await p.waitForSelector("dialog[open]");
  assert.match(await text("dialog h2"), /你赢/);
  assert.equal(await state("classic"), null);
  assert.equal((await state("classic", "results")).win, 1);
  await click("dialog button:last-child");
  await p.waitForSelector("#runs");
  assert.equal(await p.locator('#runs a[href*="reversi"]').count(), 1);
  await click('#runs a[href$="reversi/?mode=expert"]');
  await resume();
  await p.waitForSelector('#board[data-turn="1"] .last');
  assert.equal(await text("#score"), "2");
};
