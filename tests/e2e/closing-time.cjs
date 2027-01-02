const assert = require("node:assert/strict");

module.exports = async ({ p, click, text, url, snap }) => {
  const pageUrl = url + "preview/closing-time/";
  await p.goto(pageUrl);
  await p.waitForSelector(".story-scene h2");
  const title = () => text(".story-scene h2");
  const note = () => text(".story-transition");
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
  const lockedText = async () => {
    if (!(await p.locator(".story-locked").count())) return "";
    if (!(await p.locator(".story-locked[open]").count()))
      await click(".story-locked summary");
    return text(".story-locked");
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
    "askZhou",
    "askXu",
    "searchOldStacks",
    "askAhe",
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
  assert.equal(await p.locator(".bond-map").count(), 0);
  assert.match(await text(".guide"), /关系图只显示已经问出来的关系/);
  assert.equal(await text(".guide .guide-head span"), "闭馆之后 · 行动 0 / 6");
  await click("[data-back]");
  assert.equal(await p.evaluate(() => document.activeElement.tagName), "H2");
  await click("[data-guide='clues']");
  assert.match(await text(".guide .clue-list"), /借阅登记卡副本/);
  assert.match(await text(".guide .clue-list"), /门禁单/);
  await click("[data-back]");

  await p.locator("[data-decision='showGateGu']").click();
  assert.equal(await title(), "老顾封存了门禁单");
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:run")).steps, [
    "showGateGu",
  ]);
  assert.equal((await available()).includes("searchRepair"), false);
  assert.equal((await available()).includes("showGateShen"), false);
  const guLocked = await lockedText();
  assert.match(guLocked, /封存/);
  assert.match(guLocked, /不肯再开门/);
  await click("[data-guide='people']");
  assert.match(await text(".bond-map"), /老顾/);
  assert.match(await text(".bond-map"), /已封存门禁单/);
  assert.doesNotMatch(await text(".bond-map"), /罗青/);
  await click("[data-back]");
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

  await restart();
  await act("askAhe");
  assert.equal(await title(), "阿禾：我什么都没看见");
  assert.match(await note(), /下一步/);
  assert.match(await note(), /承诺不记名/);
  await act("askZhou");
  assert.equal(await title(), "周岚：没有馆长签字不能查日志");
  assert.match(await note(), /下一步/);
  assert.match(await note(), /借阅登记卡/);
  assert.match(await lockedText(), /先听许闻怎么说/);
  await click("[data-guide='people']");
  const partial = await text(".bond-map");
  assert.match(partial, /阿禾/);
  assert.match(partial, /师徒/);
  assert.match(partial, /周岚/);
  assert.match(partial, /旧书估价/);
  assert.doesNotMatch(partial, /罗青/);
  assert.equal(
    await text(".guide .guide-head span"),
    "闭馆之后 · 行动 2 / 6 · 编目室",
  );
  await click("[data-back]");
  await act("askXu");
  assert.equal(await title(), "许闻：我只是来收旧书的");
  assert.match(await note(), /下一步/);
  assert.match(await note(), /旧书库/);
  await act("promiseXu");
  assert.equal(await title(), "许闻交出了报价便条");
  assert.match(await note(), /违背对许闻的承诺/);
  await act("showNoteZhou");
  assert.equal(await title(), "周岚登记了便条，许闻离馆");
  assert.match(await note(), /许闻已经离馆/);
  assert.match(await note(), /承诺作废/);
  assert.equal((await available()).includes("askXu"), false);
  const afterBreach = await lockedText();
  assert.match(afterBreach, /询问许闻/);
  assert.equal((await available()).includes("askXu"), false);
  assert.equal((await available()).includes("promiseAhe"), true);
  await click("[data-guide='people']");
  assert.match(await text(".bond-map"), /已离馆/);
  assert.match(await text(".bond-map"), /已核对记录/);
  await click("[data-back]");
  await click("[data-guide='clues']");
  const breachedClues = await text(".guide .clue-list");
  assert.match(breachedClues, /违背了对许闻的承诺/);
  assert.match(breachedClues, /便条已交周岚登记/);
  assert.match(breachedClues, /阿禾不肯开口/);
  await click("[data-back]");
  await act("promiseAhe");
  assert.equal(await title(), "阿禾说出了待修书箱");
  assert.match(await note(), /可以闭馆结案/);
  assert.deepEqual(await available(), ["closeCase"]);
  assert.match(await lockedText(), /闭馆铃已经响过，只能结案/);
  await act("closeCase");
  assert.equal(await title(), "待修书箱的夹层");

  await restart();
  await act("askAhe");
  await act("promiseAhe");
  assert.equal(await title(), "阿禾说出了待修书箱");
  await act("searchOldStacks");
  assert.equal(await title(), "待处理书堆的存根");
  assert.equal((await available()).includes("promiseXu"), false);
  assert.equal((await available()).includes("showNoteZhou"), true);
  await act("showNoteZhou");
  assert.equal(await title(), "周岚登记了便条");
  assert.match(await note(), /可以闭馆结案/);
  await click("[data-guide='people']");
  const stacks = await text(".bond-map");
  assert.match(stacks, /只在存根上见过/);
  assert.doesNotMatch(stacks, /已离馆/);
  await click("[data-back]");
  await click("[data-guide='clues']");
  assert.doesNotMatch(await text(".guide .clue-list"), /违背了对许闻/);
  await click("[data-back]");
  await snap("closing-time-stacks");
  await act("closeCase");
  assert.equal(await title(), "待修书箱的夹层");

  await restart();
  for (const id of ["askLuo", "askShen", "askGu", "askZhou", "askXu", "askAhe"])
    await act(id);
  assert.equal(await title(), "阿禾：我什么都没看见");
  assert.deepEqual(await available(), ["closeCase"]);
  assert.match(await lockedText(), /闭馆铃已经响过，只能结案/);
  await act("closeCase");
  assert.equal(await title(), "未归档的疑点");
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:records")), [
    "solved",
    "doubt",
  ]);
};
