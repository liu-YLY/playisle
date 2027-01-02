const assert = require("node:assert/strict");

const controls = {
  breakout: ["canvas", "#serve"],
  bubbles: ["canvas", "#guide"],
  "connect-four": [".gameActions"],
  fifteen: [".gameActions"],
  flight: ["canvas", "#fly"],
  gomoku: ["#tip", ".gameActions"],
  linkup: ["#hint"],
  minesweeper: ["#flag"],
  nonogram: ["#zoom", ".gameActions"],
  reversi: ["#tip", ".gameActions"],
  snake: ["#start", ".pad"],
  sokoban: [".pad", "#undoPush"],
  sudoku: [".digits", ".gameActions"],
};
const screenshotGames = [
  "breakout",
  "bubbles",
  "flight",
  "gomoku",
  "memory",
  "nonogram",
  "reversi",
  "sudoku",
  "three-days-ashore",
];
const variants = [
  "breakout/?mode=stages",
  "breakout/?mode=stages&train=1",
  "flight/?train=1",
  "gomoku/?mode=daily",
  "gomoku/?mode=daily-hard",
  "gomoku/?mode=local",
  "linkup/?mode=medium",
  "linkup/?mode=daily",
  "memory/?mode=challenge",
  "nonogram/?mode=hard",
  "reversi/?puzzle=1",
  "sudoku/?mode=daily",
];

async function firstScreen(p, selectors, { scrollableStory = false } = {}) {
  const viewport = await p.evaluate(() => ({
    width: window.visualViewport.width,
    height: window.visualViewport.height,
    scroll: window.scrollY,
    documentWidth: document.documentElement.scrollWidth,
  }));
  const pageName = `${p.url()} ${viewport.width}×${viewport.height}`;
  assert.equal(viewport.scroll, 0, pageName);
  assert(viewport.documentWidth <= viewport.width, `${pageName} 横向溢出`);
  for (const selector of selectors) {
    const box = await p.locator(selector).boundingBox();
    // 文字故事的正文与选项可以纵向滚动，首屏只要求顶部标题可见且不横向溢出。
    const mayScroll =
      scrollableStory && (selector === "#board" || selector === "#board h2");
    assert(
      box &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= viewport.width &&
        (mayScroll
          ? box.y < viewport.height
          : box.y + box.height <= viewport.height),
      `${pageName} ${selector} ${JSON.stringify(box)}`,
    );
  }
}

async function touchAndResume(p, url) {
  const visit = (game) => p.goto(url + "play/" + game);
  const tap = (selector) => p.locator(selector).tap();
  const boardCells = p.locator("#board button");
  const resume = () => tap("dialog button:first-child");

  await visit("gomoku/?mode=local");
  await boardCells.nth(112).tap();
  await boardCells.nth(113).tap();
  assert.equal(await boardCells.nth(112).locator(".black").count(), 1);
  assert.equal(await boardCells.nth(113).locator(".white").count(), 1);
  await tap(".compactPause");
  assert.equal(await p.locator("dialog h2").innerText(), "已暂停");
  await resume();
  await p.reload();
  assert.match(await p.locator("dialog h2").innerText(), /继续上次/);
  await resume();
  await firstScreen(p, ["#board", "#tip", "#undo", ".compactPause"]);
  assert.equal(await boardCells.nth(113).locator(".white").count(), 1);
  await tap("#undo");
  assert.equal(await boardCells.nth(113).locator(".white").count(), 0);

  await tap(".compactPause");
  await tap("#focusPlay");
  await resume();
  await firstScreen(p, ["#board", "#undo", ".compactPause"]);
  assert.equal(await p.locator(".gameModes").isVisible(), false);
  assert.equal(await boardCells.nth(112).locator(".black").count(), 1);
  await tap(".compactPause");
  await tap("#focusPlay");
  await resume();
  assert.equal(await p.locator(".gameModes").isVisible(), true);

  await visit("linkup/?mode=daily");
  const lastTile = p.locator(".tiles button").last();
  await lastTile.tap();
  assert.equal(await lastTile.getAttribute("aria-pressed"), "true");
  await firstScreen(p, ["#board", "#hint", ".compactPause"]);

  await visit("sudoku/");
  await p.locator("#board button:not(.given)").first().tap();
  await tap(".digits button:first-child");
  assert.equal(await p.locator("#board .selected").innerText(), "1");
  await tap("#undo");
  assert.equal(await p.locator("#board .selected").innerText(), "");
  await firstScreen(p, ["#board", ".digits", ".gameActions"]);

  await visit("nonogram/?mode=hard");
  await tap('[data-tool="2"]');
  await boardCells.first().tap();
  assert.equal(await boardCells.first().getAttribute("data-value"), "2");
  await tap("#undo");
  assert.equal(await boardCells.first().getAttribute("data-value"), "0");
  await tap("#zoom");
  await p.waitForSelector("#board.zoomed");
  await tap('[data-tool="pan"]');
  await p.waitForSelector("#board.panning");
  await firstScreen(p, ["#board", "#zoom", ".gameActions"]);
  const { x, y } = await p.locator("#board").boundingBox();
  const touch = await p.context().newCDPSession(p);
  for (const [type, touchPoints] of [
    ["touchStart", [{ x: x + 175, y: y + 175 }]],
    ["touchMove", [{ x: x + 100, y: y + 100 }]],
    ["touchEnd", []],
  ])
    await touch.send("Input.dispatchTouchEvent", { type, touchPoints });
  assert((await p.locator("#board").evaluate((board) => board.scrollLeft)) > 0);
  await firstScreen(p, ["#board", "#zoom", ".gameActions"]);

  await visit("flight/");
  await tap("#fly");
  await tap(".compactPause");
  assert.equal(await p.locator("dialog h2").innerText(), "已暂停");
  await resume();
  await p.waitForSelector("#count:visible");
  await firstScreen(p, ["canvas", ".compactPause"]);
}

module.exports = async ({ browser, url }) => {
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    try {
      const p = await context.newPage();
      p.setDefaultTimeout(3000);
      await p.goto(url);
      await p.waitForSelector(".wall a");
      const paths = await p
        .locator(".wall a")
        .evaluateAll((links) => links.map((a) => a.href));
      for (const path of [
        ...paths,
        ...variants.map((game) => url + "play/" + game),
      ]) {
        const id = new URL(path).pathname.split("/").at(-2);
        await p.goto(path);
        const pause = (await p.locator(".compactPause:visible").count())
          ? ".compactPause"
          : "#pause";
        const story = (await p.locator(".story-scene").count()) > 0;
        await firstScreen(
          p,
          story
            ? ["#board", "#board h2", pause]
            : ["#board", pause, ...(controls[id] ?? [])],
          { scrollableStory: story },
        );
        if (
          width === 320 &&
          !new URL(path).search &&
          screenshotGames.includes(id)
        )
          await p.screenshot({ path: `${__dirname}/../../qa/short-${id}.png` });
      }
      if (width === 320) await touchAndResume(p, url);
      console.log(`passed mobile layout ${width}×${height}`);
    } finally {
      await context.close();
    }
  }
};
