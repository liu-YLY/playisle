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
