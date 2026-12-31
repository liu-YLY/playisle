const assert = require("node:assert/strict");

module.exports = async ({ p, url, click }) => {
  await p.goto(url + "play/gomoku/?coach=1&mode=local");
  const strength = p.locator('select[aria-label="陪练强度"]');
  assert.equal(await strength.inputValue(), "local");
  assert.equal(await strength.locator("option").count(), 13);
  await strength.selectOption("normal");
  await p.waitForURL("**/?coach=1&mode=normal");
  await p.locator('select[aria-label="陪练强度"]').selectOption("local");
  await p.waitForURL("**/?coach=1&mode=local");
  const board = p.locator("#board button");
  const data = () =>
    p.evaluate(() =>
      Object.entries(localStorage).filter(([key]) =>
        key.startsWith("arcade:v1:"),
      ),
    );
  const before = await data();
  const candidates = p.locator("#board [data-candidate]");
  await candidates.nth(4).waitFor();
  assert.equal(await candidates.count(), 5);
  assert.match(await p.locator(".coachPanel ol").innerText(), /参考胜率/);
  if (await p.evaluate(() => matchMedia("(hover: hover)").matches)) {
    const first = candidates.first();
    const marker = await first.evaluate(
      (button) => getComputedStyle(button, "::after").content,
    );
    assert.notEqual(marker, '""');
    await first.hover();
    assert.equal(
      await first.evaluate(
        (button) => getComputedStyle(button, "::after").content,
      ),
      marker,
    );
  }

  await board.nth(112).click();
  await candidates.nth(4).waitFor();
  assert.equal(await board.nth(112).getAttribute("data-candidate"), null);
  // 已落子时切换强度先确认；取消后下拉框与局面都应保持原样
  await strength.selectOption("normal");
  await p.waitForSelector("dialog[open]");
  assert.equal(await strength.inputValue(), "local");
  await p
    .locator("dialog[open]")
    .getByRole("button", { name: "取消", exact: true })
    .click();
  await p.waitForSelector("dialog[open]", { state: "detached" });
  assert.equal(await strength.inputValue(), "local");
  assert.equal(await board.nth(112).locator(".black").count(), 1);
  await click("#pause");
  assert.equal(await candidates.count(), 0);
  await click("dialog .choices button:first-child");
  await candidates.nth(4).waitFor();
  await click("#undo");
  await candidates.nth(4).waitFor();
  assert.equal(await board.nth(112).locator(".black").count(), 0);

  for (const p of [112, 0, 113, 1, 114, 2, 115, 3, 116])
    await board.nth(p).click();
  await p.waitForSelector('dialog[data-kind="result"][open]');
  assert.equal(await p.locator("dialog h2").textContent(), "黑方胜！");
  await p
    .locator("dialog")
    .getByRole("button", { name: "复盘", exact: true })
    .click();
  const review = p.locator("dialog .reviewChoices");
  const grid = p.locator("dialog .reviewGrid i");
  const choices = review.locator("li");
  await choices.nth(4).waitFor();
  assert.equal(await choices.count(), 5);
  assert.match(
    await review.locator("[role=status]").textContent(),
    /第 9 手前 · 黑方/,
  );
  assert.match(
    await review
      .getByRole("button", { name: "L8 · 实战" })
      .locator("..")
      .textContent(),
    /落子即成五.*100%/,
  );
  assert.equal(await grid.nth(116).getAttribute("data-stone"), "0");
  assert.equal(await grid.nth(116).getAttribute("data-review-played"), "");
  await review.getByRole("button", { name: "L8 · 实战" }).click();
  assert.equal(await grid.nth(116).getAttribute("data-review-selected"), "");

  await p.getByRole("button", { name: "上一步", exact: true }).click();
  await choices.nth(4).waitFor();
  assert.match(
    await review.locator("[role=status]").textContent(),
    /第 8 手前 · 白方/,
  );
  assert.equal(await grid.nth(116).getAttribute("data-review-played"), null);
  assert.equal(await grid.nth(3).getAttribute("data-review-played"), "");

  await p.getByRole("button", { name: "末手", exact: true }).click();
  await p.waitForFunction(
    () =>
      document.querySelector(".reviewChoices [role=status]")?.textContent ===
      "当前局面没有下一手候选",
  );
  assert.equal(await choices.count(), 0);
  assert.equal(await grid.nth(116).getAttribute("data-stone"), "1");

  const analysis = "dialog .reviewCoach > button";
  const status = p.locator("dialog .reviewCoach [role=status]");
  await p.evaluate(() => {
    window.nativeReviewWorker = window.Worker;
    window.Worker = class {
      constructor() {
        throw Error("Worker unavailable");
      }
    };
  });
  await click(analysis);
  assert.equal(await status.textContent(), "暂时无法计算复盘。");
  assert.equal(await p.locator(analysis).isEnabled(), true);
  await p.evaluate(() => {
    window.Worker = class {
      postMessage() {}
      terminate() {
        window.reviewStopped = true;
      }
    };
  });
  await click(analysis);
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    try {
      document.dispatchEvent(new Event("visibilitychange"));
    } finally {
      delete document.hidden;
    }
  });
  assert.equal(await p.evaluate(() => window.reviewStopped), true);
  assert.equal(await status.textContent(), "已暂停复盘分析，可重新运行。");
  await p.evaluate(() => {
    window.Worker = window.nativeReviewWorker;
    delete window.nativeReviewWorker;
    delete window.reviewStopped;
  });
  await click("dialog .reviewCoach > button");
  await p.locator("dialog .reviewCoach canvas").waitFor();
  assert.match(
    await p.locator("dialog .reviewCoach").innerText(),
    /黑方参考胜率/,
  );
  assert.deepEqual(await data(), before);

  // Review lets the White player step directly between personal turns.
  await p.goto(url + "play/gomoku/?coach=1&mode=normal&second=1");
  await board.nth(111).click();
  await p.waitForFunction(
    () => document.querySelector("#score").textContent === "3",
  );
  await p.locator("#board button:enabled").nth(89).click();
  await click("#review");
  await choices.nth(4).waitFor();
  assert.equal(await p.locator("#ply").inputValue(), "3");
  assert.match(
    await review.locator("[role=status]").textContent(),
    /第 4 手前 · 你执白/,
  );
  await review.getByRole("button", { name: "我的上一手" }).click();
  await choices.nth(4).waitFor();
  assert.equal(await p.locator("#ply").inputValue(), "1");
  assert.equal(await grid.nth(111).getAttribute("data-review-played"), "");
  await review.getByRole("button", { name: "我的下一手" }).click();
  await choices.nth(4).waitFor();
  assert.equal(await p.locator("#ply").inputValue(), "3");
  assert.deepEqual(await data(), before);

  await p.goto(url + "play/gomoku/?coach=1&mode=first");
  await p.locator("#board [data-candidate]").nth(4).waitFor();
  await p.locator("#board button").nth(112).click();
  await p.waitForSelector("#board .white");
  await p.waitForFunction(() =>
    document
      .querySelector(".coachPanel")
      ?.innerText.includes("按当前陪练强度（一级）引擎推荐"),
  );
  assert.match(
    await p.locator(".coachPanel [role=status]").textContent(),
    /第一推荐按当前陪练强度引擎计算/,
  );

  await p.goto(url + "play/gomoku/?coach=1&mode=dan6");
  await click("#restricted");
  await click("#second");
  await board.nth(111).click();
  const confirm = p.locator("dialog[open]");
  await strength.selectOption("dan5");
  await confirm.getByRole("button", { name: "取消", exact: true }).click();
  assert.equal(await strength.inputValue(), "dan6");
  assert.equal(await p.getAttribute("#second", "aria-pressed"), "true");
  assert.equal(await p.getAttribute("#restricted", "aria-pressed"), "true");
  assert.equal(await board.nth(111).locator(".white").count(), 1);
  await strength.selectOption("dan5");
  await confirm.getByRole("button", { name: "切换", exact: true }).click();
  await p.waitForURL((u) => u.searchParams.get("mode") === "dan5");
  assert.equal(await strength.inputValue(), "dan5");
  assert.equal(await p.getAttribute("#second", "aria-pressed"), "true");
  assert.equal(await p.getAttribute("#restricted", "aria-pressed"), "true");
  await board.nth(112).locator(".black").waitFor();
  assert.equal(await p.locator("#score").textContent(), "1");
  assert.equal(await board.nth(111).locator(".white").count(), 0);

  await strength.selectOption("local");
  await confirm.getByRole("button", { name: "切换", exact: true }).click();
  await p.waitForURL((u) => u.searchParams.get("mode") === "local");
  assert.equal(await p.locator("#second").count(), 0);
  assert.equal(await p.getAttribute("#restricted", "aria-pressed"), "true");
  await strength.selectOption("dan5");
  await p.waitForURL((u) => u.searchParams.get("mode") === "dan5");
  assert.equal(await p.getAttribute("#second", "aria-pressed"), "true");
  assert.equal(await p.getAttribute("#restricted", "aria-pressed"), "true");
  assert.deepEqual(await data(), before);

  // 模拟高强度推荐 worker 无响应：超时后回退三级策略推荐
  await p.evaluate(() => sessionStorage.setItem("test-hang-coach", "1"));
  await p.addInitScript(() => {
    if (sessionStorage.getItem("test-hang-coach") !== "1") return;
    sessionStorage.removeItem("test-hang-coach");
    const Real = window.Worker;
    let hung = false;
    window.Worker = function (url, options) {
      if (!hung && String(url).includes("coach.worker")) {
        hung = true;
        return { postMessage() {}, terminate() {} };
      }
      return new Real(url, options);
    };
  });
  await p.goto(url + "play/gomoku/?coach=1&mode=dan4");
  await p.waitForFunction(
    () =>
      document
        .querySelector(".coachPanel [role=status]")
        ?.textContent?.includes("高强度推荐超时，已按三级策略给出第一推荐"),
    null,
    { timeout: 8000 },
  );
  assert.match(
    await p.locator(".coachPanel ol").innerText(),
    /参考胜率|局势分/,
  );

  for (const [id, expected, at] of [
    ["connect-four", 5, 3],
    ["reversi", 4, 19],
  ]) {
    await p.goto(url + "play/" + id + "/?coach=1&mode=local");
    await candidates.nth(expected - 1).waitFor();
    assert.equal(await candidates.count(), expected);
    await board.nth(at).click();
    assert.equal(await p.locator("#score").textContent(), "1");
    await click("#undo");
    await candidates.nth(expected - 1).waitFor();
    assert.equal(await p.locator("#score").textContent(), "0");
    assert.deepEqual(await data(), before);
  }
  await p.goto(url + "play/reversi/?coach=1&mode=classic");
  await candidates.nth(3).waitFor();
  await p.evaluate(() => {
    window.Worker = class {
      constructor() {
        throw Error("Worker unavailable");
      }
    };
  });
  await board.nth(19).click();
  await p.waitForFunction(
    () => Number(document.querySelector("#score").textContent) >= 2,
  );
  assert.equal(
    (await p.locator("#board:not([data-turn='-1']) .legal").count()) > 0,
    true,
  );
  assert.deepEqual(await data(), before);
};
