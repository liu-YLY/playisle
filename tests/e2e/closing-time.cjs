const assert = require("node:assert/strict");

module.exports = async ({ p, click, text, url, snap }) => {
  const pageUrl = url + "preview/closing-time/";
  await p.goto(pageUrl);
  await p.waitForSelector(".story-scene h2");
  const title = () => text(".story-scene h2");
  const act = (id) => click(`[data-decision="${id}"]`);
  const raw = (key) =>
    p.evaluate((name) => localStorage.getItem("arcade:v1:" + name), key);
  const available = () =>
    p
      .locator(".story-option")
      .evaluateAll((els) => els.map((el) => el.dataset.decision));
  const resume = async () => {
    await p.waitForSelector("dialog[open]");
    await click('dialog button:text-is("继续游戏")');
  };
  const restart = async () => {
    await click("#restart");
    assert.equal(await text("dialog h2"), "重新开始？");
    await click('dialog button:text-is("新开一局")');
    await p.waitForSelector(".story-scene h2");
  };

  assert.equal(await title(), "闭馆之后");
  assert.equal(await p.locator(".wall").count(), 0);
  assert.equal(await raw("closing-time:classic:run"), null);
  assert.deepEqual(await available(), [
    "askLuo",
    "askShen",
    "showGateShen",
    "askGu",
    "showGateGu",
    "closeCase",
  ]);
  await snap("closing-time");

  await click("#pause:visible, .compactPause:visible");
  assert.equal(await text("dialog h2"), "已暂停");
  await p.evaluate(() =>
    document.querySelector('[data-decision="askLuo"]').click(),
  );
  assert.equal(await title(), "闭馆之后");
  assert.equal(await raw("closing-time:classic:run"), null);
  await resume();

  await click("[data-guide='people']");
  assert.match(await text(".bond-map"), /罗青/);
  assert.equal(await text(".guide .guide-head span"), "闭馆之后 · 行动 0 / 4");
  await click("[data-back]");
  assert.equal(await p.evaluate(() => document.activeElement.tagName), "H2");
  await click("[data-guide='clues']");
  assert.match(await text(".guide .clue-list"), /借阅登记卡副本/);
  await click("[data-back]");

  await p.locator("[data-decision='showGateGu']").click();
  assert.equal(await title(), "老顾封存了门禁单");
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:run")).steps, [
    "showGateGu",
  ]);
  assert.equal((await available()).includes("searchRepair"), false);
  assert.equal((await available()).includes("showGateShen"), false);
  await click(".story-locked summary");
  assert.match(await text(".story-locked"), /封存/);
  assert.match(await text(".story-locked"), /不肯再开门/);
  await snap("closing-time-gate-gu");

  await restart();
  assert.equal(await title(), "闭馆之后");
  assert.equal(await raw("closing-time:classic:run"), null);

  await act("askGu");
  await click(".archive-nav [data-archive='slots']");
  await click('[data-save="0"]');
  await click("[data-back]");
  await act("askLuo");
  assert.equal(await title(), "罗青：他 21:10 前就走了");
  await click(".archive-nav [data-archive='slots']");
  await click('[data-load="0"]');
  await p.waitForSelector("dialog[open]");
  assert.match(await text("dialog h2"), /读取/);
  await click('dialog button:text-is("切换")');
  assert.equal(await title(), "老顾：21:30 修复室还亮着灯");
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:run")).steps, [
    "askGu",
  ]);
  await click(".archive-nav [data-archive='rewind']");
  await click('[data-rewind="0"]');
  await p.waitForSelector("dialog[open]");
  assert.match(await text("dialog h2"), /回到「询问老顾」之前/);
  await click('dialog button:text-is("切换")');
  assert.equal(await title(), "闭馆之后");
  assert.equal(await raw("closing-time:classic:run"), null);

  await act("showGateShen");
  assert.equal(await title(), "沈砚交出了钥匙");
  assert.equal((await available()).includes("searchRepair"), true);
  await p.reload();
  await resume();
  assert.equal(await title(), "沈砚交出了钥匙");
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:run")).steps, [
    "showGateShen",
  ]);
  await act("searchRepair");
  assert.equal(await title(), "待修书箱的夹层");
  assert.match(await text(".story-transition"), /可以闭馆结案/);
  await click(".archive-nav [data-archive='slots']");
  await click('[data-save="1"]');
  assert.match(await raw("closing-time:classic:archive"), /slots/);
  await click("[data-back]");
  await act("closeCase");
  assert.equal(await title(), "待修书箱的夹层");
  assert.equal(await raw("closing-time:classic:run"), null);
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:records")), [
    "solved",
  ]);
  await click(".archive-nav [data-archive='gallery']");
  assert.equal(
    await p.locator('[data-ending="solved"]').getAttribute("data-state"),
    "seen",
  );
  assert.equal(
    await p.locator('[data-ending="doubt"]').getAttribute("data-state"),
    "missing",
  );
  await snap("closing-time-ending");
  await click("[data-back]");

  await restart();
  await act("askGu");
  assert.equal(await title(), "老顾：21:30 修复室还亮着灯");
  await act("askLuo");
  assert.equal(await title(), "罗青：他 21:10 前就走了");
  await act("showCardLuo");
  assert.equal(await title(), "罗青改了口");
  assert.match(await text(".story-transition"), /可以闭馆结案/);
  await act("closeCase");
  assert.equal(await title(), "待修书箱的夹层");
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:records")), [
    "solved",
  ]);

  await restart();
  await act("askLuo");
  await act("askGu");
  assert.equal(await title(), "老顾只翻值班簿");
  await act("showCardLuo");
  assert.equal(await title(), "罗青没有松口");
  await act("closeCase");
  assert.equal(await title(), "未归档的疑点");
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:records")), [
    "solved",
    "doubt",
  ]);
  await click(".archive-nav [data-archive='gallery']");
  assert.equal(await p.locator("[data-ending]:visible").count(), 2);
  await click("[data-back]");
  assert.equal(await p.evaluate(() => document.activeElement.tagName), "H2");
};
