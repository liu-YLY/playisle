const assert = require("node:assert/strict");

module.exports = async ({ p, click, text, url, snap }) => {
  const pageUrl = url + "play/closing-time/";
  await p.goto(url);
  await p.waitForSelector(".wall a");
  const card = p.locator('.wall a[href*="play/closing-time/"]');
  assert.equal(await card.count(), 1);
  assert.match(await card.innerText(), /闭馆之后/);
  await click('.wall a[href*="play/closing-time/"]');
  await p.waitForSelector(".story-scene h2");
  assert.equal(p.url(), pageUrl);
  const title = () => text(".story-scene h2");
  const note = () => text(".story-transition");
  const story = () => text(".story-text");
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
  const records = async () =>
    JSON.parse((await raw("closing-time:classic:records")) || "[]");
  const closeCase = async (claim, basis, scope) => {
    await act("closeCase");
    assert.equal(await title(), "闭馆结案：写下结论");
    await act(claim);
    if (basis) await act(basis);
    await act(scope);
    await act("confirmClose");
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
  assert.match(await story(), /六次行动/);
  assert.doesNotMatch(await story(), /第二次调查/);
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
  assert.deepEqual(
    await p
      .locator(".guide-item h3")
      .evaluateAll((els) => els.map((el) => el.innerText)),
    ["事实", "口述", "推断"],
  );
  assert.equal(await p.locator(".guide .clue-list").count(), 3);
  assert.match(await text(".guide .clue-list >> nth=0"), /借阅登记卡副本/);
  assert.match(await text(".guide .clue-list >> nth=0"), /门禁单/);
  assert.match(await text(".guide .clue-list >> nth=1"), /还没有听到/);
  assert.match(await text(".guide .clue-list >> nth=2"), /还不能互相印证/);
  assert.match(await text(".guide"), /推断不能当证据/);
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
  assert.equal((await available()).includes("readLedger"), false);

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
  await p.reload();
  await resume();
  assert.equal(await title(), "沈砚交出了钥匙");
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:run")).steps, [
    "showGateShen",
  ]);
  await act("searchRepair");
  assert.equal(await title(), "待修书箱的夹层");
  assert.match(await note(), /可以闭馆结案/);
  await click("[data-guide='clues']");
  assert.match(await text(".guide .clue-list >> nth=0"), /待修书箱夹层/);
  assert.match(await text(".guide .clue-list >> nth=2"), /能互相印证/);
  await click("[data-back]");
  await click(".archive-nav [data-archive='slots']");
  await click('[data-save="1"]');
  assert.match(await raw("closing-time:classic:checkpoints"), /slots/);
  await click("[data-back]");

  await act("closeCase");
  assert.equal(await title(), "闭馆结案：写下结论");
  assert.deepEqual(await available(), [
    "claimShen",
    "claimXu",
    "claimLuo",
    "basisWorkbench",
    "scopeFull",
    "scopeProtect",
  ]);
  const closingLocked = await lockedText();
  assert.match(closingLocked, /按此归档结案/);
  assert.match(closingLocked, /先选定公开范围/);
  assert.match(closingLocked, /阿禾的证词还没有和报价便条/);
  await snap("closing-time-closing");
  await act("claimShen");
  assert.match(await lockedText(), /先选定公开范围/);
  await act("basisWorkbench");
  await act("scopeProtect");
  assert.equal((await available()).includes("confirmClose"), true);
  await act("scopeFull");
  await act("confirmClose");
  assert.equal(await title(), "待修书箱的夹层");
  assert.equal(await raw("closing-time:classic:run"), null);
  assert.deepEqual(await records(), ["solved"]);
  await click(".archive-nav [data-archive='gallery']");
  assert.equal(
    await p.locator('[data-ending="solved"]').getAttribute("data-state"),
    "seen",
  );
  for (const [id, label] of [
    ["protected", "未写进案卷的名字"],
    ["doubt", "未归档的疑点"],
    ["misjudged", "指错了人"],
  ]) {
    const card = p.locator(`[data-ending="${id}"]`);
    assert.equal(await card.getAttribute("data-state"), "missing", id);
    assert.match(await card.innerText(), /未发现/, id);
    assert.doesNotMatch(await card.innerText(), new RegExp(label), id);
  }
  await snap("closing-time-ending");
  await click('[data-ending="solved"] summary');
  await click('[data-route="solved"]');
  assert.match(await text(".guide"), /待修书箱的夹层/);
  await click('.guide [data-rewind="1"]');
  assert.equal(await title(), "沈砚交出了钥匙");
  assert.deepEqual(JSON.parse(await raw("closing-time:classic:run")).steps, [
    "showGateShen",
  ]);

  await restart();
  assert.equal(await title(), "闭馆之后");
  assert.match(await story(), /第二次调查/);
  assert.match(await note(), /二周目/);
  assert.deepEqual(await available(), [
    "askLuo",
    "askShen",
    "showGateShen",
    "askGu",
    "showGateGu",
    "readLedger",
    "askZhou",
    "askXu",
    "searchOldStacks",
    "askAhe",
    "closeCase",
  ]);
  await click("[data-guide='people']");
  assert.equal(await p.locator(".bond-map").count(), 0);
  await click("[data-back]");
  await act("readLedger");
  assert.equal(await title(), "值班室的催款信");
  assert.match(await note(), /动机/);
  await click("[data-guide='clues']");
  assert.match(await text(".guide .clue-list >> nth=0"), /催款信/);
  assert.match(await text(".guide .clue-list >> nth=1"), /还没有听到/);
  assert.match(await text(".guide .clue-list >> nth=2"), /动机/);
  await click("[data-back]");
  await snap("closing-time-second");
  await act("closeCase");
  assert.equal(await title(), "闭馆结案：写下结论");
  assert.equal((await available()).includes("basisWorkbench"), false);
  assert.match(await lockedText(), /还没有取得修复室的物证/);
  await act("claimShen");
  await act("scopeFull");
  await act("confirmClose");
  assert.equal(await title(), "未归档的疑点");
  assert.match(await story(), /证据组合/);
  assert.deepEqual(await records(), ["solved", "doubt"]);

  await restart();
  await act("askGu");
  assert.equal(await title(), "老顾：21:30 修复室还亮着灯");
  await act("askLuo");
  assert.equal(await title(), "罗青：他 21:10 前就走了");
  await act("showCardLuo");
  assert.equal(await title(), "罗青改了口");
  assert.match(await note(), /可以闭馆结案/);
  await closeCase("claimShen", "basisTestimony", "scopeFull");
  assert.equal(await title(), "待修书箱的夹层");
  assert.deepEqual(await records(), ["solved", "doubt"]);

  await restart();
  await act("askAhe");
  assert.equal(await title(), "阿禾：我什么都没看见");
  assert.match(await note(), /下一步/);
  await act("promiseAhe");
  assert.equal(await title(), "阿禾说出了待修书箱");
  await act("searchOldStacks");
  assert.equal(await title(), "待处理书堆的存根");
  await closeCase("claimShen", "basisWitness", "scopeProtect");
  assert.equal(await title(), "未写进案卷的名字");
  assert.match(await story(), /隐去证人与牵连者/);
  assert.deepEqual(await records(), ["solved", "doubt", "protected"]);

  await restart();
  await act("askXu");
  assert.equal(await title(), "许闻：我只是来收旧书的");
  assert.match(await note(), /下一步/);
  await act("promiseXu");
  assert.equal(await title(), "许闻交出了报价便条");
  assert.match(await note(), /违背对许闻的承诺/);
  await closeCase("claimXu", null, "scopeFull");
  assert.equal(await title(), "指错了人");
  assert.match(await story(), /报价便条/);
  assert.match(await story(), /旧书摊被查问/);
  assert.deepEqual(await records(), [
    "solved",
    "doubt",
    "protected",
    "misjudged",
  ]);
  await click(".archive-nav [data-archive='gallery']");
  assert.equal(await p.locator("[data-ending][data-state='seen']").count(), 4);
  await click("[data-back]");
  assert.equal(await p.evaluate(() => document.activeElement.tagName), "H2");

  await restart();
  for (const id of [
    "askLuo",
    "askShen",
    "askGu",
    "showGateGu",
    "askZhou",
    "askAhe",
  ])
    await act(id);
  assert.equal(await title(), "阿禾：我什么都没看见");
  assert.deepEqual(await available(), ["closeCase"]);
  assert.match(await lockedText(), /天快亮了，只能结案/);
  await closeCase("claimShen", null, "scopeFull");
  assert.equal(await title(), "未归档的疑点");
  assert.match(await story(), /证据组合/);
  assert.deepEqual(await records(), [
    "solved",
    "doubt",
    "protected",
    "misjudged",
  ]);

  await p.goto(url + "stats/");
  await p.waitForSelector("#backup");
  await click("#backup");
  await p.waitForSelector("#manage[open]");
  const download = p.waitForEvent("download");
  await click("#download");
  const contents = await require("node:fs/promises").readFile(
    await (await download).path(),
  );
  const exported = JSON.parse(contents);
  assert.deepEqual(exported.data["closing-time:classic:records"], [
    "solved",
    "doubt",
    "protected",
    "misjudged",
  ]);
  assert.equal(exported.data["closing-time:classic:best"], 4);
  assert.ok(exported.data["closing-time:classic:checkpoints"].rounds > 0);
  await click("#close");
  await p.evaluate(() => {
    for (const k of Object.keys(localStorage))
      if (k.startsWith("arcade:v1:closing-time:")) localStorage.removeItem(k);
  });
  assert.equal(await raw("closing-time:classic:records"), null);
  await click("#backup");
  await p.waitForSelector("#manage[open]");
  const broken = JSON.parse(contents.toString());
  broken.data["closing-time:classic:records"] = ["unknown"];
  await p.setInputFiles("#file", {
    buffer: Buffer.from(JSON.stringify(broken)),
    name: "broken.json",
    mimeType: "application/json",
  });
  await p.waitForFunction(() =>
    document.querySelector("#message").textContent.includes("无法识别或损坏"),
  );
  assert.equal(await raw("closing-time:classic:records"), null);
  await p.setInputFiles("#file", {
    buffer: contents,
    name: "closing-backup.json",
    mimeType: "application/json",
  });
  await p.waitForSelector("#apply");
  await Promise.all([p.waitForNavigation(), click("#apply")]);
  await p.waitForSelector("#manage[open]");
  await click("#close");
  assert.deepEqual(await records(), [
    "solved",
    "doubt",
    "protected",
    "misjudged",
  ]);
  assert.match(await raw("closing-time:classic:checkpoints"), /"rounds"/);
  await p.goto(url);
  await p.waitForSelector(".wall a");
  assert.match(
    await p.locator('.wall a[href*="play/closing-time/"]').innerText(),
    /已发现 4 个结局/,
  );
  await click('.wall a[href*="play/closing-time/"]');
  await p.waitForSelector(".story-scene h2");
  assert.match(await story(), /第二次调查/);
  await click(".archive-nav [data-archive='gallery']");
  assert.equal(await p.locator("[data-ending][data-state='seen']").count(), 4);
};
