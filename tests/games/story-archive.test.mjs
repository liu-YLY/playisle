import assert from "node:assert/strict";
import test from "node:test";
import baseline from "../fixtures/story-v2-baseline.json" with { type: "json" };
import * as lost from "../fixtures/lost-property-story.mjs";
import {
  addRecord,
  bookmark,
  emptyArchive,
  updateArchive,
  validBookmark,
} from "../../src/shared/story/archive.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";
import {
  advance,
  replayCampaign,
} from "../../src/games/three-days-ashore/campaign.ts";
import {
  emptyLibrary,
  timeline,
} from "../../src/games/three-days-ashore/checkpoints.ts";

const RECORDS = "three-days-ashore:classic:records";
const RUN = "three-days-ashore:classic:run";

function play(run, steps) {
  return steps.reduce((state, id) => {
    const next = advance(state, id);
    assert.ok(next, id);
    return next;
  }, run);
}

test("decision trail snapshots each pre-choice state for rewinding", () => {
  const trail = lost.trail(["checkTicket", "returnLost"]);
  assert.equal(trail.length, 2);
  assert.deepEqual(trail[0].before, lost.opening());
  assert.equal(trail[0].choice.id, "checkTicket");
  assert.equal(trail[0].after.ticketUsed, true);
  assert.deepEqual(trail[1].before, trail[0].after);
  assert.equal(lost.ending(trail[1].after), "ticketClaim");
  assert.equal(lost.trail(["checkTicket", "checkTicket"]), null);

  const alternate = ["askDriver", "returnLost"].reduce((state, id) => {
    const next = lost.advance(state, id);
    assert.ok(next, id);
    return next;
  }, trail[0].before);
  assert.equal(lost.ending(alternate), "driverWitness");
  assert.deepEqual(trail[0].before, lost.opening());
});

test("a legacy run completes, rewinds to another ending and keeps both records", () => {
  const sample = parseBackup(
    JSON.stringify(baseline.samples.councilBorrowedOil),
  );
  const loaded = replayCampaign(sample.data[RUN]);
  assert.ok(loaded);
  const first = play(loaded, ["caretaker", "vote", "essential"]);
  assert.equal(first.accord, "essential");

  const stops = timeline(first.save, "essential");
  const rewind = stops.find((stop) => stop.before.save.council?.length === 0);
  assert.ok(rewind);
  assert.deepEqual(rewind.before.save.council, []);
  assert.equal(rewind.label, "请医师核对转运顺序");
  const second = play(rewind.before, [
    "caretaker",
    "vote",
    "listen",
    "deferred",
  ]);
  assert.equal(second.accord, "deferred");

  let records = addRecord(sample.data[RECORDS], "essential");
  assert.deepEqual(records, ["medical", "essential"]);
  assert.equal(addRecord(records, "essential"), null);
  records = addRecord(records, "deferred");
  assert.deepEqual(records, ["medical", "essential", "deferred"]);

  const book = emptyLibrary();
  book.routes.essential = first.save;
  book.routes.deferred = second.save;
  assert.deepEqual(Object.keys(book.routes), ["essential", "deferred"]);
  const snapshot = structuredClone(book);
  assert.deepEqual(book.routes, snapshot.routes);
  assert.deepEqual(book, snapshot);
});

test("a second story keeps its records, slots and testimony across runs", () => {
  const archive = { ...emptyArchive(3), records: [], rounds: 0 };
  const finish = (state) => {
    const result = lost.ending(state);
    assert.ok(result);
    const records = addRecord(archive.records, result);
    if (records) archive.records = records;
    archive.routes[result] = state;
    archive.rounds++;
    return result;
  };

  const oldSave = lost.replayCampaign({ steps: ["checkTicket"] });
  const first = lost.advance(oldSave, "returnLost");
  assert.ok(first);
  assert.equal(finish(first), "ticketClaim");
  const trail = lost.trail(["checkTicket", "returnLost"]);
  const alternate = ["askDriver", "returnLost"].reduce((state, id) => {
    const next = lost.advance(state, id);
    assert.ok(next, id);
    return next;
  }, trail[0].before);
  assert.equal(finish(alternate), "driverWitness");
  assert.deepEqual(archive.records, ["ticketClaim", "driverWitness"]);
  assert.equal(archive.rounds, 2);

  const viewed = structuredClone(archive);
  assert.deepEqual([...archive.records], ["ticketClaim", "driverWitness"]);
  assert.deepEqual(archive, viewed);
  assert.equal(archive.rounds, 2);

  const vouched = lost.advance(lost.opening(), "askDriver");
  assert.ok(vouched);
  archive.slots[0] = bookmark(vouched, 100);
  archive.routes.driverWitness = lost.replayCampaign({
    steps: ["askDriver", "returnLost"],
  });
  assert.deepEqual(archive.slots[0], { save: vouched, time: 100 });
  assert.deepEqual(
    lost.choices(archive.slots[0].save).map(({ id, reason }) => ({
      id,
      reason,
    })),
    [
      { id: "checkTicket", reason: "" },
      { id: "askDriver", reason: "司机已经作过证" },
      { id: "returnLost", reason: "" },
    ],
  );
});

test("shared archive helpers validate bookmarks and keep slots detached", () => {
  const state = lost.advance(lost.opening(), "askDriver");
  const mark = bookmark(state, 42);
  const validSave = (save) =>
    Array.isArray(save.steps) && typeof save.ticketUsed === "boolean";
  assert.equal(validBookmark(mark, validSave), true);
  assert.equal(
    validBookmark(mark, () => false),
    false,
  );
  assert.equal(validBookmark({ save: state, time: -1 }, validSave), false);
  assert.equal(validBookmark({ save: null, time: 1 }, validSave), false);
  assert.equal(validBookmark({ save: state }, validSave), false);
  assert.equal(validBookmark(null, validSave), false);

  const archive = emptyArchive(3);
  const another = emptyArchive(3);
  assert.deepEqual(archive.slots, [null, null, null]);
  assert.deepEqual(archive.routes, {});
  assert.equal(archive.previous, undefined);
  archive.slots[0] = mark;
  assert.equal(another.slots[0], null);
});

test("archive updates abort on a stale view without losing manual bookmarks", () => {
  const shown = emptyArchive(3);
  const stored = emptyArchive(3);
  stored.slots[0] = bookmark(lost.opening(), 1);
  let wrote = false;
  assert.equal(
    updateArchive(stored, shown, () => {
      wrote = true;
    }),
    null,
  );
  assert.equal(wrote, false);
  const next = updateArchive(stored, structuredClone(stored), (archive) => {
    archive.slots[1] = bookmark(lost.opening(), 2);
  });
  assert.equal(next, stored);
  assert.deepEqual(next.slots[0], { save: lost.opening(), time: 1 });
  assert.deepEqual(next.slots[1], { save: lost.opening(), time: 2 });
});
