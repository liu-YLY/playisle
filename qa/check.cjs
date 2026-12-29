const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const errors = [];
  try {
    for (const width of [1280, 390, 320]) {
      let mobile = width < 700;
      let p = await b.newPage({
        viewport: { width, height: mobile ? 844 : 850 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      p.setDefaultTimeout(3000);
      const url = "http://127.0.0.1:4173/",
        go = (path = "") => p.goto(url + path),
        click = async (s) => p.locator(s)[mobile ? "tap" : "click"](),
        snap = async (n) => {
          assert.equal(
            await p.evaluate(() => document.body.scrollWidth),
            width,
          );
          await p.screenshot({
            path: __dirname + "/" + n + width + ".png",
            fullPage: true,
          });
        };
      const text = (s) => p.locator(s).innerText();
      const save = (id, data) =>
        p.evaluate(
          ([id, data]) =>
            localStorage.setItem(
              "arcade:v1:" + id + ":classic:run",
              JSON.stringify(data),
            ),
          [id, data],
        );
      await go();
      await snap("home");
      await click(".purple");
      await p.waitForSelector(".occupied");
      await snap("cat");
      await click("#board button:enabled >> nth=0");
      await p.waitForTimeout(260);
      assert.equal(await text("#score"), "1");
      await p.reload();
      await click("dialog button:first-child");
      await click("#undo");
      assert.equal(await text("#score"), "0");
      await click("#pause");
      await click("dialog button:first-child");
      await click("#restart");
      await click("dialog button:first-child");
      await click("#full");
      await p.waitForFunction(
        () => document.querySelector("#full").textContent === "退出全屏",
      );
      await click("#full");
      await p.waitForFunction(
        () => document.querySelector("#full").textContent === "全屏",
      );
      await click("#help");
      await click("dialog button:first-child");
      await save("catch-cat", {
        current: { cat: 60, walls: [49, 50, 61, 71, 72], steps: 2 },
      });
      await p.reload();
      await click("dialog button:first-child");
      await click("#board button:nth-child(60)");
      await p.waitForSelector("dialog[open]");
      assert.match(await text("dialog h2"), /围住/);
      await click("dialog button:first-child");
      await save("catch-cat", { current: { cat: 16, walls: [6], steps: 2 } });
      await p.reload();
      await click("dialog button:first-child");
      await click("#board button:nth-child(31)");
      await p.waitForSelector("dialog[open]");
      assert.match(await text("dialog h2"), /溜走/);
      await click("dialog button:last-child");
      await click(".yellow");
      await p.waitForSelector(".tile");
      await save("2048", {
        cells: [2, 2, 2, 2, 8, 4, 16, 32, 0, 8, 32, 64, 0, 0, 2, 4],
        score: 100,
        continued: false,
      });
      await p.reload();
      await click("dialog button:first-child");
      await snap("numbers");
      if (mobile) {
        const c = await p.context().newCDPSession(p),
          rect = await p.locator("#board").boundingBox(),
          x = rect.x + 200,
          y = rect.y + 100;
        for (const [type, touchPoints] of [
          ["touchStart", [{ x, y }]],
          ["touchMove", [{ x: x - 100, y }]],
          ["touchEnd", []],
        ])
          await c.send("Input.dispatchTouchEvent", { type, touchPoints });
      } else await p.keyboard.press("ArrowLeft");
      assert.equal(await text("#score"), "108");
      await p.reload();
      await click("dialog button:first-child");
      assert.equal(await text("#score"), "108");
      await save("2048", {
        cells: [1024, 1024, ...Array(14).fill(0)],
        score: 0,
        continued: false,
      });
      await p.reload();
      await click("dialog button:first-child");
      await p.keyboard.press("ArrowLeft");
      assert.match(await text("dialog h2"), /合出/);
      await click("dialog button:first-child");
      await save("2048", {
        cells: [2, 4, 8, 16, 8, 16, 32, 64, 16, 32, 64, 128, 32, 64, 128, 128],
        score: 0,
        continued: false,
      });
      await p.reload();
      await click("dialog button:first-child");
      await p.keyboard.press("ArrowLeft");
      await p.waitForSelector("dialog[open]");
      assert.match(await text("dialog h2"), /空位/);
      await click("dialog button:last-child");
      await click("#theme");
      await click("#sound");
      await click(".dice");
      await p.waitForSelector("#board");
      assert.equal(await text("#sound"), "音效关");
      assert.equal(await text("#theme"), "☀ 浅色");
      await go("credits/");
      await p.waitForSelector("article");
      console.log("passed", width);
      await p.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
