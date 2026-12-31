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

  await act("wharf");
  await act("tower");
  await fromLobby();
  assert.equal(await title(), "灯塔还认得内线");
  assert.equal(await text(".story-log summary"), "值班簿（2）");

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
};
