import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { allGames } from "../../src/platform/catalog.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";
import { checks } from "../../src/platform/storage/schema.ts";
import {
  addRecord,
  bookmark,
  validBookmark,
} from "../../src/shared/story/archive.ts";
import {
  emptyLostArchive,
  keys,
  slotCount,
  validArchive,
} from "../../src/stories/lost-property/archive.ts";
import { endingInfo } from "../../src/stories/lost-property/content.ts";
import {
  advance,
  choices,
  ending,
  opening,
  restore,
} from "../../src/stories/lost-property/rules.ts";

function walk(steps) {
  let state = opening();
  for (const id of steps) {
    const next = advance(state, id);
    assert.ok(next, id);
    state = next;
  }
  return state;
}

test("the documented minimal sequences reach two exclusive endings and reload", () => {
  assert.equal(ending(walk(["checkTicket", "returnLost"])), "ticketClaim");
  assert.equal(ending(walk(["askDriver", "returnLost"])), "driverWitness");
  assert.equal(ending(walk(["returnLost"])), "returned");
  assert.equal(ending(walk(["askDriver", "checkTicket"])), "leftOnBus");

  const checked = walk(["checkTicket"]);
  const driver = choices(checked).find((choice) => choice.id === "askDriver");
  assert.match(driver.reason, /司机已经失信/);
  assert.equal(advance(checked, "askDriver"), null);
  assert.notEqual(endingInfo.ticketClaim.title, endingInfo.driverWitness.title);

  let state = opening();
  state = advance(state, "checkTicket");
  const archive = {
    ...emptyLostArchive(),
    slots: [bookmark(state, 1), null, null],
    previous: bookmark(opening(), 2),
    routes: { ticketClaim: walk(["checkTicket", "returnLost"]) },
    rounds: 1,
  };
  assert.equal(slotCount, 3);
  const reloaded = JSON.parse(JSON.stringify(archive));
  assert.equal(validArchive(reloaded), true);
  const saved = reloaded.slots[0];
  assert.ok(validBookmark(saved, (value) => restore(value) !== null));
  const resumed = restore(saved.save);
  assert.deepEqual(resumed.steps, ["checkTicket"]);
  assert.equal(ending(advance(resumed, "returnLost")), "ticketClaim");

  const records = addRecord([], "ticketClaim");
  const both = addRecord(records, "driverWitness");
  assert.deepEqual(both, ["ticketClaim", "driverWitness"]);
  assert.equal(addRecord(both, "ticketClaim"), null);
});

test("the documented broken saves are rejected without touching a valid archive", () => {
  for (const broken of [
    null,
    [],
    "checkTicket",
    {},
    { steps: ["wait"] },
    { steps: ["checkTicket", "askDriver"] },
    { steps: ["checkTicket"] },
    {
      steps: ["checkTicket"],
      ticketUsed: false,
      driverTrusted: false,
      driverVouched: false,
      returned: false,
    },
  ])
    assert.equal(restore(broken), null, JSON.stringify(broken));

  const archive = {
    ...emptyLostArchive(),
    slots: [bookmark(walk(["askDriver"]), 1), null, null],
    routes: { driverWitness: walk(["askDriver", "returnLost"]) },
    rounds: 1,
  };
  assert.equal(validArchive(archive), true);
  const brokenSlots = [
    null,
    [null, null],
    [null, null, null, null],
    [
      {
        save: {
          steps: ["checkTicket", "askDriver"],
          ticketUsed: true,
          driverTrusted: false,
          driverVouched: false,
          returned: false,
        },
        time: 1,
      },
      null,
      null,
    ],
    [{ save: opening(), time: -1 }, null, null],
  ];
  for (const slots of brokenSlots)
    assert.equal(validArchive({ ...archive, slots }), false);
  assert.equal(validArchive({ ...archive, rounds: -1 }), false);
  assert.equal(validArchive({ ...archive, previous: null }), false);
  assert.equal(
    validArchive({
      ...archive,
      routes: { unknown: walk(["checkTicket", "returnLost"]) },
    }),
    false,
  );
});

test("the preview stays out of the default lobby and site backup", () => {
  assert.equal(
    allGames.some(({ id }) => id === "lost-property"),
    false,
  );
  assert.equal(
    existsSync(new URL("../../src/games/lost-property", import.meta.url)),
    false,
  );
  assert.equal(
    existsSync(
      new URL("../../preview/lost-property/index.html", import.meta.url),
    ),
    true,
  );
  for (const value of Object.values(keys))
    assert.equal(checks.has(value), false);
  const backup = {
    format: "playisle",
    version: 1,
    createdAt: new Date().toISOString(),
    data: { [keys.run]: walk(["askDriver"]) },
  };
  assert.throws(() => parseBackup(JSON.stringify(backup)), /无法识别或损坏/);
});
