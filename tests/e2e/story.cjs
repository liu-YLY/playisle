const assert = require("node:assert/strict");

module.exports = async ({ p, click, text, url }) => {
  await p.goto(url);
  const storyLink = 'a[href$="/play/three-days-ashore/"]';
  await click(".wall " + storyLink);
  await p.waitForSelector(".story-option");
  const title = () => text(".story-scene h2");
  assert.equal(await title(), "雾中的交班单");

  const act = (id) => click(`[data-decision="${id}"]`);
  const resume = () => click('dialog button:text-is("继续游戏")');
  const records = () =>
    p.evaluate(() =>
      JSON.parse(
        localStorage.getItem("arcade:v1:three-days-ashore:classic:records"),
      ),
    );
  const save = () =>
    p.evaluate(() =>
      JSON.parse(
        localStorage.getItem("arcade:v1:three-days-ashore:classic:run"),
      ),
    );
  const fromLobby = async () => {
    await click(".homeLink");
    await click(".shelf " + storyLink);
    await resume();
  };

  const manage = (tab) => click('.archive-nav [data-archive="' + tab + '"]');
  const confirm = () => click('dialog button:text-is("切换")');
  const storageSnapshot = () =>
    p.evaluate(() =>
      Object.fromEntries(
        Object.keys(localStorage)
          .sort()
          .map((key) => [key, localStorage.getItem(key)]),
      ),
    );
  assert.equal(await p.locator("[data-lead]").count(), 0);
  await click("#pause:visible, .compactPause:visible");
  await p.evaluate(() =>
    document.querySelector('[data-decision="wharf"]').click(),
  );
  assert.equal(await title(), "雾中的交班单");
  assert.equal(await save(), null);
  await click('dialog button:text-is("继续游戏")');
  await p.locator("#restart").focus();
  await p.keyboard.press("Enter");
  assert.equal(await text("dialog h2"), "重新开始？");
  await p.keyboard.press("Escape");
  assert.equal(await p.evaluate(() => document.activeElement.id), "restart");
  assert.equal(await title(), "雾中的交班单");
  assert.equal(await save(), null);
  await act("wharf");
  await manage("slots");
  await click('[data-save="0"]');
  await click("[data-back]");
  await act("tower");
  await fromLobby();
  assert.equal(await title(), "灯塔还认得内线");
  assert.equal(await text(".story-log summary"), "值班簿（2）");
  const original = await save();
  await click("[data-font]");
  assert.equal(
    await p
      .locator(".story-text")
      .evaluate((el) => getComputedStyle(el).fontSize),
    "18px",
  );
  await click("[data-font]");
  assert.deepEqual(await save(), original);

  for (const id of ["repair", "shore", "dispatch", "wait"]) await act(id);
  assert.equal(await title(), "在值班簿上落款");
  assert.equal(await p.locator('[data-decision="medical"]').count(), 0);
  await act("relay");
  assert.equal(await title(), "两岸都亮着灯");
  assert.deepEqual(await records(), ["relay"]);
  assert.equal((await save()).plan, "relay");

  await p.reload();
  await resume();
  await act("startStorm");
  assert.equal(await title(), "周姐带着上一张副本来了");
  assert.equal(await p.locator('[data-decision="lift"]').count(), 0);
  await act("signal");
  await fromLobby();
  assert.equal(await title(), "接应的灯号对上了");
  for (const id of ["shelterCheck", "oldRoad", "chain"]) await act(id);
  assert.equal(await title(), "灯号送到了第二个码头");

  await p.reload();
  await resume();
  await act("startCouncil");
  assert.equal(await title(), "周姐替外岛挪来一把椅子");
  await act("captains");
  await fromLobby();
  assert.equal(await title(), "船方愿在公约上写名字");
  for (const id of ["caretaker", "vote", "mutual"]) await act(id);
  assert.equal(await title(), "灯塔外的共同签名");
  assert.deepEqual(await records(), ["relay", "mutual"]);
  assert.equal(await save(), null);
  assert.equal(
    await p.evaluate(() =>
      JSON.parse(
        localStorage.getItem("arcade:v1:three-days-ashore:classic:best"),
      ),
    ),
    3,
  );

  await p.goto(url + "play/three-days-ashore/");
  await click('[data-guide="map"]');
  assert.equal(await p.locator('[data-site="北岬钟房"]').count(), 0);
  await click('[data-site="旧灯塔"]');
  assert.equal(await save(), null);
  await click('[data-use="tower"]');
  await click('[data-guide="map"]');
  await click('[data-site="北岬钟房"]');
  await click('[data-use="bellhouse"]');
  await click('[data-guide="bag"]');
  await click('[data-use="landHorn"]');
  await fromLobby();
  await click('[data-guide="bag"]');
  assert.match(await text(".guide"), /已铆在旧灯塔/);
  await click("[data-back]");
  for (const step of ["wait", "wait", "wait", "hold", "startStorm", "flats"])
    await act(step);
  await click('[data-guide="people"]');
  await click('[data-use="shareLog"]');
  await p.reload();
  await resume();
  await click('[data-guide="people"]');
  assert.match(await text(".guide"), /愿意和沈姨同班/);
  const joint = await save();
  await click('.bond-map summary:has-text("联防")');
  assert.match(await text(".bond-map details[open] p"), /收下潮册/);
  assert.deepEqual(await save(), joint);
  await click("[data-back]");
  for (const step of [
    "standby",
    "refuge",
    "startCouncil",
    "boatVoice",
    "shoreVoice",
    "vote",
    "duet",
  ])
    await act(step);
  assert.equal(await title(), "一长一短，两人同班");
  assert.deepEqual(await records(), ["relay", "mutual", "hold", "duet"]);

  const rounds = () =>
    p.evaluate(
      () =>
        JSON.parse(
          localStorage.getItem("arcade:v1:three-days-ashore:classic:stats"),
        ).rounds,
    );
  const completed = await rounds();
  await manage("gallery");
  const galleryBase = await storageSnapshot();
  const filter = async (section, mode) => {
    await p.locator("[data-shelf]").selectOption(section);
    await p.locator("[data-seen]").selectOption(mode);
  };
  await filter("十年后", "seen");
  assert.match(await text("[data-results]"), /没有符合/);
  assert.equal(await p.locator("[data-echo]").count(), 0);
  await filter("复航公约", "missing");
  assert.equal(await p.locator("[data-ending]:visible").count(), 8);
  assert.equal(await p.locator('[data-ending="duet"]:visible').count(), 0);
  await filter("复航公约", "seen");
  assert.equal(await p.locator("[data-ending]:visible").count(), 2);
  await click('.route-section summary:text-matches("一长一短")');
  assert.deepEqual(await storageSnapshot(), galleryBase);
  await click('[data-route="duet"]');
  await click('.route-section[open] [data-rewind]:text-matches("丁师傅说明")');
  await confirm();
  assert.equal(await title(), "程栖拿着那张安置清单");
  assert.equal(await rounds(), completed);
  for (const step of ["shoreVoice", "vote", "listen", "watch"]) await act(step);
  assert.equal(await title(), "让最后一户听见");
  assert.equal(await rounds(), completed + 1);
  assert.deepEqual(await records(), [
    "relay",
    "mutual",
    "hold",
    "duet",
    "watch",
  ]);
  await manage("slots");
  await click('[data-load="0"]');
  await click('dialog button:text-is("取消")');
  assert.equal(await save(), null);
  await click('[data-load="0"]');
  await confirm();
  assert.deepEqual((await save()).history, ["wharf"]);
  await manage("slots");
  await click('[data-load="previous"]');
  await confirm();
  assert.equal(await title(), "给下一次停航留下规则");
  assert.equal(await rounds(), completed + 1);

  await act("watch");
  await click(".investigations summary");
  assert.equal(await p.locator("[data-lead]").count(), 2);
  await click('[data-lead="cot"]');
  await confirm();
  assert.equal(await title(), "程栖的口述 · 收床");
  for (const step of [
    "dispatch",
    "shelter",
    "wait",
    "wait",
    "wait",
    "hold",
    "startStorm",
  ])
    await act(step);
  await click('[data-guide="bag"]');
  await click('[data-use="locker"]');
  assert.equal(await title(), "九号柜里有一双拖鞋");
  await fromLobby();
  for (const step of ["standby", "standby", "refuge", "startCouncil"])
    await act(step);
  await click('[data-guide="people"]');
  await click('[data-use="nightShift"]');
  for (const step of ["doctor", "vote", "respite"]) await act(step);
  assert.equal(await title(), "第九张床今晚空着");
  await manage("gallery");
  await click('.route-section summary:text-matches("第九张床")');
  await click('[data-route="respite"]');
  await click('.route-section[open] [data-rewind]:text-matches("夜班钥匙")');
  await confirm();
  for (const step of ["doctor", "caretaker", "vote", "essential"])
    await act(step);
  assert.match(await text(".cargo-note"), /拖鞋/);
  assert.ok((await records()).includes("respite"));

  // A V1.9-D player may have reached the two other endings before the notebook existed.
  await p.evaluate(() => {
    const key = "arcade:v1:three-days-ashore:classic:records";
    const list = JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify([...list, "tandem"]));
  });
  await p.reload();
  await click(".evidence > summary");
  assert.equal(await p.locator(".evidence details").count(), 1);
  assert.equal(await p.locator("[data-link]").count(), 0);
  await click(".evidence details summary");
  assert.match(await text(".evidence"), /缆桩/);
  await p.evaluate(() => {
    const key = "arcade:v1:three-days-ashore:classic:records";
    localStorage.setItem(
      key,
      JSON.stringify([
        ...JSON.parse(localStorage.getItem(key)),
        "accountable",
        "returnPost",
      ]),
    );
  });
  await p.reload();
  await click(".evidence > summary");
  await click('.evidence details summary:text-matches("十二个指印")');
  await click('[data-link="stitch"]');
  for (const step of [
    "dispatch",
    "shelter",
    "wait",
    "wait",
    "wait",
    "hold",
    "startStorm",
    "mattress",
  ])
    await act(step);
  await fromLobby();
  await click('[data-guide="bag"]');
  await click('[data-use="manifest"]');
  assert.equal(await title(), "03:40 到 03:55");
  for (const step of [
    "standby",
    "refuge",
    "startCouncil",
    "consent",
    "openLedger",
    "caretaker",
    "byName",
  ])
    await act(step);
  assert.equal(await title(), "七个人的夜班工资");
  assert.equal(await p.locator(".night-letter").count(), 0);
  await manage("gallery");
  await click('.route-section summary:text-matches("七个人的夜班工资")');
  await click('[data-route="byName"]');
  await click('.route-section[open] [data-rewind]:text-matches("署名条")');
  await confirm();
  for (const step of ["redact", "caretaker", "vote", "byHour"]) await act(step);
  assert.equal(await title(), "十五分钟的无名渡口");
  await click(".night-letter summary");
  assert.match(await text(".night-letter"), /补完了那一针/);
  assert.deepEqual((await records()).slice(-2), ["byName", "byHour"]);

  const beforeLetter = await rounds();
  await click("[data-letter]");
  await confirm();
  assert.equal(await title(), "母亲问起那双拖鞋");
  await fromLobby();
  await click('[data-guide="people"]');
  await click('[data-use="shoes"]');
  assert.equal(await title(), "针线盒里的半张鞋样");
  await manage("slots");
  await click('[data-save="1"]');
  await click("[data-back]");
  await act("knots");
  await act("stamps");
  await fromLobby();
  assert.equal(await rounds(), beforeLetter);
  await act("joinHands");
  await act("relayBook");
  assert.equal(await title(), "两行字，一双脚印");
  assert.equal(await rounds(), beforeLetter + 1);
  await manage("gallery");
  await click('.route-section summary:text-matches("两行字")');
  await click('[data-route="relayBook"]');
  await click('.route-section[open] [data-rewind]:text-matches("同一张床边")');
  await confirm();
  await act("privateTalk");
  await act("homecoming");
  assert.equal(await title(), "门口多了一双鞋");
  assert.deepEqual((await records()).slice(-2), ["relayBook", "homecoming"]);
  await manage("slots");
  await click('[data-load="1"]');
  await confirm();
  assert.equal(await title(), "针线盒里的半张鞋样");
  assert.equal(await rounds(), beforeLetter + 2);

  await manage("gallery");
  assert.match(await text(".guide .dossier summary"), /2 \/ 5/);
  assert.equal(await p.locator(".guide [data-weave]").count(), 0);
  // Simulate V1.9-F completion records without requiring archived routes.
  await p.evaluate(() => {
    const key = "arcade:v1:three-days-ashore:classic:records";
    localStorage.setItem(
      key,
      JSON.stringify([
        ...JSON.parse(localStorage.getItem(key)),
        "keepsake",
        "forwarding",
        "correction",
      ]),
    );
  });
  await p.reload();
  await resume();
  await manage("gallery");
  await click(".guide .dossier > summary");
  await click(".guide [data-weave]");
  await confirm();
  assert.equal(await title(), "把五份材料摊在灯下");
  await act("cloth");
  await act("window");
  assert.match(await text(".weave-feedback"), /共同的记号/);
  assert.deepEqual((await save()).weave, ["cloth"]);
  await act("cloth");
  assert.deepEqual((await save()).weave, []);
  await act("air");
  await act("cloth");
  await act("stub");
  await fromLobby();
  assert.equal(await title(), "免票存根");
  await manage("slots");
  await click('[data-save="2"]');
  await click("[data-back]");
  for (const step of ["air", "window", "shift", "shift", "stub"])
    await act(step);
  assert.match(await text(".findings summary"), /4 \/ 4/);
  await act("erase");
  assert.match(await text(".weave-feedback"), /免票不用追缴/);
  assert.equal(await rounds(), beforeLetter + 2);
  await act("answer");
  assert.equal(await p.locator("[data-year]").count(), 0);
  await act("bothLights");
  assert.equal(await title(), "等两扇窗都亮");
  await click(".findings summary");
  assert.deepEqual(await p.locator(".findings h3").allTextContents(), [
    "鞋是谁穿走的",
    "三点四十，谁离了船",
    "被划掉的一班",
    "两个结，两扇窗",
  ]);
  assert.equal(await rounds(), beforeLetter + 3);
  assert.equal((await records()).at(-1), "bothLights");
  await manage("gallery");
  await click('.guide .route-section summary:text-matches("等两扇窗都亮")');
  await click('[data-route="bothLights"]');
  await click('.route-section[open] [data-rewind]:text-matches("两边都有人")');
  await confirm();
  assert.equal(await title(), "第十三响在等什么？");
  await manage("slots");
  await click('[data-load="2"]');
  await confirm();
  assert.deepEqual((await save()).weave, ["air", "cloth", "stub"]);
  assert.equal(await rounds(), beforeLetter + 3);

  await manage("gallery");
  await click(".guide [data-year]");
  await confirm();
  assert.equal(await title(), "两扇窗亮过以后");
  await click(".roster summary");
  assert.match(await text(".roster"), /双船复测/);
  await act("school");
  await click('[data-guide="map"]');
  await click('[data-use="inlet"]');
  await fromLobby();
  assert.equal(await title(), "学徒的第一堂课");
  assert.equal(await p.locator('[data-decision="staff-pier"]').count(), 0);
  await act("staff-school");
  await act("chainLights");
  await act("islandLoop");
  assert.equal(await title(), "一张能绕回家的票");
  const news = await text("#board .letters");
  assert.match(news, /局长/);
  assert.match(news, /休一天/);
  await manage("gallery");
  await click('.guide .route-section summary:text-matches("一张能绕回家")');
  assert.equal(await text(".guide .route-section[open] .letters"), news);
  await click('[data-route="islandLoop"]');
  await click('.route-section[open] [data-rewind]:text-matches("拆开灯架")');
  await confirm();
  assert.equal(await rounds(), beforeLetter + 4);
  await act("lamp-inlet");
  assert.equal(await p.locator('[data-decision="islandLoop"]').count(), 0);
  await act("newPilot");
  assert.equal(await title(), "第二个名字写在船头");
  assert.match(await text("#board .letters"), /沿堤步行送信/);
  assert.equal(await rounds(), beforeLetter + 5);

  await click('#board [data-second="newPilot"]');
  await confirm();
  assert.equal(await title(), "六份报名表");
  await act("pier");
  assert.equal(await p.locator('[data-decision="deck"]').count(), 0);
  await act("loan");
  await act("borrowCrew");
  await fromLobby();
  assert.equal(await title(), "借来的一个秋天");
  await act("exchange");
  await act("stampClass");
  assert.equal(await title(), "寄到明年春天");
  assert.match(await text("#board .replies"), /我终于补休/);
  await manage("gallery");
  await click('.guide .route-section summary:text-matches("寄到明年春天")');
  await click('[data-route="stampClass"]');
  await click(
    '.route-section[open] [data-rewind]:text-matches("两名学徒送回")',
  );
  await confirm();
  assert.equal(await rounds(), beforeLetter + 6);
  await act("raise");
  await act("stampClass");
  assert.match(await text("#board .replies"), /多守了一个秋天/);
  assert.doesNotMatch(await text("#board .replies"), /我终于补休/);
  await manage("gallery");
  await click('.guide .route-section summary:text-matches("一张能绕回家")');
  await click('.guide [data-second="islandLoop"]');
  await confirm();
  await act("pier");
  await act("deck");
  await act("borrowCrew");
  await act("sail");
  await act("roaming");
  assert.equal(await title(), "没有围墙的三站课");
  assert.equal(await rounds(), beforeLetter + 8);

  await click('#board [data-third="roaming"]');
  await confirm();
  assert.equal(await title(), "群岛传承");
  await click('[data-guide="map"]');
  assert.match(await text(".guide"), /派两人回去/);
  await click('[data-use="yan"]');
  await fromLobby();
  assert.equal(await title(), "小砚划掉了自己的名字");
  await act("coach");
  await act("relay");
  await act("circleLine");
  assert.equal(await title(), "三把钥匙各走一站");
  assert.match(await text("#board .ledger"), /一季假没休/);
  await manage("gallery");
  await click('.guide .route-section summary:text-matches("三把钥匙各走一站")');
  await click('[data-route="circleLine"]');
  await click('.route-section[open] [data-rewind]:text-matches("再带一季")');
  await confirm();
  assert.equal(await rounds(), beforeLetter + 9);
  await act("repayShift");
  assert.equal(await p.locator('[data-decision="relay"]').count(), 0);
  await act("walk");
  await act("footLine");
  assert.match(await text("#board .ledger"), /补休单/);
  assert.equal(await rounds(), beforeLetter + 10);

  await click('#board [data-decade="footLine"]');
  await confirm();
  assert.equal(await title(), "岁月终章");
  await act("inlet");
  await act("pier");
  await act("homeEarly");
  await act("supper");
  await act("doorBell");
  assert.equal(await title(), "最远一户的门铃");
  assert.match(await text("#board .album"), /轮休当成了惯例/);
  await manage("gallery");
  await click('.guide .route-section summary:text-matches("三把钥匙各走一站")');
  await click('.guide [data-decade="circleLine"]');
  await confirm();
  await click('[data-guide="map"]');
  await click('[data-use="school"]');
  await act("pier");
  await fromLobby();
  assert.equal(await title(), "给下一个来上班的人");
  await click('[data-guide="people"]');
  await click('.bond-map summary:has-text("借调")');
  assert.match(await text(".bond-map details[open]"), /尚欠一季/);
  await click("[data-back]");
  await act("inlet");
  await act("shareWatch");
  await click('[data-guide="people"]');
  await click('.bond-map summary:has-text("已补班")');
  assert.match(await text(".bond-map details[open]"), /轮流承担/);
  await click("[data-back]");
  await act("lastKnot");
  assert.equal(await title(), "这一次，来接你");
  assert.match(await text("#board .album"), /销账章/);
  await manage("gallery");
  await filter("复航第一年", "missing");
  await click(".echoes summary");
  await click('[data-echo="lastKnot"]');
  assert.equal(
    await p.locator('[data-ending="lastKnot"][open]:visible').count(),
    1,
  );
  assert.equal(
    await p
      .locator('[data-ending="lastKnot"] > p')
      .evaluate((el) => getComputedStyle(el).whiteSpace),
    "pre-line",
  );
  assert.equal(await rounds(), beforeLetter + 12);
  await click('[data-route="lastKnot"]');
  await click(
    '.route-section[open] [data-rewind]:text-matches("去北汊看船头")',
  );
  await confirm();
  assert.equal(await rounds(), beforeLetter + 12);
  await act("homeEarly");
  await act("shareWatch");
  assert.equal(await p.locator('[data-decision="lastKnot"]').count(), 0);
  await act("leaveBook");
  assert.equal(await title(), "整整一个秋天");
  assert.equal(await rounds(), beforeLetter + 13);
};
