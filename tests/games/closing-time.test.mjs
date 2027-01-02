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
  people,
  scene,
} from "../../src/stories/closing-time/content.ts";
import {
  advance,
  choices,
  ending,
  investigated,
  locations,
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
  assert.match(
    bonds(advance(gu, "askShen")).find((row) => row.to === "沈砚").via,
    /拒不开门/,
  );
  assert.match(findings(advance(gu, "askShen")).join("\n"), /拒绝配合/);
  assert.match(findings(walk(["askShen"])).join("\n"), /21:10 前就离馆/);
  assert.equal(
    scene(advance(walk(["showGateShen", "searchRepair"]), "askShen")).title,
    "沈砚不再辩解",
  );
  const expired = walk([
    "showGateGu",
    "askGu",
    "askLuo",
    "showCardLuo",
    "closeCase",
  ]);
  assert.equal(expired.repairOpen, false);
  assert.equal(ending(expired), "solved");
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

test("five locations and six people provide three lines with alternate methods", () => {
  assert.deepEqual(
    [...locations],
    ["借阅厅", "修复室", "夜间值班室", "编目室", "旧书库"],
  );
  assert.equal(people.length, 6);
  assert.equal(new Set(people.map((person) => person.name)).size, 6);
  assert.deepEqual(
    new Set(choices(opening()).map((choice) => choice.place)),
    new Set([...locations, "案卷"]),
  );

  const repair = walk(["showGateShen", "searchRepair"]);
  const ahe = walk(["askAhe", "promiseAhe"]);
  assert.equal(repair.workbench, true);
  assert.equal(ahe.aheSaw, true);
  assert.equal(
    ending(
      advance(walk(["askAhe", "promiseAhe", "searchOldStacks"]), "closeCase"),
    ),
    "solved",
  );
  assert.equal(
    ending(
      advance(
        walk(["askAhe", "promiseAhe", "askXu", "promiseXu"]),
        "closeCase",
      ),
    ),
    "solved",
  );

  const zhou = walk(["askZhou", "showCardZhou"]);
  assert.equal(zhou.zhouVerified, true);
  assert.equal(
    ending(
      walk(["askAhe", "promiseAhe", "askZhou", "showCardZhou", "closeCase"]),
    ),
    "solved",
  );
  const byRecord = walk([
    "askLuo",
    "askGu",
    "askZhou",
    "showCardZhou",
    "showCardLuo",
  ]);
  assert.equal(byRecord.guWitness, false);
  assert.equal(byRecord.luoAdmitted, true);
  assert.equal(ending(advance(byRecord, "closeCase")), "solved");

  const byPromise = walk(["askXu", "promiseXu"]);
  assert.equal(byPromise.offerNote, true);
  assert.equal(byPromise.noteHolder, "player");
  assert.equal(reasonOf(byPromise, "searchOldStacks"), "报价便条已经在你手里");
  const byStacks = walk(["searchOldStacks"]);
  assert.equal(byStacks.offerNote, true);
  const stacksThenAsk = walk(["searchOldStacks", "askXu"]);
  assert.equal(
    reasonOf(stacksThenAsk, "promiseXu"),
    "报价便条已经在你手里，不需要再许诺",
  );
});

test("swapping two locations changes cost, testimony and later options", () => {
  const guFirst = walk(["askGu", "askLuo", "showCardLuo"]);
  const luoFirst = walk(["askLuo", "askGu"]);
  assert.equal(guFirst.guWitness, true);
  assert.equal(luoFirst.guWitness, false);
  assert.equal(scene(luoFirst).title, "老顾只翻值班簿");
  assert.equal(ending(advance(guFirst, "closeCase")), "solved");
  assert.equal(investigated(guFirst), 3);

  assert.equal(advance(luoFirst, "showCardLuo").luoAdmitted, false);
  const repaired = walk([
    "askLuo",
    "askGu",
    "showGateShen",
    "searchRepair",
    "closeCase",
  ]);
  assert.equal(ending(repaired), "solved");
  assert.equal(investigated(repaired), 4);
  assert.ok(investigated(repaired) > investigated(guFirst));
  assert.match(reasonOf(luoFirst, "searchRepair"), /还锁着/);
  assert.equal(advance(luoFirst, "searchRepair"), null);
});

test("actions are one-time, gated by prerequisites and limited to six", () => {
  const start = opening();
  assert.equal(maxActions, 6);
  assert.equal(
    reasonOf(start, "showCardLuo"),
    "先听罗青怎么说，再决定要不要出示",
  );
  assert.match(reasonOf(start, "searchRepair"), /还锁着/);
  assert.equal(reasonOf(start, "showCardZhou"), "先问问周岚在顾虑什么");
  assert.equal(reasonOf(start, "promiseXu"), "先听许闻怎么说");
  assert.equal(reasonOf(start, "promiseAhe"), "先听听阿禾怎么说");
  assert.match(reasonOf(start, "showNoteZhou"), /手里还没有报价便条/);
  assert.equal(reasonOf(start, "closeCase"), "");

  const asked = walk(["askLuo"]);
  assert.equal(reasonOf(asked, "askLuo"), "这件事已经做过了");

  const spent = walk([
    "askLuo",
    "askGu",
    "askShen",
    "showGateGu",
    "askZhou",
    "askAhe",
  ]);
  assert.equal(investigated(spent), 6);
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
  assert.deepEqual(
    restore(JSON.parse(JSON.stringify(walk(["askXu", "promiseXu"])))),
    walk(["askXu", "promiseXu"]),
  );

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
    { ...state, zhouVerified: true },
    { ...state, aheSaw: true },
    { ...state, offerNote: true },
    { ...state, breachedXu: true },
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

test("rejected questions point to next steps and relationships stay hidden", () => {
  assert.deepEqual(bonds(opening()), []);
  assert.match(
    scene(walk(["askZhou"])).note,
    /下一步：把借阅登记卡副本交给周岚核对/,
  );
  assert.equal(reasonOf(walk(["askZhou"]), "showCardZhou"), "");
  assert.match(
    scene(walk(["askAhe"])).note,
    /下一步：先答应阿禾不把她的名字写进案卷/,
  );
  assert.equal(reasonOf(walk(["askAhe"]), "promiseAhe"), "");
  assert.match(scene(walk(["askXu"])).note, /下一步：答应不把私下收购写进案卷/);
  assert.equal(reasonOf(walk(["askXu"]), "promiseXu"), "");

  const shen = walk(["askShen"]);
  assert.equal(bonds(shen).length, 1);
  assert.equal(bonds(shen)[0].to, "沈砚");
  const ahe = walk(["askAhe"]);
  assert.equal(
    bonds(ahe).some((row) => row.to === "阿禾"),
    true,
  );
  assert.equal(
    bonds(ahe).some((row) => row.from === "沈砚" && row.to === "阿禾"),
    true,
  );
  assert.equal(
    bonds(ahe).some((row) => row.to === "罗青"),
    false,
  );
  const phone = bonds(walk(["askLuo", "askGu"]));
  assert.equal(
    phone.some((row) => row.from === "罗青" && row.to === "老顾"),
    true,
  );
  const oldBooks = bonds(walk(["askXu"]));
  assert.equal(
    oldBooks.some((row) => row.from === "周岚" && row.to === "许闻"),
    true,
  );
});

test("handover, witness exit and breach keep dialogue and actions consistent", () => {
  const promised = walk(["askXu", "promiseXu"]);
  assert.equal(promised.xuPromised, true);
  assert.equal(promised.breachedXu, false);
  assert.equal(promised.xuLeft, false);
  const breached = advance(promised, "showNoteZhou");
  assert.equal(breached.noteHolder, "zhou");
  assert.equal(breached.zhouVerified, true);
  assert.equal(breached.breachedXu, true);
  assert.equal(breached.xuLeft, true);
  assert.equal(scene(breached).title, "周岚登记了便条，许闻离馆");
  assert.match(findings(breached).join("\n"), /违背了对许闻的承诺/);
  assert.match(findings(breached).join("\n"), /便条已交周岚/);
  const xu = bonds(breached).find((row) => row.to === "许闻");
  assert.equal(xu.via, "已离馆");
  assert.match(xu.detail, /离馆/);
  assert.match(reasonOf(breached, "askXu"), /这件事已经做过了/);
  assert.match(reasonOf(breached, "searchOldStacks"), /报价便条已经在你手里/);
  const afterBreach = advance(advance(breached, "askAhe"), "promiseAhe");
  assert.equal(ending(advance(afterBreach, "closeCase")), "solved");

  const stacks = walk(["searchOldStacks"]);
  const handed = advance(stacks, "showNoteZhou");
  assert.equal(handed.noteHolder, "zhou");
  assert.equal(handed.zhouVerified, true);
  assert.equal(handed.breachedXu, false);
  assert.equal(handed.xuLeft, false);
  assert.equal(scene(handed).title, "周岚登记了便条");
  assert.equal(
    bonds(handed).find((row) => row.to === "许闻").via,
    "只在存根上见过",
  );
});

test("the case stays in preview and outside the lobby and site backup", () => {
  assert.equal(
    allGames.some(({ id }) => id === "closing-time"),
    false,
  );
  for (const value of Object.values(keys))
    assert.equal(checks.has(value), false);
  assert.match(scene(opening()).text, /六次行动/);
  const lines = findings(walk(["askGu", "askLuo", "showCardLuo"]));
  assert.equal(lines.length, 4);
  assert.ok(lines.some((line) => line.includes("罗青改口")));
  assert.equal(actionLog(walk(["askGu", "askLuo"])).length, 2);
  assert.equal(actionLog(walk(["askGu", "askLuo", "showCardLuo"])).length, 3);
  const backup = {
    format: "playisle",
    version: 1,
    createdAt: new Date().toISOString(),
    data: { [keys.run]: walk(["askShen"]) },
  };
  assert.throws(() => parseBackup(JSON.stringify(backup)), /无法识别或损坏/);
});
