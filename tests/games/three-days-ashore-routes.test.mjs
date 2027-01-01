import assert from "node:assert/strict";
import test from "node:test";
import {
  accords,
  advance,
  opening,
  replayCampaign,
  startDecade,
  startLetter,
  startSecond,
  startThird,
  startWeave,
  startYear,
} from "../../src/games/three-days-ashore/campaign.ts";
import {
  collected,
  emptyLibrary,
  letterMemory,
  rememberProofs,
  timeline,
  yearMemory,
} from "../../src/games/three-days-ashore/checkpoints.ts";
import { plans } from "../../src/games/three-days-ashore/rules.ts";
import { completeSet } from "../../src/games/three-days-ashore/weave.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";

// One playable sequence per ending. Each new story starts only with the facts
// earned by earlier runs. A repeated graduation changes the next handover.
test("A blank library reaches every ending, including after a rewind and backup restore", () => {
  const book = emptyLibrary(),
    records = [];
  function remember(id) {
    if (!records.includes(id)) records.push(id);
  }
  function finish(run, path) {
    const steps = path.split(" ");
    const joint = collected(records, book.proofs).length === 3;
    for (const id of steps) {
      run = advance(run, id, records, joint);
      assert.ok(run, id + " in " + path);
      if (run.save.plan) remember(run.save.plan);
    }
    const ending = steps.at(-1);
    assert.equal(run.accord, ending, path);
    const stops = timeline(run.save, ending);
    for (const stop of stops)
      assert.deepEqual(
        replayCampaign(stop.before.save),
        stop.before,
        ending + " / " + stop.label,
      );
    assert.deepEqual(advance(stops.at(-1).before, ending), run);
    remember(ending);
    book.routes[ending] = run.save;
    rememberProofs(book, run.save);
  }
  finish(
    opening([]),
    "tower bellhouse landHorn wait wait wait hold startStorm flats standby standby refuge startCouncil shoreVoice vote listen watch",
  );
  finish(
    opening([]),
    "wharf pilot bellhouse bowHorn wait wait hold startStorm sound standby standby refuge startCouncil boatVoice vote listen crossing",
  );
  finish(
    opening([]),
    "wharf pilot bellhouse bowHorn wait wait hold startStorm sound shareFlag standby refuge startCouncil boatVoice shoreVoice vote duet",
  );
  finish(
    opening([]),
    "wharf parcel dispatch promise tower repair hold startStorm radio signal ferry refuge startCouncil keeper captains vote beacon",
  );
  finish(
    opening([]),
    "wharf parcel dispatch report audit wait inquiry startStorm crosscheck trace ferry refuge startCouncil clerk openLedger caretaker restitution",
  );
  finish(
    opening([]),
    "wharf tower repair shore dispatch wait relay startStorm signal shelterCheck oldRoad chain startCouncil captains caretaker vote mutual",
  );
  finish(
    opening([]),
    "clinic dispatch shelter reserve wait wait medical startStorm lift shelterCheck oldRoad ward startCouncil doctor caretaker vote essential",
  );
  finish(
    opening([]),
    "wharf dispatch audit wait wait wait inquiry startStorm crosscheck oldRoad standby refuge startCouncil openLedger caretaker vote accountable",
  );
  finish(
    opening([]),
    "wharf pilot survey dispatch wait wait passage startStorm channel standby standby route startCouncil chart vote listen measured",
  );
  finish(
    opening([]),
    "wait wait wait wait wait wait hold startStorm oldRoad standby standby refuge startCouncil caretaker listen listen deferred",
  );
  finish(
    opening([]),
    "cot dispatch shelter wait wait wait hold startStorm locker standby standby refuge startCouncil doctor nightShift vote respite",
  );
  finish(
    opening([]),
    "knot tower survey wait wait wait hold startStorm mooring standby standby refuge startCouncil chart apprentice vote tandem",
  );
  finish(
    opening([]),
    "carbon dispatch wait wait wait wait hold startStorm oldRoad crosscheck press refuge startCouncil receipt openLedger vote returnPost",
  );
  finish(
    opening([]),
    "stitch dispatch shelter wait wait wait hold startStorm mattress manifest standby refuge startCouncil consent openLedger caretaker byName",
  );
  finish(
    opening([]),
    "docket dispatch wharf audit wait wait hold startStorm spool manifest standby refuge startCouncil caretaker redact vote byHour",
  );
  finish(
    startLetter(letterMemory(records, book)),
    "kitchen landing drawer retrace forwarding",
  );
  finish(
    startLetter(letterMemory(records, book)),
    "landing shoes stamps callSign keepsake",
  );
  finish(
    startLetter(letterMemory(records, book)),
    "stamps knots drawer auditSlip correction",
  );
  finish(
    startLetter(letterMemory(records, book)),
    "stamps knots shoes joinHands relayBook",
  );
  finish(
    startLetter(letterMemory(records, book)),
    "drawer kitchen knots privateTalk homecoming",
  );
  assert.ok(completeSet(records));
  finish(
    startWeave(),
    "shift window stub shift cloth air air stub answer bothLights",
  );
  finish(
    startYear(yearMemory(records, book)),
    "school inlet staff-school lamp-school nightSchool",
  );
  finish(
    startYear(yearMemory(records, book)),
    "pier inlet staff-inlet lamp-inlet newPilot",
  );
  finish(
    startYear(yearMemory(records, book)),
    "inlet school staff-inlet lamp-pier islandPost",
  );
  finish(
    startYear(yearMemory(records, book)),
    "school pier staff-pier chainLights islandLoop",
  );
  finish(
    startYear(yearMemory(records, book)),
    "pier inlet staff-pier lamp-inlet reserveBoat",
  );
  finish(
    startSecond(book.routes.nightSchool.year, "nightSchool"),
    "school hall resident stay careClass",
  );
  finish(
    startSecond(book.routes.newPilot.year, "newPilot"),
    "inlet deck resident sail chartClass",
  );
  finish(
    startSecond(book.routes.islandPost.year, "islandPost"),
    "pier loan borrowCrew raise stampClass",
  );
  finish(
    startSecond(book.routes.islandLoop.year, "islandLoop"),
    "school deck alumni sail roaming",
  );
  finish(
    startSecond(book.routes.reserveBoat.year, "reserveBoat"),
    "inlet shed borrowCrew drill watchClass",
  );
  finish(
    startSecond(book.routes.reserveBoat.year, "reserveBoat"),
    "school loan self pack satchel",
  );
  finish(
    startThird(book.routes.careClass.second, "careClass"),
    "man leave teach shoreDesk",
  );
  finish(
    startThird(book.routes.chartClass.second, "chartClass"),
    "yan leave direct tideLine",
  );
  finish(
    startThird(book.routes.stampClass.second, "stampClass"),
    "man repayShift walk footLine",
  );
  finish(
    startThird(book.routes.roaming.second, "roaming"),
    "pair leave relay circleLine",
  );
  finish(
    startThird(book.routes.watchClass.second, "watchClass"),
    "yan coach fog fogLine",
  );
  finish(
    startThird(book.routes.satchel.second, "satchel"),
    "man coach visit doorClass",
  );
  finish(
    startSecond(book.routes.islandPost.year, "islandPost"),
    "pier loan borrowCrew exchange stampClass",
  );
  finish(
    startThird(book.routes.stampClass.second, "stampClass"),
    "pair leave swap twinLine",
  );
  finish(
    startDecade(book.routes.shoreDesk.third, "shoreDesk"),
    "school pier homeEarly shareWatch rollCall",
  );
  finish(
    startDecade(book.routes.tideLine.third, "tideLine"),
    "inlet school homeEarly shareWatch returnSail",
  );
  finish(
    startDecade(book.routes.footLine.third, "footLine"),
    "pier school homeEarly supper doorBell",
  );
  finish(
    startDecade(book.routes.twinLine.third, "twinLine"),
    "pier school inlet shareWatch lastKnot",
  );
  finish(
    startDecade(book.routes.fogLine.third, "fogLine"),
    "pier inlet homeEarly cover leaveBook",
  );
  finish(
    startDecade(book.routes.doorClass.third, "doorClass"),
    "inlet pier homeEarly supper familyTable",
  );

  assert.deepEqual(
    new Set(records),
    new Set([...Object.keys(plans), ...Object.keys(accords)]),
  );
  const data = {
    "three-days-ashore:classic:records": records,
    "three-days-ashore:classic:checkpoints": book,
  };
  assert.deepEqual(
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00Z",
        data,
      }),
    ).data,
    data,
  );
});
