const assert = require("node:assert/strict");
module.exports = async function ({ p, click, text, snap, url, resume, save }) {
  await p.goto(url);
  await click('.wall a[href$="/play/sokoban/"]');
  await p.waitForSelector(".pad button");
  await snap("sokoban");
  await click('[aria-label="左"]');
  assert.equal(await text("#score"), "1");
  await p.reload();
  await resume();
  await click("#undo");
  assert.equal(await text("#score"), "0");
  await click('[aria-label="右"]');
  assert.match(await text("dialog h2"), /完成/);
  assert.equal(await text("#best"), "1");
  await resume();
  assert.equal(await p.locator("select").inputValue(), "1");
  await p.locator("select").selectOption("29");
  await snap("warehouse");
  await click(".homeLink");
  await p.waitForSelector(".wall");
  assert.equal(await p.locator('#runs a[href*="sokoban"]').count(), 0);
  await click(".wall .sky a");
  await p.waitForSelector("canvas");
  await snap("bubbles");
  await click("canvas");
  const shots = () =>
    JSON.parse(localStorage.getItem("arcade:v1:bubbles:classic:run"))?.shots;
  await p.waitForFunction(shots);
  assert.equal(await p.evaluate(shots), 1);
  await p.reload();
  await resume();
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("Space");
  await p.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("arcade:v1:bubbles:classic:run"))
        ?.shots === 2,
  );
  const grid = Array(10).fill(0);
  grid[4] = grid[5] = 1;
  await save("bubbles", {
    grid,
    offset: 0,
    current: 1,
    next: 1,
    score: 0,
    shots: 2,
    combo: 0,
  });
  await p.reload();
  await resume();
  await click("canvas");
  await p.waitForSelector("dialog[open]");
  assert.match(await text("dialog h2"), /清空/);
  assert.equal(await text("#score"), "30");
};
