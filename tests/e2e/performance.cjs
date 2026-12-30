const { chromium } = require("playwright");
const legacy = require("../fixtures/v1.json");
const { data } = require("../fixtures/v14c.json");

// Opt-in measurements. No wall-clock thresholds in CI.
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    const base = process.env.PLAYISLE_URL || "http://127.0.0.1:4173/";
    const p = await browser.newPage();
    for (const path of ["", "stats/"]) {
      await p.goto(base + path);
      console.log(
        path || "home",
        await p.evaluate(
          () =>
            performance
              .getEntriesByType("resource")
              .filter((r) => new URL(r.name).pathname.endsWith(".js")).length,
        ),
        "initial scripts",
      );
    }

    await p.evaluate(
      (run) =>
        localStorage.setItem("arcade:v1:sudoku:easy:run", JSON.stringify(run)),
      data["sudoku:easy:run"],
    );
    await p.goto(base + "play/sudoku/?mode=easy");
    await p.click("dialog button:first-child");
    console.log(
      "20 selections",
      await p.evaluate(() => {
        const observer = new MutationObserver(() => {});
        const board = document.querySelector("#board");
        observer.observe(board, {
          attributes: true,
          childList: true,
          subtree: true,
        });
        const cells = board.querySelectorAll("button");
        for (let i = 0; i < 20; i++) cells[i].click();
        const count = observer.takeRecords().length;
        observer.disconnect();
        return count;
      }),
      "board mutations",
    );
    console.log(
      "2.2 seconds",
      await p.evaluate(async () => {
        let count = 0;
        const observer = new MutationObserver(
          (records) => (count += records.length),
        );
        observer.observe(document.querySelector("#score"), { childList: true });
        await new Promise((r) => setTimeout(r, 2200));
        observer.disconnect();
        return count;
      }),
      "clock updates",
    );

    const key = "arcade:v1:snake:classic:run";
    await p.evaluate(
      ([k, v]) => localStorage.setItem(k, v),
      [key, legacy[key]],
    );
    await p.goto(base + "play/snake/");
    await p.click("dialog button:first-child");
    console.log(
      "10 pauses during countdown",
      await p.evaluate(async (key) => {
        const set = Storage.prototype.setItem;
        let count = 0;
        Storage.prototype.setItem = function (k, v) {
          if (k === key) count++;
          return set.call(this, k, v);
        };
        try {
          for (let i = 0; i < 10; i++) {
            document.querySelector("#pause").click();
            document.querySelector("dialog button").click();
            await new Promise(requestAnimationFrame);
          }
          return count;
        } finally {
          Storage.prototype.setItem = set;
        }
      }, key),
      "run writes",
    );
  } finally {
    await browser.close();
  }
})();
