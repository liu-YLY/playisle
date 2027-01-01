import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as lost from "../fixtures/lost-property-story.mjs";
import {
  advance,
  choices,
  opening,
  replayCampaign,
} from "../../src/games/three-days-ashore/campaign.ts";

const lostChoiceIds = (state) =>
  lost.choices(state).map((choice) => [choice.id, choice.reason]);

test("a short story uses the same choice, replay and ending contract", () => {
  assert.deepEqual(lostChoiceIds(lost.opening()), [
    ["checkTicket", ""],
    ["askDriver", ""],
    ["returnLost", ""],
  ]);
  const claim = { steps: ["checkTicket", "returnLost"] };
  const first = lost.replayCampaign(claim);
  assert.deepEqual(first, lost.replayCampaign(structuredClone(claim)));
  assert.deepEqual(first.steps, ["checkTicket", "returnLost"]);
  assert.equal(lost.ending(first), "ticketClaim");
  assert.deepEqual(lost.choices(first), []);
  assert.equal(lost.advance(first, "returnLost"), null);

  const witness = lost.replayCampaign({ steps: ["askDriver", "returnLost"] });
  assert.equal(lost.ending(witness), "driverWitness");
  assert.notDeepEqual(first, witness);
  assert.equal(
    lost.ending(lost.replayCampaign({ steps: ["askDriver", "checkTicket"] })),
    "leftOnBus",
  );
  assert.equal(
    lost.ending(lost.replayCampaign({ steps: ["returnLost"] })),
    "returned",
  );
});

test("a used ticket and a discredited witness lock later decisions", () => {
  const checked = lost.advance(lost.opening(), "checkTicket");
  const frozen = structuredClone(checked);
  assert.equal(lost.advance(checked, "checkTicket"), null);
  assert.equal(lost.advance(checked, "askDriver"), null);
  assert.deepEqual(checked, frozen);
  assert.deepEqual(lostChoiceIds(checked), [
    ["checkTicket", "这张票已经用过了"],
    ["askDriver", "司机已经失信，拒绝担保"],
    ["returnLost", ""],
  ]);
  assert.equal(lost.ending(lost.advance(checked, "returnLost")), "ticketClaim");

  const vouched = lost.advance(lost.opening(), "askDriver");
  assert.equal(lost.advance(vouched, "askDriver"), null);
  assert.equal(lost.advance(vouched, "checkTicket").ticketUsed, true);

  const returned = lost.advance(lost.opening(), "returnLost");
  const stopped = structuredClone(returned);
  assert.equal(lost.advance(returned, "askDriver"), null);
  assert.deepEqual(returned, stopped);
});

test("illegal sequences cannot restore progress in either story", () => {
  for (const value of [
    { steps: ["checkTicket", "checkTicket"] },
    { steps: ["checkTicket", "askDriver"] },
    { steps: ["askDriver", "askDriver"] },
    { steps: ["returnLost", "checkTicket"] },
    { steps: ["unknown"] },
    { steps: ["checkTicket", 1] },
    { steps: "checkTicket" },
    {},
    null,
  ])
    assert.equal(lost.replayCampaign(value), null, JSON.stringify(value));

  assert.equal(replayCampaign({ history: ["survey"] }), null);
  assert.equal(
    replayCampaign({
      history: ["wait", "wait", "wait", "wait", "wait", "wait", "relay"],
    }),
    null,
  );
  assert.equal(
    replayCampaign({
      history: ["wait", "wait", "wait", "wait", "wait", "wait"],
      plan: "hold",
      storm: ["lift"],
    }),
    null,
  );
  const valid = {
    history: ["wait", "wait", "wait", "wait", "wait", "wait"],
    plan: "hold",
    storm: ["standby", "standby", "standby"],
    response: "refuge",
  };
  const restored = replayCampaign(valid);
  assert.ok(restored);
  assert.deepEqual(restored, replayCampaign(structuredClone(valid)));
  assert.equal(restored.save.response, "refuge");
});

test("locked actions keep both stories unchanged", () => {
  const start = opening([]);
  const initial = structuredClone(start);
  const locked = choices(start).find((choice) => choice.reason);
  assert.ok(locked);
  assert.equal(advance(start, locked.id), null);
  assert.deepEqual(start, initial);

  const stormStart = [
    "wait",
    "wait",
    "wait",
    "wait",
    "wait",
    "wait",
    "hold",
    "startStorm",
  ].reduce((state, id) => advance(state, id), opening([]));
  assert.ok(stormStart);
  const stormBefore = structuredClone(stormStart);
  const emergencyOil = choices(stormStart).find(
    (choice) => choice.id === "lift",
  );
  assert.ok(emergencyOil.reason);
  assert.equal(advance(stormStart, "lift"), null);
  assert.deepEqual(stormStart, stormBefore);
});

test("the same initial state and decisions replay identically in the full story", () => {
  const route = [
    "wharf",
    "tower",
    "repair",
    "shore",
    "dispatch",
    "wait",
    "relay",
    "startStorm",
    "signal",
    "shelterCheck",
    "oldRoad",
    "chain",
    "startCouncil",
    "captains",
    "caretaker",
    "vote",
    "mutual",
  ];
  const trace = () => {
    let run = opening([]);
    const states = [{ run, options: choices(run) }];
    for (const id of route) {
      run = advance(run, id);
      assert.ok(run, id);
      states.push({ run, options: choices(run) });
    }
    return states;
  };
  const first = trace();
  const second = trace();
  assert.deepEqual(first, second);
  assert.equal(first.at(-1).run.accord, "mutual");
  assert.deepEqual(first.at(-1).options, []);
});

test("shared decision helpers have no game, DOM or storage imports", () => {
  const source = readFileSync(
    new URL("../../src/shared/story/decision.ts", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(source, /\bfrom\s+["']/);
  assert.doesNotMatch(
    source,
    /\b(localStorage|sessionStorage|indexedDB|document|window|fetch)\b/,
  );
  assert.doesNotMatch(source, /three-days-ashore|lost-property/);
});
