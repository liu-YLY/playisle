const assert = require("node:assert/strict");
module.exports = async ({ p, url, click, text, resume, snap }) => {
  await p.goto(url + "play/flight/");
  await click("#fly");
  await p.waitForTimeout(1700);
  await snap("flight");
  await click("#pause");
  const checkpoint = () =>
    p.evaluate(() =>
      JSON.parse(localStorage.getItem("arcade:v1:flight:classic:run")),
    );
  assert.deepEqual(await checkpoint(), { wave: 1, lives: 3, score: 0 });
  await resume();
  await p.waitForSelector("#count:visible");
  await p.reload();
  await resume();
  await p.waitForSelector("#count:visible");
  assert.match(await text("#wave"), /1 \/ 5/);
  await click("#restart");
  await resume();
  assert.equal(await checkpoint(), null);
};
