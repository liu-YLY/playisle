import { cargoNote } from "../../src/games/three-days-ashore/later.ts";
import { lockedNote } from "../../src/games/three-days-ashore/reader.ts";
import {
  afterTen,
  farewells,
} from "../../src/games/three-days-ashore/decade.ts";
import { futures, handovers } from "../../src/games/three-days-ashore/third.ts";
import {
  contracts,
  replies,
} from "../../src/games/three-days-ashore/second.ts";
import {
  districts,
  winters,
  yearEnd,
} from "../../src/games/three-days-ashore/after.ts";
import {
  atlas,
  contacts,
  hornNote,
  possessions,
} from "../../src/games/three-days-ashore/island.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  planLock,
  plans,
  replay,
} from "../../src/games/three-days-ashore/rules.ts";
import {
  advance,
  choices,
  fromArchive,
  fuel,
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
import { parseBackup } from "../../src/platform/storage/backup.ts";

test("Each ending is reachable with an outing schedule that supports it", () => {
  const schedules = {
    relay: ["wharf", "tower", "repair", "shore", "dispatch", "wait"],
    passage: ["wharf", "pilot", "survey", "dispatch", "audit", "wait"],
    inquiry: ["wharf", "dispatch", "audit", "tower", "repair", "wait"],
    medical: ["clinic", "dispatch", "shelter", "reserve", "wait", "wait"],
    hold: Array(6).fill("wait"),
  };
  assert.deepEqual(Object.keys(schedules), Object.keys(plans));
  for (const [ending, history] of Object.entries(schedules)) {
    const run = replay(history);
    assert.ok(run, ending);
    assert.equal(planLock(run, ending), "", ending);
  }
  const wait = replay(schedules.hold);
  assert.deepEqual(
    Object.keys(plans).filter((id) => !planLock(wait, id)),
    ["hold"],
  );
});

test("Giving fuel to the clinic limits sailing until a reserve can be arranged", () => {
  assert.equal(replay(["survey"]), null);
  assert.equal(replay(["tower", "wharf", "wharf"]), null);
  const spent = ["clinic", "tower", "survey", "shelter", "dispatch"];
  const short = replay([...spent, "wait"]);
  assert.equal(short.fuel, 0);
  assert.ok(planLock(short, "passage"));
  assert.ok(planLock(short, "medical"));
  const withReserve = replay([...spent, "reserve"]);
  assert.equal(withReserve.fuel, 1);
  assert.equal(planLock(withReserve, "passage"), "");
  assert.equal(planLock(withReserve, "medical"), "");
});

test("Backup round-trips the decision history and archived endings", () => {
  const current = "three-days-ashore:classic:run";
  const records = "three-days-ashore:classic:records";
  const data = {
    [current]: { history: ["wharf", "tower", "repair"] },
    [records]: ["medical"],
  };
  const load = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00.000Z",
        data,
      }),
    );
  assert.deepEqual(load().data, data);
  data[current].history = ["wharf", "repair"];
  assert.throws(load, /损坏/);
  data[current].history = ["wharf"];
  data[records] = ["medical", "medical"];
  assert.throws(load, /损坏/);
});

const relayHistory = ["wharf", "tower", "repair", "shore", "dispatch", "wait"];
const medicalHistory = [
  "clinic",
  "dispatch",
  "shelter",
  "reserve",
  "wait",
  "wait",
];
const inquiryHistory = ["wharf", "dispatch", "audit", "wait", "wait", "wait"];
const passageHistory = ["wharf", "pilot", "survey", "dispatch", "wait", "wait"];
const holdHistory = Array(6).fill("wait");
const runOptions = (run) =>
  choices(run)
    .filter(({ reason }) => !reason)
    .map(({ id }) => id);
function play(run, ...moves) {
  for (const move of moves) {
    run = advance(run, move);
    assert.ok(run, move);
  }
  return run;
}

test("Each first-chapter handoff opens different routes and carries a full story to an accord", () => {
  const routes = [
    [
      relayHistory,
      "relay",
      "signal",
      "lift",
      ["signal", "shelterCheck", "oldRoad", "chain"],
      ["captains", "caretaker", "vote", "mutual"],
    ],
    [
      medicalHistory,
      "medical",
      "lift",
      "signal",
      ["lift", "shelterCheck", "oldRoad", "ward"],
      ["doctor", "caretaker", "vote", "essential"],
    ],
    [
      inquiryHistory,
      "inquiry",
      "crosscheck",
      "signal",
      ["crosscheck", "oldRoad", "standby", "refuge"],
      ["openLedger", "caretaker", "vote", "accountable"],
    ],
    [
      passageHistory,
      "passage",
      "channel",
      "lift",
      ["channel", "standby", "standby", "route"],
      ["chart", "vote", "listen", "measured"],
    ],
    [
      holdHistory,
      "hold",
      "oldRoad",
      "channel",
      ["oldRoad", "standby", "standby", "refuge"],
      ["caretaker", "listen", "listen", "deferred"],
    ],
  ];
  for (const [history, plan, open, closed, storm, council] of routes) {
    const first = play(opening(history), plan);
    assert.deepEqual(replayCampaign(first.save), first, plan);
    const second = play(first, "startStorm");
    assert.ok(runOptions(second).includes(open), plan);
    assert.ok(!runOptions(second).includes(closed), plan);
    const next = play(second, ...storm);
    assert.deepEqual(replayCampaign(next.save), next, plan);
    const third = play(next, "startCouncil", ...council.slice(0, 2));
    assert.deepEqual(replayCampaign(third.save), third, plan);
    assert.equal(play(third, ...council.slice(2)).accord, council.at(-1), plan);
  }
});

test("Borrowed fuel in the same first-chapter route can change the final choices", () => {
  const history = ["wharf", "tower", "repair", "shore", "pilot", "reserve"];
  const start = play(
    opening(history),
    "relay",
    "startStorm",
    "signal",
    "shelterCheck",
  );
  const options = (move) =>
    runOptions(
      play(
        start,
        move,
        "chain",
        "startCouncil",
        "captains",
        "caretaker",
        "vote",
      ),
    );
  assert.ok(!options("oldRoad").includes("mutual"));
  assert.ok(options("settleOil").includes("mutual"));
});

test("Backups resume cross-chapter choices and reject forged or premature transitions", () => {
  const runKey = "three-days-ashore:classic:run";
  const records = "three-days-ashore:classic:records";
  const run = play(
    opening(relayHistory),
    "relay",
    "startStorm",
    "signal",
    "shelterCheck",
    "standby",
    "chain",
    "startCouncil",
    "captains",
  );
  const data = { [runKey]: run.save, [records]: ["relay", "measured"] };
  const load = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00.000Z",
        data,
      }),
    ).data;
  assert.deepEqual(load(), data);
  data[runKey] = { ...run.save, plan: "medical" };
  assert.throws(load, /损坏/);
  data[runKey] = { ...run.save, storm: ["signal"] };
  assert.throws(load, /损坏/);
  data[runKey] = fromArchive("medical").save;
  assert.throws(load, /损坏/);
  data[records] = ["medical"];
  assert.deepEqual(load(), data);
  assert.deepEqual(replayCampaign(data[runKey]).save.history, []);
});

test("A dispatched boat consumes fuel at handoff and the storm grant arrives once", () => {
  const openingRun = opening(passageHistory);
  const sent = play(openingRun, "passage");
  assert.equal(fuel(sent), openingRun.firstFuel - 1);
  const storm = play(sent, "startStorm");
  assert.equal(fuel(storm), openingRun.firstFuel);
  assert.equal(fuel(replayCampaign(storm.save)), fuel(storm));
  assert.equal(fuel(fromArchive("medical")), 2);
});

test("Medical contact survives a different storm handoff", () => {
  const history = ["dispatch", "shelter", "wait", "wait", "wait", "wait"];
  const council = play(
    opening(history),
    "hold",
    "startStorm",
    "lift",
    "standby",
    "standby",
    "refuge",
    "startCouncil",
  );
  assert.ok(runOptions(council).includes("doctor"));
  assert.equal(
    play(council, "doctor", "caretaker", "vote", "essential").accord,
    "essential",
  );
});

test("Council repayment preserves all three hearing turns across a save", () => {
  const history = ["wharf", "tower", "repair", "shore", "pilot", "reserve"];
  const start = play(
    opening(history),
    "relay",
    "startStorm",
    "signal",
    "shelterCheck",
    "standby",
    "chain",
    "startCouncil",
  );
  const paid = play(start, "captains", "caretaker", "repay");
  assert.ok(!runOptions(paid).includes("repay"));
  const ready = play(replayCampaign(paid.save), "vote");
  assert.deepEqual(replayCampaign(ready.save), ready);
  assert.equal(play(ready, "mutual").accord, "mutual");
  assert.equal(
    replayCampaign({
      ...ready.save,
      council: ["captains", "caretaker", "vote", "listen"],
    }),
    null,
  );
});

test("The same cargo clue leads to mutually exclusive witnesses and two agreements", () => {
  const clue = play(opening([]), "wharf", "parcel", "dispatch");
  const privateRun = play(clue, "promise");
  assert.equal(advance(privateRun, "report"), null);
  const sealed = play(clue, "report");
  assert.equal(advance(sealed, "promise"), null);
  const cases = [
    [
      privateRun,
      ["tower", "repair", "hold"],
      "radio",
      "keeper",
      "clerk",
      ["captains", "vote", "beacon"],
    ],
    [
      sealed,
      ["audit", "wait", "inquiry"],
      "crosscheck",
      "clerk",
      "keeper",
      ["openLedger", "caretaker", "restitution"],
    ],
  ];
  for (const [start, rest, first, witness, other, last] of cases) {
    const next = play(start, ...rest, "startStorm");
    assert.equal(advance(next, "ferry"), null);
    const located = play(next, first, first === "radio" ? "signal" : "trace");
    const storm = play(replayCampaign(located.save), "ferry");
    assert.equal(fuel(storm), fuel(located) - 1);
    const council = play(storm, "refuge", "startCouncil");
    assert.equal(advance(council, other), null);
    const heard = play(council, witness);
    assert.equal(play(replayCampaign(heard.save), ...last).accord, last.at(-1));
    const missed = play(
      located,
      "standby",
      "refuge",
      "startCouncil",
      witness,
      ...last.slice(0, 2),
    );
    assert.equal(advance(missed, last.at(-1)), null);
  }
});

test("One reed opens one site. Trading the field evidence changes the second witness and ending", () => {
  const base = play(opening([]), "wharf", "pilot", "tower", "bellhouse");
  assert.ok(possessions(base.save).some(([name]) => name === "铜簧"));
  for (const [give, other, site, probe, trade, witness, partner, ending] of [
    [
      "landHorn",
      "bowHorn",
      "听潮滩",
      "flats",
      "shareLog",
      "shoreVoice",
      "boatVoice",
      "watch",
    ],
    [
      "bowHorn",
      "landHorn",
      "北汊",
      "sound",
      "shareFlag",
      "boatVoice",
      "shoreVoice",
      "crossing",
    ],
  ]) {
    const gifted = play(base, give);
    assert.equal(advance(gifted, other), null);
    assert.ok(atlas(gifted).some((loc) => loc.place === site));
    const storm = play(gifted, "wait", "hold", "startStorm");
    assert.equal(advance(storm, trade), null);
    const tested = play(storm, probe);
    assert.equal(fuel(storm) - fuel(tested), probe === "sound" ? 1 : 0);
    const alone = play(tested, "standby", "standby", "refuge", "startCouncil");
    assert.equal(advance(alone, partner), null);
    assert.equal(play(alone, witness, "vote", "listen", ending).accord, ending);
    const reunited = play(tested, trade);
    assert.equal(advance(reunited, trade), null);
    const saved = replayCampaign(reunited.save);
    assert.deepEqual(saved, reunited);
    const both = play(
      saved,
      "standby",
      "refuge",
      "startCouncil",
      partner,
      witness,
      "vote",
    );
    assert.equal(play(both, "duet").accord, "duet");
  }
});

test("A forged transfer or free sailing cannot be replayed", () => {
  const history = [
    "wharf",
    "pilot",
    "bellhouse",
    "bowHorn",
    "clinic",
    "shelter",
  ];
  const storm = play(opening(history), "medical", "startStorm", "lift");
  assert.equal(fuel(storm), 0);
  assert.equal(advance(storm, "sound"), null);
  assert.equal(replayCampaign({ ...storm.save, storm: ["shareFlag"] }), null);
  assert.equal(
    replayCampaign({
      ...storm.save,
      history: [...history.slice(0, 4), "landHorn", "tower"],
    }),
    null,
  );
});

test("Rewinding restores the exact pre-choice inventory, fuel and contacts", () => {
  const original = play(
    opening(["tower", "wharf", "pilot", "bellhouse"]),
    "landHorn",
    "wait",
    "hold",
    "startStorm",
    "flats",
    "shareLog",
    "standby",
    "refuge",
    "startCouncil",
    "shoreVoice",
    "boatVoice",
    "vote",
    "duet",
  );
  const stops = timeline(original.save, original.accord);
  assert.deepEqual(
    stops
      .map((s) => s.chapter)
      .filter((c, i, all) => i === 0 || c !== all[i - 1]),
    [1, 2, 3],
  );
  const rewind = stops.find((s) => s.before.save.history.length === 4).before;
  assert.ok(runOptions(rewind).includes("bowHorn"));
  assert.equal(rewind.save.storm, undefined);
  const alternate = play(
    rewind,
    "bowHorn",
    "wait",
    "hold",
    "startStorm",
    "sound",
    "standby",
    "standby",
    "refuge",
    "startCouncil",
    "boatVoice",
    "vote",
    "listen",
    "crossing",
  );
  assert.equal(alternate.accord, "crossing");
  assert.equal(fuel(original) - fuel(alternate), 1);
  assert.equal(original.accord, "duet");
  assert.equal(stops.at(-1).before.accord, undefined);
  assert.deepEqual(stops.at(-1).before.save, original.save);
});

test("Checkpoint backups verify slot and ending histories, including archive-only starts", () => {
  const records = "three-days-ashore:classic:records";
  const checkpoints = "three-days-ashore:classic:checkpoints";
  const book = emptyLibrary();
  const data = { [records]: ["hold", "deferred", "duet"], [checkpoints]: book };
  const load = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00Z",
        data,
      }),
    ).data;
  const run = play(
    fromArchive("hold"),
    "standby",
    "standby",
    "standby",
    "refuge",
    "startCouncil",
    "listen",
    "listen",
    "listen",
  );
  book.slots[0] = { save: run.save, time: 1 };
  book.previous = { save: { history: ["wharf"] }, time: 2 };
  book.routes.deferred = run.save;
  assert.deepEqual(load(), data);
  assert.equal(timeline(run.save)[0].chapter, 2);
  book.routes.duet = run.save;
  assert.throws(load, /损坏/);
  delete book.routes.duet;
  data[records] = ["deferred"];
  assert.throws(load, /损坏/);
  data[records] = ["hold", "deferred"];
  book.slots[2] = { save: { history: ["landHorn"] }, time: 3 };
  assert.throws(load, /损坏/);
});

test("Collected endings open distinct first shifts, with evidence and testimony tied to this run", () => {
  for (const [source, lead, visits, storm, voice, ally, ending] of [
    [
      "essential",
      "cot",
      ["dispatch", "shelter"],
      ["locker"],
      "nightShift",
      "doctor",
      "respite",
    ],
    [
      "crossing",
      "knot",
      ["tower", "survey"],
      ["mooring"],
      "apprentice",
      "chart",
      "tandem",
    ],
    [
      "beacon",
      "carbon",
      ["dispatch"],
      ["oldRoad", "crosscheck", "press"],
      "receipt",
      "openLedger",
      "returnPost",
    ],
  ]) {
    const start = opening([]);
    assert.equal(advance(start, lead, ["hold"]), null);
    const first = advance(start, lead, [source]);
    assert.ok(first);
    assert.equal(advance(first, lead, [source]), null);
    const rain = play(
      first,
      ...visits,
      ...Array(5 - visits.length).fill("wait"),
      "hold",
      "startStorm",
    );
    const missed = play(
      rain,
      "standby",
      "standby",
      "standby",
      "refuge",
      "startCouncil",
    );
    assert.equal(advance(missed, voice), null);
    if (lead === "carbon") assert.equal(advance(rain, "press"), null);
    const proof = play(
      rain,
      ...storm,
      ...Array(3 - storm.length).fill("standby"),
      "refuge",
      "startCouncil",
    );
    const finish = play(
      replayCampaign(proof.save),
      voice,
      ally,
      "vote",
      ending,
    );
    assert.equal(finish.accord, ending);
    const stops = timeline(finish.save, ending);
    assert.deepEqual(stops[0].before, start);
    const fork = stops.find((s) => s.before.save.council?.length === 0).before;
    const quiet = play(fork, "listen", "listen", "listen");
    assert.equal(advance(quiet, ending), null);
    assert.equal(advance(quiet, "deferred").accord, "deferred");
    const book = emptyLibrary();
    book.routes[ending] = finish.save;
    book.slots[0] = { time: 1, save: proof.save };
    const data = {
      "three-days-ashore:classic:checkpoints": book,
      "three-days-ashore:classic:records": [source, "hold", ending],
    };
    const restore = () =>
      parseBackup(
        JSON.stringify({
          format: "playisle",
          version: 1,
          createdAt: "2026-12-31T00:00:00Z",
          data,
        }),
      );
    assert.deepEqual(restore().data, data);
    data["three-days-ashore:classic:records"].shift();
    assert.throws(restore, /损坏/);
  }
});

test("Recovered evidence survives deletion of its old slot and must match a replayable investigation", () => {
  const book = emptyLibrary();
  const proof = play(
    opening(["cot", "dispatch", "shelter", "wait", "wait", "wait"]),
    "hold",
    "startStorm",
    "locker",
  ).save;
  const records = ["essential", "watch", "tandem", "accountable", "returnPost"];
  book.slots[0] = { save: proof, time: 1 };
  assert.equal(rememberProofs(book, opening([]).save), true);
  book.slots[0] = null;
  assert.deepEqual(collected(records, book.proofs), ["cot", "knot", "carbon"]);
  const data = {
    "three-days-ashore:classic:records": records,
    "three-days-ashore:classic:checkpoints": book,
    "three-days-ashore:classic:run": { history: ["rivet"] },
  };
  const restore = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00Z",
        data,
      }),
    );
  assert.deepEqual(restore().data, data);
  book.proofs.cot = { ...proof, storm: [] };
  assert.throws(restore, /损坏/);
  delete book.proofs;
  assert.throws(restore, /损坏/);
});

test("Each pair leads to its own fragment and two incompatible decisions about the names", () => {
  for (const [id, visits, event] of [
    ["stitch", ["dispatch", "shelter"], "mattress"],
    ["rivet", ["wharf", "pilot"], "cleat"],
    ["docket", ["dispatch", "wharf", "audit"], "spool"],
  ]) {
    const start = opening([]);
    assert.equal(advance(start, id), null);
    const run = advance(start, id, [], true);
    const rain = play(
      run,
      ...visits,
      ...Array(5 - visits.length).fill("wait"),
      "hold",
      "startStorm",
    );
    assert.equal(advance(rain, "manifest"), null);
    const missed = play(
      rain,
      event,
      "standby",
      "standby",
      "refuge",
      "startCouncil",
    );
    assert.equal(advance(missed, "consent"), null);
    const council = play(
      rain,
      event,
      "manifest",
      "standby",
      "refuge",
      "startCouncil",
    );
    const signed = play(council, "consent");
    assert.equal(advance(signed, "redact"), null);
    const done = play(signed, "openLedger", "caretaker", "byName");
    const stops = timeline(done.save, done.accord);
    assert.deepEqual(stops[0].before, start);
    const fork = stops.find(
      (stop) => stop.before.save.council?.length === 0,
    ).before;
    assert.deepEqual(fork, council);
    assert.equal(
      play(fork, "redact", "caretaker", "vote", "byHour").accord,
      "byHour",
    );
  }
});

test("The two night ferry endings open a playable letter even with no archived visits", () => {
  const book = emptyLibrary();
  assert.equal(letterMemory(["byName"], book), null);
  const start = startLetter(letterMemory(["byName", "byHour"], book));
  assert.deepEqual(runOptions(start), ["kitchen", "landing", "drawer"]);
  const revisit = play(start, "drawer", "kitchen", "landing", "retrace");
  assert.equal(play(revisit, "forwarding").accord, "forwarding");
  assert.equal(advance(start, "shoes"), null);
  assert.equal(
    replayCampaign({
      history: [],
      finale: { memory: [], steps: ["drawer", "drawer"] },
    }),
    null,
  );
  assert.equal(replayCampaign({ ...start.save, plan: "hold" }), null);
  assert.equal(
    replayCampaign({
      history: [],
      finale: { memory: [], steps: ["privateTalk"] },
    }),
    null,
  );
});

test("The same three objects yield different conclusions with testimony and the two Salt Pier choices", () => {
  const base = [
    "byHour",
    "byName",
    "essential",
    "watch",
    "accountable",
    "hold",
  ];
  const book = emptyLibrary();
  const routes = [
    [
      "cot",
      "dispatch",
      "shelter",
      "wait",
      "wait",
      "wait",
      "hold",
      "startStorm",
      "locker",
      "standby",
      "standby",
      "refuge",
      "startCouncil",
      "nightShift",
    ],
    [
      "knot",
      "tower",
      "survey",
      "wait",
      "wait",
      "wait",
      "hold",
      "startStorm",
      "mooring",
      "standby",
      "standby",
      "refuge",
      "startCouncil",
      "apprentice",
    ],
    [
      "carbon",
      "dispatch",
      "wait",
      "wait",
      "wait",
      "wait",
      "hold",
      "startStorm",
      "oldRoad",
      "crosscheck",
      "press",
      "refuge",
      "startCouncil",
      "receipt",
    ],
  ].map((route) =>
    play(advance(opening([]), route[0], base), ...route.slice(1)),
  );
  const visits = ["shoes", "knots", "stamps"];
  for (const run of routes)
    rememberProofs(book, timeline(run.save).at(-1).before.save);
  const past = play(startLetter(letterMemory(base, book)), ...visits);
  assert.deepEqual(runOptions(past), ["privateTalk"]);
  for (const run of routes) rememberProofs(book, run.save);
  const current = play(startLetter(letterMemory(base, book)), ...visits);
  assert.deepEqual(runOptions(current), ["privateTalk", "joinHands"]);
  for (const [source, method, end] of [
    ["beacon", "callSign", "keepsake"],
    ["restitution", "auditSlip", "correction"],
  ]) {
    const branch = play(
      startLetter(letterMemory([...base, source], book)),
      ...visits,
    );
    assert.deepEqual(runOptions(branch), ["privateTalk", method, "joinHands"]);
    assert.equal(play(branch, method, end).accord, end);
  }
  const complete = play(current, "joinHands", "relayBook");
  const trail = timeline(complete.save, complete.accord);
  assert.deepEqual(trail[3].before, current);
  assert.deepEqual(runOptions(replayCampaign(past.save)), ["privateTalk"]);
  book.routes.relayBook = complete.save;
  book.slots[0] = { time: 1, save: past.save };
  const data = {
    "three-days-ashore:classic:records": [...base, "relayBook"],
    "three-days-ashore:classic:run": current.save,
    "three-days-ashore:classic:checkpoints": book,
  };
  const load = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00Z",
        data,
      }),
    );
  assert.deepEqual(load().data, data);
  book.bonds.receipt = book.bonds.nightShift;
  assert.throws(load, /损坏/);
  delete book.bonds.receipt;
  assert.throws(load, /损坏/);
});

test("Every order and direction of the four comparisons can reach the last receipt", () => {
  let routes = 0;
  function check(run, pairs) {
    assert.equal(advance(run, "bothLights"), null);
    if (!pairs.length) {
      assert.equal(advance(run, "extraBoat"), null);
      const done = play(run, "answer", "bothLights");
      assert.equal(done.accord, "bothLights");
      assert.deepEqual(replayCampaign(done.save), { ...run, save: done.save });
      routes++;
      return;
    }
    for (const pair of pairs) {
      const others = pairs.filter((other) => other !== pair);
      check(play(run, ...pair), others);
      check(play(run, ...[...pair].reverse()), others);
    }
  }
  check(startWeave(), [
    ["cloth", "air"],
    ["air", "stub"],
    ["stub", "shift"],
    ["shift", "window"],
  ]);
  assert.equal(routes, 384);
});

test("Only five distinct epilogues permit restoring a valid final puzzle, including a half-pair", () => {
  const ids = [
    "homecoming",
    "keepsake",
    "correction",
    "relayBook",
    "forwarding",
  ];
  const book = emptyLibrary();
  const partial = play(startWeave(), "air", "stub", "stub");
  assert.equal(advance(partial, "air"), null);
  const full = play(
    partial,
    "shift",
    "window",
    "shift",
    "cloth",
    "air",
    "answer",
    "bothLights",
  );
  assert.deepEqual(timeline(full.save, full.accord)[3].before, partial);
  book.routes.bothLights = full.save;
  book.slots[2] = { time: 1, save: partial.save };
  const data = {
    "three-days-ashore:classic:records": [...ids, "bothLights"],
    "three-days-ashore:classic:run": partial.save,
    "three-days-ashore:classic:checkpoints": book,
  };
  const load = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00Z",
        data,
      }),
    );
  assert.deepEqual(load().data, data);
  book.routes.bothLights = partial.save;
  assert.throws(load, /损坏/);
  delete book.routes.bothLights;
  data["three-days-ashore:classic:records"] = ids.slice(1);
  assert.throws(load, /损坏/);
  for (const weave of [
    ["air", "window"],
    ["cloth", "cloth"],
    ["answer"],
    ["stub", "air", "air", "stub"],
  ])
    assert.equal(replayCampaign({ history: [], weave }), null);
  assert.equal(
    replayCampaign({
      history: [],
      weave: [],
      finale: { steps: [], memory: [] },
    }),
    null,
  );
});

const fiveLetters = [
  "homecoming",
  "keepsake",
  "correction",
  "relayBook",
  "forwarding",
];
const reopened = [...fiveLetters, "bothLights"];
test("A past witness needs a working agreement to staff a second winter service", () => {
  const book = emptyLibrary();
  const offer = (records) =>
    play(
      startYear(yearMemory(records, book)),
      "school",
      "inlet",
      "staff-school",
    );
  assert.equal(yearMemory(fiveLetters, book), null);
  const old = offer(reopened);
  assert.deepEqual(runOptions(old), ["lamp-school"]);
  assert.equal(advance(old, "chainLights"), null);
  const pledge = offer([...reopened, "crossing"]);
  assert.deepEqual(runOptions(pledge), ["lamp-school"]);
  const witness = play(
    opening(["knot", "tower", "survey", "wait", "wait", "wait"]),
    "hold",
    "startStorm",
    "mooring",
    "standby",
    "standby",
    "refuge",
    "startCouncil",
    "apprentice",
  );
  rememberProofs(book, witness.save);
  assert.deepEqual(runOptions(offer(reopened)), ["lamp-school"]);
  const helped = offer([...reopened, "crossing"]);
  assert.deepEqual(runOptions(helped), ["lamp-school", "lamp-inlet"]);
  const letters = (run) =>
    yearEnd(play(run, "lamp-school", "nightSchool").save.year, "nightSchool");
  assert.match(letters(pledge)[1].text, /外港找活/);
  assert.match(letters(helped)[1].text, /留下来教识图/);
  assert.deepEqual(replayCampaign(old.save), old);
  assert.deepEqual(runOptions(old), ["lamp-school"]);
});

test("A borrowed site needs the relay agreement and cannot take the single crew", () => {
  const book = emptyLibrary();
  const records = [...reopened, "tandem", "returnPost", "respite"];
  const summer = (ids) =>
    play(startYear(yearMemory(ids, book)), "school", "inlet");
  const base = summer(records);
  assert.equal(advance(base, "staff-pier"), null);
  assert.equal(advance(play(base, "staff-school"), "chainLights"), null);
  const complete = play(
    summer([...records, "mutual"]),
    "staff-school",
    "chainLights",
    "islandLoop",
  );
  assert.equal(
    districts(complete.save.year).every((site) => site.ready),
    true,
  );
  const stop = timeline(complete.save, complete.accord)[3];
  assert.equal(stop.chapter, 6);
  assert.equal(advance(play(stop.before, "lamp-inlet"), "islandLoop"), null);
  book.routes.islandLoop = complete.save;
  book.slots[1] = { save: stop.before.save, time: 1 };
  const data = {
    "three-days-ashore:classic:records": [...records, "mutual", "islandLoop"],
    "three-days-ashore:classic:checkpoints": book,
    "three-days-ashore:classic:run": base.save,
  };
  const load = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00Z",
        data,
      }),
    );
  assert.deepEqual(load().data, data);
  data["three-days-ashore:classic:records"] = records;
  assert.throws(load, /损坏/);
  delete book.routes.islandLoop;
  assert.throws(load, /损坏/);
  book.slots[1] = null;
  assert.deepEqual(load().data, data);
  assert.equal(replayCampaign({ ...base.save, weave: [] }), null);
  assert.equal(
    replayCampaign({
      history: [],
      year: { legacy: [], steps: ["school", "school"] },
    }),
    null,
  );
});

test("All reachable winter schedules can finish, with watch opening the emergency boat", () => {
  const endings = new Set();
  function walk(run) {
    const options = runOptions(run);
    assert.ok(options.length);
    for (const id of options) {
      const child = play(run, id);
      if (child.accord) {
        assert.equal(yearEnd(child.save.year, child.accord).length, 3);
        endings.add(child.accord);
      } else walk(child);
    }
  }
  walk(startYear([]));
  const rich = yearMemory(
    [...reopened, "respite", "returnPost", "tandem", "duet", "watch"],
    emptyLibrary(),
  );
  walk(startYear(rich));
  assert.deepEqual(endings, new Set(Object.keys(winters)));
  assert.equal(
    advance(
      play(startYear([]), "pier", "school", "staff-pier", "lamp-pier"),
      "reserveBoat",
    ),
    null,
  );
});

test("The same reply inherits the actual construction order, crew, direct service and emergency base", () => {
  const legacy = ["watch"];
  const from = (a, b, staff, lamp, winter) => {
    const done = play(
      startYear(legacy),
      a,
      b,
      "staff-" + staff,
      "lamp-" + lamp,
      winter,
    );
    return play(startSecond(done.save.year, winter), "pier");
  };
  const early = from("pier", "school", "pier", "pier", "islandPost");
  const late = from("school", "pier", "school", "school", "nightSchool");
  const absent = from("school", "inlet", "school", "school", "nightSchool");
  const base = from("pier", "school", "pier", "pier", "reserveBoat");
  assert.deepEqual(runOptions(early), ["hall", "deck"]);
  assert.deepEqual(runOptions(late), ["hall"]);
  assert.deepEqual(runOptions(absent), ["loan"]);
  assert.deepEqual(runOptions(base), ["hall", "shed"]);
  assert.deepEqual(runOptions(play(early, "hall")), [
    "self",
    "resident",
    "alumni",
  ]);
  assert.deepEqual(runOptions(play(late, "hall")), ["self", "borrowCrew"]);
  const borrowed = play(late, "hall", "borrowCrew");
  const help = play(borrowed, "exchange", "stampClass");
  const stay = play(borrowed, "stay", "stampClass");
  assert.match(replies(help.save.second, help.accord)[0].text, /我终于补休/);
  assert.doesNotMatch(
    replies(stay.save.second, stay.accord)[0].text,
    /我终于补休/,
  );
  assert.equal(
    advance(play(early, "deck", "resident", "sail"), "roaming"),
    null,
  );
  assert.equal(
    advance(play(base, "shed", "resident", "drill"), "watchClass").accord,
    "watchClass",
  );
});

test("A second-year backup keeps the original letters after another first year replaces the gallery route", () => {
  const first = play(
    startYear([]),
    "school",
    "inlet",
    "staff-school",
    "lamp-school",
    "nightSchool",
  );
  const replaced = play(
    startYear([]),
    "pier",
    "school",
    "staff-school",
    "lamp-school",
    "nightSchool",
  );
  const finish = play(
    startSecond(first.save.year, first.accord),
    "pier",
    "loan",
    "borrowCrew",
    "raise",
    "stampClass",
  );
  const stop = timeline(finish.save, finish.accord)[2];
  assert.equal(stop.chapter, 7);
  assert.deepEqual(stop.before.save.second.steps, ["pier", "loan"]);
  const book = emptyLibrary();
  book.routes.nightSchool = replaced.save;
  book.routes.stampClass = finish.save;
  book.slots[1] = { time: 1, save: stop.before.save };
  const data = {
    "three-days-ashore:classic:records": [
      ...reopened,
      "nightSchool",
      "stampClass",
    ],
    "three-days-ashore:classic:checkpoints": book,
    "three-days-ashore:classic:run": stop.before.save,
  };
  const restore = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00Z",
        data,
      }),
    );
  assert.deepEqual(restore().data, data);
  const state = stop.before.save.second;
  assert.deepEqual(state.first, first.save.year);
  assert.equal(
    replayCampaign({
      history: [],
      second: { ...state, first: replaced.save.year },
    }),
    null,
  );
  assert.equal(
    replayCampaign({ history: [], second: { ...state, winter: "islandLoop" } }),
    null,
  );
  assert.equal(
    replayCampaign({
      history: [],
      second: { ...state, first: { legacy: [], steps: [] } },
    }),
    null,
  );
  assert.equal(
    replayCampaign({ ...stop.before.save, year: first.save.year }),
    null,
  );
  data["three-days-ashore:classic:records"] = [
    ...reopened,
    "newPilot",
    "stampClass",
  ];
  delete book.routes.nightSchool;
  assert.throws(restore, /损坏/);
});

test("Every available path from plain and fully supported first years reaches graduation", () => {
  const endings = new Set();
  const seen = new Set(),
    inherited = new Set();
  const decades = new Set(),
    reached = new Set();
  function visit(run) {
    if (run.accord) {
      reached.add(run.accord);
      return;
    }
    const options = runOptions(run);
    assert.ok(options.length);
    for (const id of options) visit(play(run, id));
  }
  function inherit(run) {
    if (run.accord) {
      inherited.add(run.accord);
      const { steps, second } = run.save.third;
      const key = [
        run.accord,
        steps[0],
        steps[1],
        second.steps[2],
        second.first.legacy.length,
      ].join("/");
      if (!decades.has(key)) {
        decades.add(key);
        visit(startDecade(run.save.third, run.accord));
      }
      return;
    }
    const choices = runOptions(run);
    assert.ok(choices.length);
    for (const id of choices) inherit(play(run, id));
  }
  function walk(run) {
    if (run.accord) {
      if (run.save.year) walk(startSecond(run.save.year, run.accord));
      else {
        endings.add(run.accord);
        const { winter, steps, first } = run.save.second;
        const key = [
          winter,
          ...steps,
          first.steps.includes(steps[0]),
          run.accord,
        ].join("/");
        if (!seen.has(key)) {
          seen.add(key);
          inherit(startThird(run.save.second, run.accord));
        }
        assert.equal(replies(run.save.second, run.accord).length, 3);
      }
      return;
    }
    const choices = runOptions(run);
    assert.ok(choices.length);
    for (const id of choices) walk(play(run, id));
  }
  walk(startYear([]));
  walk(
    startYear(
      yearMemory(
        [...reopened, "respite", "returnPost", "tandem", "duet", "watch"],
        emptyLibrary(),
      ),
    ),
  );
  assert.deepEqual(endings, new Set(Object.keys(contracts)));
  assert.deepEqual(inherited, new Set(Object.keys(handovers)));
  assert.deepEqual(reached, new Set(Object.keys(farewells)));
});

test("The same postal diploma leads to a shared line or a night school depending on the autumn assignment", () => {
  const first = play(
    startYear([]),
    "school",
    "inlet",
    "staff-school",
    "lamp-school",
    "nightSchool",
  );
  const course = play(
    startSecond(first.save.year, first.accord),
    "pier",
    "loan",
    "borrowCrew",
  );
  const raised = play(course, "raise", "stampClass");
  const exchanged = play(course, "exchange", "stampClass");
  const start = (run) => startThird(run.save.second, run.accord);
  assert.equal(advance(start(raised), "pair"), null);
  assert.equal(advance(play(start(exchanged), "man", "leave"), "teach"), null);
  const desk = play(start(raised), "man", "repayShift", "teach", "shoreDesk");
  const twin = play(start(exchanged), "pair", "leave", "swap", "twinLine");
  assert.match(futures(desk.save.third, desk.accord)[0].text, /补休单/);
  const stop = timeline(twin.save, twin.accord)[2];
  assert.equal(stop.chapter, 8);
  assert.equal(play(stop.before, "swap", "twinLine").accord, "twinLine");
  const book = emptyLibrary();
  book.routes.stampClass = raised.save;
  book.routes.twinLine = twin.save;
  book.slots[0] = { time: 1, save: stop.before.save };
  const data = {
    "three-days-ashore:classic:records": [
      ...reopened,
      "nightSchool",
      "stampClass",
      "twinLine",
    ],
    "three-days-ashore:classic:checkpoints": book,
    "three-days-ashore:classic:run": stop.before.save,
  };
  const restore = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00Z",
        data,
      }),
    );
  assert.deepEqual(restore().data, data);
  const third = stop.before.save.third;
  for (const changes of [
    { contract: "roaming" },
    { second: raised.save.second },
    { second: course.save.second },
    { steps: ["pair", "leave", "relay"] },
  ])
    assert.equal(
      replayCampaign({ history: [], third: { ...third, ...changes } }),
      null,
    );
  assert.equal(
    replayCampaign({ ...stop.before.save, second: raised.save.second }),
    null,
  );
  delete book.routes.stampClass;
  data["three-days-ashore:classic:records"].splice(-2, 1, "satchel");
  assert.throws(restore, /损坏/);
});
test("First-year rooms and winter routes still matter after identical graduation decisions", () => {
  const options = (other, winter) => {
    const first = play(
      startYear([]),
      "school",
      other,
      "staff-school",
      "lamp-school",
      winter,
    );
    const school = play(
      startSecond(first.save.year, winter),
      "pier",
      other === "pier" ? "hall" : "loan",
      "self",
      "pack",
      "satchel",
    );
    return runOptions(
      play(startThird(school.save.second, school.accord), "man", "coach"),
    );
  };
  assert.ok(options("pier", "nightSchool").includes("teach"));
  assert.ok(!options("inlet", "nightSchool").includes("teach"));
  for (const winter of ["nightSchool", "reserveBoat"]) {
    const first = play(
      startYear(["watch"]),
      "school",
      "pier",
      "staff-school",
      "lamp-school",
      winter,
    );
    const school = play(
      startSecond(first.save.year, winter),
      "school",
      "hall",
      "resident",
      "stay",
      "careClass",
    );
    const choices = runOptions(
      play(startThird(school.save.second, school.accord), "yan", "coach"),
    );
    assert.equal(choices.includes("direct"), winter === "nightSchool");
  }
});

test("A remembered agreement, the last stop and the crew debt determine the final reunion", () => {
  const run = (pledges, teacher = "borrowCrew") => {
    const first = play(
      startYear(pledges),
      "school",
      "inlet",
      "staff-school",
      "chainLights",
      "islandLoop",
    );
    const second = play(
      startSecond(first.save.year, first.accord),
      "pier",
      "deck",
      teacher,
      "sail",
      "roaming",
    );
    return play(
      startThird(second.save.second, second.accord),
      "yan",
      "coach",
      "relay",
      "circleLine",
    );
  };
  const bonds = ["receipt", "returnPost", "apprentice", "crossing", "duet"];
  const third = run(bonds);
  const start = startDecade(third.save.third, third.accord);
  const late = play(start, "inlet", "pier");
  assert.deepEqual(runOptions(late), ["homeEarly"]);
  assert.equal(advance(play(late, "homeEarly"), "shareWatch"), null);
  assert.ok(
    runOptions(
      play(
        startDecade(run(bonds, "self").save.third, "circleLine"),
        "inlet",
        "pier",
        "homeEarly",
      ),
    ).includes("shareWatch"),
  );
  const early = play(start, "school", "pier");
  assert.equal(
    advance(play(early, "homeEarly", "shareWatch"), "lastKnot"),
    null,
  );
  const end = play(early, "inlet", "shareWatch", "lastKnot");
  assert.match(afterTen(end.save.decade, end.accord)[1].text, /销账章/);
  assert.match(
    afterTen(play(early, "inlet", "supper").save.decade, "familyTable")[1].text,
    /欠下/,
  );
  const supported = run([...bonds, "nightShift", "respite"]);
  assert.ok(
    runOptions(
      play(
        startDecade(supported.save.third, supported.accord),
        "inlet",
        "pier",
      ),
    ).includes("school"),
  );
  assert.equal(replayCampaign({ ...end.save, third: third.save.third }), null);
  for (const changes of [
    { line: "fogLine" },
    { steps: ["school", "school"] },
    { steps: ["pier", "inlet", "school", "shareWatch"] },
    { third: { ...third.save.third, steps: ["yan"] } },
  ])
    assert.equal(
      replayCampaign({
        history: [],
        decade: { ...end.save.decade, ...changes },
      }),
      null,
    );
});
test("A decade slot keeps its own third year after the same route is earned with another apprentice", () => {
  const first = play(
    startYear([]),
    "school",
    "inlet",
    "staff-school",
    "lamp-school",
    "nightSchool",
  );
  const second = play(
    startSecond(first.save.year, first.accord),
    "school",
    "hall",
    "resident",
    "stay",
    "careClass",
  );
  const graduate = startThird(second.save.second, second.accord);
  const one = play(graduate, "man", "leave", "walk", "footLine");
  const two = play(graduate, "yan", "coach", "walk", "footLine");
  const done = play(
    startDecade(one.save.third, one.accord),
    "school",
    "pier",
    "homeEarly",
    "shareWatch",
    "rollCall",
  );
  const stop = timeline(done.save, done.accord)[4];
  assert.equal(stop.chapter, 9);
  assert.equal(advance(stop.before, "rollCall").accord, "rollCall");
  assert.equal(
    advance(
      play(
        startDecade(two.save.third, two.accord),
        "school",
        "pier",
        "homeEarly",
        "shareWatch",
      ),
      "rollCall",
    ),
    null,
  );
  const book = emptyLibrary();
  book.routes.footLine = two.save;
  book.routes.rollCall = done.save;
  book.slots[0] = { time: 1, save: stop.before.save };
  const records = [
    ...reopened,
    "nightSchool",
    "careClass",
    "footLine",
    "rollCall",
  ];
  const data = {
    "three-days-ashore:classic:records": records,
    "three-days-ashore:classic:checkpoints": book,
    "three-days-ashore:classic:run": stop.before.save,
  };
  const restore = () =>
    parseBackup(
      JSON.stringify({
        format: "playisle",
        version: 1,
        createdAt: "2026-12-31T00:00:00Z",
        data,
      }),
    );
  assert.deepEqual(restore().data, data);
  delete book.routes.footLine;
  records.splice(-2, 1, "doorClass");
  assert.throws(restore, /损坏/);
});

test("The Salt Pier and horn advice respects remaining shifts, fuel and hearing slots", () => {
  const cargo = play(
    opening(["wharf", "parcel", "promise", "tower", "dispatch", "wait"]),
    "hold",
    "startStorm",
  );
  assert.match(cargoNote(play(cargo, "standby", "standby")), /只剩一轮/);
  const rescued = play(
    cargo,
    "radio",
    "ferry",
    "standby",
    "refuge",
    "startCouncil",
  );
  assert.match(cargoNote(play(rescued, "listen")), /议事轮次不够/);
  assert.match(
    cargoNote(play(rescued, "keeper", "captains", "vote")),
    /已经齐/,
  );
  const dry = play(
    opening(["wharf", "parcel", "promise", "clinic", "shelter", "wait"]),
    "medical",
    "startStorm",
    "triage",
    "lift",
  );
  assert.match(cargoNote(dry), /缺油/);
  const horn = play(
    opening(["tower", "bellhouse", "landHorn", "wait", "wait", "wait"]),
    "hold",
    "startStorm",
  );
  assert.match(hornNote(play(horn, "standby", "standby")), /各留一轮/);
  const joint = play(
    horn,
    "flats",
    "shareLog",
    "standby",
    "refuge",
    "startCouncil",
    "listen",
  );
  assert.match(hornNote(joint), /回溯/);
});
test("Restoring the night register also makes the caretaker available through People", () => {
  const run = play(
    opening(["docket", "wharf", "dispatch", "audit", "tower", "repair"]),
    "inquiry",
    "startStorm",
    "spool",
    "manifest",
    "signal",
    "chain",
    "startCouncil",
  );
  assert.ok(runOptions(run).includes("caretaker"));
  assert.ok(
    contacts(run.save).some(
      ([name, , ...actions]) =>
        name === "程栖" && actions.includes("caretaker"),
    ),
  );
});

test("Locked guide entries keep the three-days-ashore wording", () => {
  assert.equal(
    lockedNote({ label: "去灯塔", reason: "已经去过" }),
    '<p class="guide-lock">去灯塔 · 已经去过</p>',
  );
});
