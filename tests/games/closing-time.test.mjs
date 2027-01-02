import assert from "node:assert/strict";
import test from "node:test";
import { allGames } from "../../src/platform/catalog.ts";
import { parseBackup } from "../../src/platform/storage/backup.ts";
import { checks } from "../../src/platform/storage/schema.ts";
import { bookmark, validBookmark } from "../../src/shared/story/archive.ts";
import {
  emptyClosingArchive,
  keys,
  slotCount,
  validArchive,
} from "../../src/stories/closing-time/archive.ts";
import {
  actionLog,
  bonds,
  endingInfo,
  findings,
  scene,
} from "../../src/stories/closing-time/content.ts";
import {
  advance,
  choices,
  ending,
  investigated,
  maxActions,
  opening,
  restore,
  trail,
} from "../../src/stories/closing-time/rules.ts";

function walk(steps) {
  let state = opening();
  for (const id of steps) {
    const next = advance(state, id);
    assert.ok(next, id);
    state = next;
  }
  return state;
}

function reasonOf(state, id) {
  return choices(state).find((choice) => choice.id === id)?.reason;
}

test("two success paths and one insufficient-evidence path close the case", () => {
  const repair = walk(["showGateShen", "searchRepair"]);
  assert.equal(repair.repairOpen, true);
  assert.equal(repair.workbench, true);
  assert.equal(repair.shenAdmitted, true);
  assert.equal(ending(repair), undefined);
  assert.equal(ending(advance(repair, "closeCase")), "solved");
  assert.equal(
    scene(advance(repair, "closeCase")).title,
    endingInfo.solved.title,
  );

  const testimony = walk(["askGu", "askLuo", "showCardLuo"]);
  assert.equal(testimony.guWitness, true);
  assert.equal(testimony.luoAlerted, true);
  assert.equal(testimony.luoAdmitted, true);
  assert.equal(ending(advance(testimony, "closeCase")), "solved");

  const doubt = walk(["askLuo", "askGu", "showCardLuo"]);
  assert.equal(doubt.guWitness, false);
  assert.equal(doubt.luoAdmitted, false);
  assert.equal(ending(advance(doubt, "closeCase")), "doubt");
  assert.equal(
    scene(advance(doubt, "closeCase")).title,
    endingInfo.doubt.title,
  );
  assert.equal(ending(walk(["closeCase"])), "doubt");
  assert.notEqual(endingInfo.solved.title, endingInfo.doubt.title);
});

test("the same gate pass changes access depending on who receives it", () => {
  const shen = walk(["showGateShen"]);
  assert.equal(shen.gateHolder, "shen");
  assert.equal(shen.repairOpen, true);
  assert.equal(reasonOf(shen, "searchRepair"), "");
  assert.equal(reasonOf(shen, "showGateGu"), "门禁单已经交给沈砚核对");
  assert.ok(advance(shen, "searchRepair"));

  const gu = walk(["showGateGu"]);
  assert.equal(gu.gateHolder, "gu");
  assert.equal(gu.repairOpen, false);
  assert.match(reasonOf(gu, "searchRepair"), /不肯再开门/);
  assert.match(reasonOf(gu, "showGateShen"), /封存/);
  assert.equal(advance(gu, "searchRepair"), null);
  assert.equal(advance(gu, "showGateShen"), null);
  assert.equal(scene(advance(gu, "askShen")).title, "隔着修复室的门");
  assert.match(bonds(advance(gu, "askShen"))[1].via, /拒不开门/);
  assert.match(findings(advance(gu, "askShen")).join("\n"), /拒绝配合/);
  assert.match(findings(walk(["askShen"])).join("\n"), /21:10 前就离馆/);
  assert.equal(
    scene(advance(walk(["showGateShen", "searchRepair"]), "askShen")).title,
    "沈砚不再辩解",
  );
});

test("who is questioned first changes the later testimony", () => {
  const guFirst = walk(["askGu"]);
  assert.equal(guFirst.guWitness, true);
  assert.match(scene(guFirst).title, /21:30/);
  const changed = advance(advance(guFirst, "askLuo"), "showCardLuo");
  assert.equal(changed.luoAdmitted, true);
  assert.match(scene(changed).title, /改了口/);

  const luoFirst = walk(["askLuo"]);
  const guarded = advance(luoFirst, "askGu");
  assert.equal(guarded.guWitness, false);
  assert.equal(scene(guarded).title, "老顾只翻值班簿");
  const deflected = advance(guarded, "showCardLuo");
  assert.equal(deflected.luoAdmitted, false);
  assert.match(scene(deflected).title, /没有松口/);

  assert.deepEqual(
    walk(["askGu", "askLuo"]).steps.slice().sort(),
    walk(["askLuo", "askGu"]).steps.slice().sort(),
  );
  assert.notEqual(
    walk(["askGu", "askLuo"]).guWitness,
    walk(["askLuo", "askGu"]).guWitness,
  );
});

test("actions are one-time, gated by prerequisites and limited to four", () => {
  const start = opening();
  assert.equal(maxActions, 4);
  assert.equal(
    reasonOf(start, "showCardLuo"),
    "先听罗青怎么说，再决定要不要出示",
  );
  assert.match(reasonOf(start, "searchRepair"), /还锁着/);
  assert.equal(reasonOf(start, "closeCase"), "");

  const asked = walk(["askLuo"]);
  assert.equal(reasonOf(asked, "askLuo"), "这件事已经做过了");

  const spent = walk(["askLuo", "askGu", "askShen", "showGateGu"]);
  assert.equal(investigated(spent), 4);
  for (const choice of choices(spent))
    if (choice.id !== "closeCase")
      assert.equal(
        choice.reason,
        spent.steps.includes(choice.id)
          ? "这件事已经做过了"
          : "闭馆铃已经响过，只能结案",
        choice.id,
      );
  assert.equal(reasonOf(spent, "closeCase"), "");
  assert.equal(advance(spent, "showCardLuo"), null);
  assert.equal(ending(advance(spent, "closeCase")), "doubt");
});

test("restore rejects broken saves and replays legal states", () => {
  const state = walk(["askGu", "askLuo"]);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state);
  assert.equal(trail(state.steps).length, 2);

  for (const broken of [
    null,
    [],
    "askLuo",
    {},
    { steps: ["wait"] },
    { steps: ["searchRepair"] },
    { steps: ["showGateGu", "searchRepair"] },
    { steps: ["showCardLuo"], guWitness: true },
    { steps: ["askLuo"] },
    {
      ...state,
      steps: ["askGu"],
    },
    {
      ...state,
      luoAdmitted: true,
    },
  ])
    assert.equal(restore(broken), null, JSON.stringify(broken));
});

test("the archive validates saves and resumes before the next decision", () => {
  const state = walk(["askGu"]);
  assert.equal(slotCount, 3);
  assert.deepEqual(emptyClosingArchive(), {
    slots: [null, null, null],
    routes: {},
    rounds: 0,
  });
  assert.ok(
    validBookmark(bookmark(state, 1), (save) => restore(save) !== null),
  );
  const archive = {
    ...emptyClosingArchive(),
    slots: [bookmark(state, 1), null, null],
    previous: bookmark(opening(), 2),
    routes: { solved: walk(["showGateShen", "searchRepair", "closeCase"]) },
    rounds: 2,
  };
  const reloaded = JSON.parse(JSON.stringify(archive));
  assert.equal(validArchive(reloaded), true);
  const resumed = restore(reloaded.slots[0].save);
  assert.deepEqual(resumed.steps, ["askGu"]);
  assert.equal(reasonOf(resumed, "askLuo"), "");
  assert.equal(
    reasonOf(resumed, "showCardLuo"),
    "先听罗青怎么说，再决定要不要出示",
  );
  const solved = advance(advance(resumed, "askLuo"), "showCardLuo");
  assert.equal(solved.luoAdmitted, true);
  assert.equal(ending(advance(solved, "closeCase")), "solved");

  for (const broken of [
    null,
    [],
    { ...archive, slots: [null, null] },
    { ...archive, slots: [null, null, null, null] },
    {
      ...archive,
      slots: [{ save: { steps: ["searchRepair"] }, time: 1 }, null, null],
    },
    { ...archive, slots: [{ save: state, time: -1 }, null, null] },
    { ...archive, previous: null },
    { ...archive, rounds: -1 },
    { ...archive, routes: { unknown: state } },
  ])
    assert.equal(validArchive(broken), false, JSON.stringify(broken));
});

test("the case stays in preview and outside the lobby and site backup", () => {
  assert.equal(
    allGames.some(({ id }) => id === "closing-time"),
    false,
  );
  for (const value of Object.values(keys))
    assert.equal(checks.has(value), false);
  assert.match(scene(opening()).text, /四次行动/);
  const lines = findings(walk(["askGu", "askLuo", "showCardLuo"]));
  assert.equal(lines.length, 4);
  assert.ok(lines.some((line) => line.includes("罗青改口")));
  assert.equal(actionLog(walk(["askGu", "askLuo"])).length, 2);
  const backup = {
    format: "playisle",
    version: 1,
    createdAt: new Date().toISOString(),
    data: { [keys.run]: walk(["askShen"]) },
  };
  assert.throws(() => parseBackup(JSON.stringify(backup)), /无法识别或损坏/);
});
