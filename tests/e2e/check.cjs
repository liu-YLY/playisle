const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const errors = [];
  const url = process.env.PLAYISLE_URL || "http://127.0.0.1:4173/";
  try {
    const { registeredGames } =
      await import("../../src/games/registry.generated.ts");
    const { configuredGames } =
      await import("../../scripts/game-selection.mjs");
    const selected = configuredGames(registeredGames);
    if (selected.length !== registeredGames.length) {
      await require("./configured.cjs")({
        browser: b,
        url,
        selected,
        registeredGames,
      });
      return;
    }
    await require("./mobile-layout.cjs")({ browser: b, url });
    for (const width of [1280, 390, 320]) {
      let mobile = width < 700;
      const context = await b.newContext({
        viewport: { width, height: mobile ? 844 : 850 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      const p = await context.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      p.setDefaultTimeout(3000);
      const go = (path = "") => p.goto(url + path),
        click = async (s) => p.locator(s)[mobile ? "tap" : "click"](),
        snap = async (n) => {
          assert.equal(
            await p.evaluate(() => document.documentElement.scrollWidth),
            await p.evaluate(() => document.documentElement.clientWidth),
          );
          await p.screenshot({
            path: __dirname + "/../../qa/" + n + width + ".png",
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
      const base = new URL(url);
      p.on("request", (request) => {
        const asset = new URL(request.url());
        if (
          asset.origin === base.origin &&
          !asset.pathname.startsWith(base.pathname)
        )
          errors.push("Outside site: " + asset.pathname);
      });
      await go();
      await p.waitForSelector(".wall a");
      const links = await p
        .locator(".wall a")
        .evaluateAll((items) => items.map((a) => a.href));
      assert.equal(new Set(links).size, selected.length);
      for (const link of links) assert(link.startsWith(url + "play/"));
      assert.equal(
        await p.locator(".logo").getAttribute("href"),
        base.pathname,
      );
      assert.equal(
        await p.locator("footer a").last().getAttribute("href"),
        base.pathname + "credits/",
      );

      await snap("home");
      assert.equal(await p.locator(".wall a").count(), selected.length);
      const resume = () => click("dialog button:first-child");
      await require("./gomoku-sudoku.cjs")({
        p,
        click,
        text,
        snap,
        url,
        resume,
      });
      await require("./memory-breakout-connect-four.cjs")({
        p,
        click,
        text,
        snap,
        save,
        resume,
        mobile,
      });
      await click(".wall .mint a");
      await p.waitForSelector("#start");
      await snap("snake");
      await click("#start");
      if (mobile) {
        const c = await p.context().newCDPSession(p);
        const { x, y } = await p.locator("canvas").boundingBox();
        for (const [type, touchPoints] of [
          ["touchStart", [{ x: x + 100, y: y + 150 }]],
          ["touchMove", [{ x: x + 100, y: y + 70 }]],
          ["touchEnd", []],
        ])
          await c.send("Input.dispatchTouchEvent", { type, touchPoints });
      } else await p.keyboard.press("ArrowUp");
      await p.waitForTimeout(2150);
      await click("#pause");
      const run = (slug) =>
        p.evaluate(
          (id) =>
            JSON.parse(
              localStorage.getItem("arcade:v1:" + id + ":classic:run"),
            ),
          slug,
        );
      const snake = await run("snake");
      assert.equal(snake.dir, "Up");
      assert(snake.body[0] < 208);
      await p.waitForTimeout(250);
      assert.deepEqual(await run("snake"), snake);
      await p.reload();
      await resume();
      await p.waitForSelector("#count:visible");
      await click("#restart");
      await resume();
      await p.waitForSelector("#start:visible");
      await click(".homeLink");
      await click(".wall .blue a");
      await p.waitForSelector(".mineGrid");
      await snap("mines");
      const first = ".mineGrid button:first-child";
      if (mobile) {
        const c = await p.context().newCDPSession(p);
        const { x, y } = await p.locator(first).boundingBox();
        await c.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x: x + 10, y: y + 10 }],
        });
        await p.waitForTimeout(610);
        await c.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } else await p.locator(first).click({ button: "right" });
      assert.equal(await text("#left"), "余雷 9");
      assert.equal((await run("minesweeper")).mines.length, 0);
      await click("#flag");
      await click(first);
      await click("#flag");
      await click(first);
      assert.equal((await run("minesweeper")).open[0], true);
      await p.selectOption(".modeBar select", "medium");
      await p.waitForSelector(".mineGrid button:nth-child(256)");
      await snap("medium");
      await p.selectOption(".modeBar select", "classic");
      await resume();
      await p.waitForTimeout(1150);
      await click("#pause");
      const frozen = await text("#score");
      assert.notEqual(frozen, "00:00");
      await p.waitForTimeout(1050);
      assert.equal(await text("#score"), frozen);
      await resume();
      const mine = (await run("minesweeper")).mines[0];
      await click(".mineGrid button:nth-child(" + (mine + 1) + ")");
      assert.match(await text("dialog h2"), /地雷/);
      assert.ok((await text("dialog p")).endsWith(await text("#score")));
      await click("dialog button:last-child");
      await click(".wall .coral a");
      await p.waitForSelector(".fifteen");
      await snap("fifteen");
      await save("fifteen", {
        tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0, 13, 14, 15],
        steps: 8,
        ms: 1000,
      });
      await p.reload();
      await resume();
      await click("#board button:nth-child(10)");
      assert.equal(await text("#score"), "8");
      await click("#board button:nth-child(15)");
      assert.match(await text("dialog h2"), /归位/);
      assert.equal(await text("#best"), "9");
      assert.match(await text(".gameLabel"), /新纪录/);
      assert.equal(await run("fifteen"), null);
      await click("dialog button:last-child");

      await click(".wall .purple a");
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
      await click(".wall .yellow a");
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
      assert(p.url().startsWith(url + "play/"));
      if (await p.locator("dialog").isVisible())
        await click("dialog button:first-child");
      await click(".homeLink");
      await p.waitForSelector("footer a");
      assert.equal(p.url(), url);
      await require("./profile.cjs")({ p, url, width, click, text, snap });
      await require("./sokoban-bubbles.cjs")({
        p,
        click,
        text,
        snap,
        url,
        resume,
        save,
      });
      await go();
      await click("footer a:last-child");

      await p.waitForSelector("article");
      assert.equal(p.url(), url + "credits/");
      const licenses = await p
        .locator('article a[href$=".txt"]')
        .evaluateAll((items) => items.map((a) => a.href));
      assert.deepEqual(licenses, [
        url + "cat-license.txt",
        url + "2048-license.txt",
      ]);
      for (const link of licenses) {
        const response = await p.request.get(link);
        assert.equal(response.status(), 200);
        assert.match(await response.text(), /Permission is hereby granted/);
      }
      await require("./library.cjs")({ p, click, text, snap, url, resume });
      await require("./reversi.cjs")({ p, click, text, snap, url, resume });
      await require("./linkup.cjs")({
        p,
        url,
        click,
        text,
        resume,
        snap,
        save,
      });
      await require("./daily.cjs")({
        p,
        click,
        text,
        snap,
        url,
        resume,
        mobile,
      });
      if (!mobile) {
        await require("./regressions.cjs")({ p, url });
        await require("./stability.cjs")({ p, url });
      }
      await require("./breakout-stages.cjs")({
        p,
        url,
        click,
        text,
        resume,
        snap,
      });
      await require("./memory.cjs")({ p, url, click, text, resume, snap });
      await require("./linkup-daily.cjs")({
        p,
        url,
        click,
        text,
        resume,
        snap,
      });
      await require("./match3.cjs")({
        p,
        url,
        click,
        text,
        snap,
        resume,
        mobile,
      });
      await require("./flight.cjs")({ p, url, click, text, resume, snap });
      await require("./interaction.cjs")({ p, url, click, text, snap, mobile });
      await require("./classics.cjs")({ p, url, click, text, snap, resume });
      await require("./board-play.cjs")({ p, url, click, text, snap, resume });
      await require("./practice.cjs")({
        p,
        url,
        click,
        text,
        snap,
        save,
        resume,
      });
      await require("./coach.cjs")({ p, url, click });
      if (!mobile)
        await require("./strong-boards.cjs")({ p, click, text, url, resume });
      await require("./gomoku-daily.cjs")({
        p,
        click,
        text,
        snap,
        url,
        resume,
      });
      await require("./story.cjs")({ p, click, text, url });
      await require("./lost-property.cjs")({ p, click, text, url, snap });
      await require("./closing-time.cjs")({ p, click, text, url, snap });
      console.log("passed", width);
      await context.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
