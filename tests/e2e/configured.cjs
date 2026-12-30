const assert = require("node:assert/strict");
const { data } = require("../fixtures/v14c.json");

module.exports = async ({ browser, url, selected, registeredGames }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const p = await context.newPage();
    const errors = [];
    const route = (id) => url + "play/" + id + "/";
    const expected = selected.map(({ id }) => route(id));
    const excluded = new Set(
      registeredGames
        .filter((game) => !selected.includes(game))
        .map(({ id }) => route(id)),
    );
    p.on("pageerror", (error) => errors.push(error.message));
    p.on("response", (res) => {
      if (res.status() >= 400 && !excluded.has(res.url()))
        errors.push(res.url());
    });
    await p.goto(url);
    await p.waitForSelector(".wall a");
    await p.evaluate((saved) => {
      for (const [key, value] of Object.entries(saved))
        localStorage.setItem("arcade:v1:" + key, JSON.stringify(value));
    }, data);
    await p.reload();
    assert.deepEqual(
      await p
        .locator(".wall a")
        .evaluateAll((items) => items.map((a) => a.href)),
      expected,
    );
    const links = await p
      .locator('a[href*="/play/"]')
      .evaluateAll((items) => items.map((a) => a.href));
    for (const link of links) {
      const address = new URL(link);
      address.search = "";
      assert(
        expected.includes(address.href),
        "Unavailable game linked: " + link,
      );
    }
    for (const address of expected) {
      const response = await p.goto(address);
      assert.equal(response.status(), 200, address);
      await p.waitForSelector("#board");
    }
    for (const address of excluded) {
      const status = await p.evaluate(
        async (path) => (await fetch(path)).status,
        address,
      );
      assert.equal(status, 404, address);
    }
    assert.deepEqual(errors, []);
    console.log(
      "passed configured games",
      selected.map(({ id }) => id).join(", "),
    );
  } finally {
    await context.close();
  }
};
