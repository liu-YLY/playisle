const assert = require("node:assert/strict");

module.exports = async ({ p, click, text, url, snap }) => {
  const pageUrl = url + "preview/lost-property/";
  await p.goto(pageUrl);
  await p.waitForSelector(".story-scene h2");
  const title = () => text(".story-scene h2");
  const act = (id) => click(`[data-decision="${id}"]`);
  const raw = (key) =>
    p.evaluate((name) => localStorage.getItem("arcade:v1:" + name), key);
  const snapshot = () =>
    p.evaluate(() =>
      Object.fromEntries(
        Object.keys(localStorage)
          .sort()
          .map((key) => [key, localStorage.getItem(key)]),
      ),
    );
  const fontSize = () =>
    p.locator(".story-text").evaluate((el) => getComputedStyle(el).fontSize);
  const boardColor = () =>
    p.locator("#board").evaluate((el) => getComputedStyle(el).backgroundColor);

  assert.equal(await title(), "末班车的失物");
  assert.equal(await p.locator(".wall").count(), 0);
  assert.equal(await p.locator('[data-guide="map"]').count(), 0);
  assert.equal(await p.locator('[data-guide="bag"]').count(), 0);
  assert.equal(await p.locator("[data-lead]").count(), 0);
  assert.equal(
    await p
      .locator(".story-text")
      .evaluate((el) => getComputedStyle(el).whiteSpace),
    "pre-line",
  );
  assert.ok(
    (await p.locator(".story-text").evaluate((el) => el.innerText)).split("\n")
      .length >= 3,
  );
  await snap("lost-property");

  const light = await boardColor();
  await click("#theme");
  assert.ok(
    await p.evaluate(() => document.documentElement.classList.contains("dark")),
  );
  assert.notEqual(await boardColor(), light);
  await snap("lost-property-dark");
  await click("#theme");

  assert.equal(await fontSize(), "15px");
  await click("[data-font]");
  assert.equal(await fontSize(), "18px");
  assert.equal(
    await p.locator("[data-font]").getAttribute("aria-pressed"),
    "true",
  );

  const before = await snapshot();
  await click('[data-guide="people"]');
  assert.match(await text(".bond-map"), /司机/);
  assert.equal(
    await p.evaluate(() => document.activeElement.hasAttribute("data-back")),
    true,
  );
  await click('.bond-map details summary:has-text("司机")');
  assert.match(await text(".bond-map details[open] p"), /还没有开口/);
  await click("[data-back]");
  assert.equal(await p.evaluate(() => document.activeElement.tagName), "H2");
  assert.deepEqual(await snapshot(), before);

  await click('.archive-nav [data-archive="slots"]');
  for (const tab of ["slots", "rewind", "gallery"]) {
    if (tab !== "slots") await click(`.archive-switch [data-archive="${tab}"]`);
    assert.equal(
      await p.evaluate(() => document.activeElement.dataset.archive),
      tab,
    );
  }
  await p.locator("[data-shelf]").selectOption("错过末班");
  await p.locator("[data-seen]").selectOption("seen");
  assert.match(await text("[data-results]"), /没有符合/);
  await p.locator("[data-shelf]").selectOption("交还失物");
  await p.locator("[data-seen]").selectOption("missing");
  assert.equal(await p.locator("[data-ending]:visible").count(), 3);
  await click("[data-back]");
  assert.deepEqual(await snapshot(), before);

  await click("#pause:visible, .compactPause:visible");
  assert.equal(await text("dialog h2"), "已暂停");
  await p.evaluate(() =>
    document.querySelector('[data-decision="checkTicket"]').click(),
  );
  assert.equal(await title(), "末班车的失物");
  assert.equal(await raw("lost-property:classic:run"), null);
  await click('dialog button:text-is("继续游戏")');

  await p.locator("#restart").focus();
  await p.keyboard.press("Enter");
  assert.equal(await text("dialog h2"), "重新开始？");
  await p.keyboard.press("Escape");
  assert.equal(await p.evaluate(() => document.activeElement.id), "restart");
  assert.equal(await title(), "末班车的失物");
  assert.equal(await raw("lost-property:classic:run"), null);

  await p.locator('[data-decision="checkTicket"]').focus();
  await p.keyboard.press("Enter");
  assert.equal(await title(), "票口剪了一个缺口");
  assert.equal(await fontSize(), "18px");
  assert.equal(
    await p.locator("[data-font]").getAttribute("aria-pressed"),
    "true",
  );
  assert.deepEqual(JSON.parse(await raw("lost-property:classic:run")).steps, [
    "checkTicket",
  ]);
  await click(".story-locked summary");
  assert.match(await text(".story-locked"), /这张票已经用过了/);
  assert.match(await text(".story-locked"), /司机已经失信，拒绝担保/);
  assert.equal(await p.locator('[data-decision="askDriver"]').count(), 0);
  assert.equal(await p.locator('[data-decision="checkTicket"]').count(), 0);
  assert.equal(await p.locator('[data-decision="returnLost"]').count(), 1);
  await click("[data-font]");
  assert.equal(await fontSize(), "15px");

  await click('.archive-nav [data-archive="slots"]');
  await click('[data-save="0"]');
  assert.match(await raw("lost-property:classic:archive"), /slots/);
  await click("[data-back]");

  await p.reload();
  await p.waitForSelector("dialog[open]");
  await click("dialog button:first-child");
  assert.equal(await title(), "票口剪了一个缺口");
  await p.keyboard.press("p");
  assert.equal(await text("dialog h2"), "已暂停");
  await p.keyboard.press("p");
  assert.equal(await p.locator("dialog[open]").count(), 0);

  await act("returnLost");
  assert.equal(await title(), "半张剪口票");
  assert.equal(await raw("lost-property:classic:run"), null);
  assert.deepEqual(JSON.parse(await raw("lost-property:classic:records")), [
    "ticketClaim",
  ]);
  assert.equal(await p.evaluate(() => document.activeElement.tagName), "H2");

  await click('.archive-nav [data-archive="gallery"]');
  assert.equal(
    await p.locator('[data-ending="ticketClaim"]').getAttribute("data-state"),
    "seen",
  );
  assert.equal(
    await p.locator('[data-ending="returned"]').getAttribute("data-state"),
    "missing",
  );
  assert.equal(await p.locator("[data-route]").count(), 1);
  await click('[data-ending="ticketClaim"] > summary');
  await click('[data-route="ticketClaim"]');
  const beforeCancel = await snapshot();
  await p.locator('.route-section[open] [data-rewind="0"]').focus();
  await p.keyboard.press("Enter");
  assert.equal(await text("dialog h2"), "回到「查票」之前？");
  await p.keyboard.press("Escape");
  assert.equal(
    await p.evaluate(() => document.activeElement.dataset.rewind),
    "0",
  );
  assert.deepEqual(await snapshot(), beforeCancel);
  await click('.route-section[open] [data-rewind="0"]');
  await click('dialog button:text-is("切换")');
  assert.equal(await title(), "末班车的失物");
  assert.equal(await raw("lost-property:classic:run"), null);
  assert.deepEqual(JSON.parse(await raw("lost-property:classic:records")), [
    "ticketClaim",
  ]);

  await p.locator('[data-decision="askDriver"]').focus();
  await p.keyboard.press("Enter");
  assert.equal(await title(), "司机愿意作证");
  await p.locator('[data-decision="returnLost"]').focus();
  await p.keyboard.press("Enter");
  assert.equal(await title(), "值班簿上的签名");
  assert.deepEqual(JSON.parse(await raw("lost-property:classic:records")), [
    "ticketClaim",
    "driverWitness",
  ]);

  await click('.archive-nav [data-archive="gallery"]');
  assert.equal(await p.locator("[data-ending]:visible").count(), 4);
  await p.locator("[data-shelf]").selectOption("交还失物");
  await p.locator("[data-seen]").selectOption("seen");
  assert.equal(await p.locator("[data-ending]:visible").count(), 2);
  assert.match(await text("[data-results]"), /显示 2 个结局/);
  await p.locator("[data-seen]").selectOption("missing");
  assert.equal(await p.locator("[data-ending]:visible").count(), 1);
  assert.equal(await p.locator('[data-ending="leftOnBus"]:visible').count(), 0);
  await p.locator("[data-shelf]").selectOption("");
  await p.locator("[data-seen]").selectOption("");
  await click('[data-ending="driverWitness"] > summary');
  await click('[data-route="driverWitness"]');
  await click('.route-section[open] [data-rewind="0"]');
  await click('dialog button:text-is("切换")');
  assert.equal(await title(), "末班车的失物");
  await act("askDriver");
  assert.equal(await title(), "司机愿意作证");

  await click('.archive-nav [data-archive="slots"]');
  assert.match(await text(".guide"), /上次切换前/);
  await click('[data-save="1"]');
  await click("[data-back]");
  await act("returnLost");
  assert.equal(await title(), "值班簿上的签名");
  assert.deepEqual(JSON.parse(await raw("lost-property:classic:records")), [
    "ticketClaim",
    "driverWitness",
  ]);
  await click('.archive-nav [data-archive="slots"]');
  await click('[data-load="0"]');
  await click('dialog button:text-is("切换")');
  assert.equal(await title(), "票口剪了一个缺口");
  await click('.archive-nav [data-archive="slots"]');
  await click('[data-load="1"]');
  await click('dialog button:text-is("切换")');
  assert.equal(await title(), "司机愿意作证");
};
