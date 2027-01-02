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
} from "../../src/games/closing-time/archive.ts";
import {
  actionLog,
  basisLabels,
  bonds,
  claimLabels,
  dossier,
  endingGroups,
  endingInfo,
  endingOrder,
  findings,
  people,
  scene,
} from "../../src/games/closing-time/content.ts";
import {
  advance,
  basisReady,
  choices,
  ending,
  investigated,
  locations,
  maxActions,
  opening,
  restore,
  trail,
} from "../../src/games/closing-time/rules.ts";

const solvedSteps = [
  "showGateShen",
  "searchRepair",
  "closeCase",
  "claimShen",
  "basisWorkbench",
  "scopeFull",
  "confirmClose",
];
const protectedSteps = [
  "showGateShen",
  "searchRepair",
  "closeCase",
  "claimShen",
  "basisWorkbench",
  "scopeProtect",
  "confirmClose",
];
const testimonySolvedSteps = [
  "askGu",
  "askLuo",
  "showCardLuo",
  "closeCase",
  "claimShen",
  "basisTestimony",
  "scopeFull",
  "confirmClose",
];
const misjudgedXuSteps = [
  "askXu",
  "promiseXu",
  "closeCase",
  "claimXu",
  "scopeFull",
  "confirmClose",
];
const misjudgedLuoSteps = [
  "askLuo",
  "askGu",
  "closeCase",
  "claimLuo",
  "scopeFull",
  "confirmClose",
];

function walk(steps, second = false) {
  let state = opening(second);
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

function ids(state) {
  return choices(state).map((choice) => choice.id);
}

function available(state) {
  return choices(state)
    .filter((choice) => !choice.reason)
    .map((choice) => choice.id);
}

test("four outcomes each have a decision sequence from an empty save", () => {
  for (const [steps, expected] of [
    [solvedSteps, "solved"],
    [protectedSteps, "protected"],
    [testimonySolvedSteps, "solved"],
    [misjudgedXuSteps, "misjudged"],
    [misjudgedLuoSteps, "misjudged"],
  ]) {
    const state = walk(steps);
    assert.equal(ending(state), expected, expected);
    assert.equal(scene(state).title, endingInfo[expected].title);
    assert.equal(scene(state).current, "闭馆之后 · 结案");
  }

  const pending = walk(solvedSteps.slice(0, -1));
  assert.equal(pending.closed, false);
  assert.equal(pending.closing, true);
  assert.equal(ending(pending), undefined);
  assert.ok(available(pending).includes("confirmClose"));

  const protectedState = walk(protectedSteps);
  assert.match(scene(protectedState).text, /隐去证人与牵连者/);
  assert.match(scene(protectedState).text, /没有牵连其他人的姓名/);
  assert.doesNotMatch(scene(protectedState).text, /阿禾|许闻|老顾|周岚|罗青/);
  const testimonyProtected = walk([
    "askGu",
    "askLuo",
    "showCardLuo",
    "closeCase",
    "claimShen",
    "basisTestimony",
    "scopeProtect",
    "confirmClose",
  ]);
  assert.equal(ending(testimonyProtected), "protected");
  assert.match(
    scene(testimonyProtected).text,
    /老顾与罗青的名字留在了不公开的附页/,
  );
  assert.match(scene(testimonyProtected).text, /面对老顾的证词/);

  const doubt = walk([
    "showGateShen",
    "searchRepair",
    "closeCase",
    "claimShen",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(ending(doubt), "doubt");
  assert.match(scene(doubt).text, /没有选定能成立的证据组合/);
  assert.equal(
    scene(walk(["closeCase", "scopeFull", "confirmClose"])).title,
    endingInfo.doubt.title,
  );
});

test("removing one necessary condition changes the verdict", () => {
  const protectedToFull = walk([
    ...protectedSteps.slice(0, -2),
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(ending(protectedToFull), "solved");
  assert.equal(protectedToFull.scope, "full");

  const withoutBasis = walk([
    "showGateShen",
    "searchRepair",
    "closeCase",
    "claimShen",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(ending(withoutBasis), "doubt");

  const wrongClaim = walk([
    "showGateShen",
    "searchRepair",
    "closeCase",
    "claimLuo",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(ending(wrongClaim), "misjudged");
  assert.match(scene(wrongClaim).text, /与罗青无关/);

  const wrongClaimXu = walk([
    "showGateShen",
    "searchRepair",
    "closeCase",
    "claimXu",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(ending(wrongClaimXu), "misjudged");
  assert.match(scene(wrongClaimXu).text, /与许闻无关/);

  const xuWithoutLeads = walk([
    "closeCase",
    "claimXu",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(ending(xuWithoutLeads), "doubt");
  assert.match(scene(xuWithoutLeads).text, /没有任何材料能支撑/);

  const luoWithoutLeads = walk([
    "askShen",
    "closeCase",
    "claimLuo",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(ending(luoWithoutLeads), "doubt");

  const basisNotReady = walk(["askLuo", "askGu", "showCardLuo", "closeCase"]);
  assert.notEqual(reasonOf(basisNotReady, "basisTestimony"), "");
  assert.notEqual(reasonOf(basisNotReady, "basisWitness"), "");
  assert.equal(
    reasonOf(basisNotReady, "basisWorkbench"),
    "还没有取得修复室的物证",
  );
  assert.equal(advance(basisNotReady, "basisTestimony"), null);
  const claimedNotReady = advance(
    advance(basisNotReady, "claimShen"),
    "scopeFull",
  );
  assert.equal(ending(advance(claimedNotReady, "confirmClose")), "doubt");
});

test("closing selections are reversible and do not consume actions", () => {
  const closing = walk(["showGateShen", "searchRepair", "closeCase"]);
  assert.equal(investigated(closing), 2);
  assert.deepEqual(ids(closing), [
    "claimShen",
    "claimXu",
    "claimLuo",
    "basisWorkbench",
    "basisTestimony",
    "basisWitness",
    "scopeFull",
    "scopeProtect",
    "confirmClose",
  ]);
  assert.match(scene(closing).text, /还不能选用的证据组合/);
  assert.match(scene(closing).text, /「证词与记录互证」：/);
  assert.match(scene(closing).text, /「阿禾证词与单据」：/);
  assert.doesNotMatch(scene(closing).text, /「修复室物证」：/);
  const emptyClosing = walk(["askLuo", "askGu", "closeCase"]);
  assert.match(
    scene(emptyClosing).text,
    /「修复室物证」：还没有取得修复室的物证/,
  );
  assert.equal(advance(closing, "askLuo"), null);
  assert.equal(reasonOf(closing, "confirmClose"), "先选定公开范围");
  assert.equal(reasonOf(closing, "basisWorkbench"), "");
  assert.notEqual(reasonOf(closing, "basisWitness"), "");

  const claimed = advance(closing, "claimShen");
  assert.equal(claimed.claim, "shen");
  assert.equal(reasonOf(claimed, "confirmClose"), "先选定公开范围");
  const changed = advance(claimed, "claimXu");
  assert.equal(changed.claim, "xu");
  const back = advance(changed, "claimShen");
  assert.equal(back.claim, "shen");
  const scoped = advance(advance(back, "basisWorkbench"), "scopeProtect");
  assert.equal(scoped.scope, "protect");
  assert.equal(reasonOf(scoped, "confirmClose"), "");
  assert.equal(investigated(scoped), 2);
  const full = advance(scoped, "scopeFull");
  assert.equal(full.scope, "full");
  assert.equal(ending(advance(full, "confirmClose")), "solved");
  assert.equal(investigated(advance(full, "confirmClose")), 2);
});

test("six actions remain the limit and closing picks stay outside the count", () => {
  const spent = walk([
    "askLuo",
    "askShen",
    "askGu",
    "showGateGu",
    "askZhou",
    "askAhe",
  ]);
  assert.equal(investigated(spent), 6);
  assert.deepEqual(available(spent), ["closeCase"]);
  for (const id of [
    "askLuo",
    "showCardZhou",
    "promiseXu",
    "searchOldStacks",
    "promiseAhe",
  ])
    assert.notEqual(reasonOf(spent, id), "", id);
  assert.equal(advance(spent, "showCardLuo"), null);
  const closing = advance(spent, "closeCase");
  assert.equal(investigated(closing), 6);
  assert.equal(closing.closing, true);
  assert.equal(ending(closing), undefined);
  const done = walk([
    "askLuo",
    "askShen",
    "askGu",
    "showGateGu",
    "askZhou",
    "askAhe",
    "closeCase",
    "claimShen",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(ending(done), "doubt");
  assert.equal(investigated(done), 6);
});

test("gate pass, question order and location swap still change outcomes", () => {
  const shen = walk(["showGateShen"]);
  assert.equal(shen.repairOpen, true);
  assert.equal(reasonOf(shen, "showGateGu"), "门禁单已经交给沈砚核对");
  const gu = walk(["showGateGu"]);
  assert.equal(gu.repairOpen, false);
  assert.match(reasonOf(gu, "searchRepair"), /不肯再开门/);
  assert.match(reasonOf(gu, "showGateShen"), /封存/);
  assert.equal(advance(gu, "searchRepair"), null);
  assert.equal(advance(gu, "showGateShen"), null);
  assert.equal(scene(advance(gu, "askShen")).title, "隔着修复室的门");
  const expired = walk([
    "showGateGu",
    "askGu",
    "askLuo",
    "showCardLuo",
    "closeCase",
    "claimShen",
    "basisTestimony",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(ending(expired), "solved");

  const guFirst = walk(["askGu", "askLuo", "showCardLuo"]);
  assert.equal(guFirst.guWitness, true);
  assert.equal(guFirst.luoAdmitted, true);
  const byRecord = walk([
    "askLuo",
    "askGu",
    "askZhou",
    "showCardZhou",
    "showCardLuo",
  ]);
  assert.equal(byRecord.guWitness, false);
  assert.equal(byRecord.luoAdmitted, true);
  assert.equal(
    ending(
      walk([
        "askLuo",
        "askGu",
        "askZhou",
        "showCardZhou",
        "showCardLuo",
        "closeCase",
        "claimShen",
        "basisTestimony",
        "scopeFull",
        "confirmClose",
      ]),
    ),
    "solved",
  );
  assert.equal(
    scene(advance(advance(walk(["askLuo"]), "askGu"), "showCardLuo")).title,
    "罗青没有松口",
  );
  const earlyCard = walk(["askLuo", "showCardLuo"]);
  assert.equal(earlyCard.luoAdmitted, false);
  assert.match(
    reasonOf(earlyCard, "showCardLuo"),
    /拿到老顾的证词或周岚的核对后可以再来/,
  );
  const afterZhou = walk(["askLuo", "showCardLuo", "askZhou", "showCardZhou"]);
  assert.equal(reasonOf(afterZhou, "showCardLuo"), "");
  const retried = walk([
    "askLuo",
    "showCardLuo",
    "askZhou",
    "showCardZhou",
    "showCardLuo",
    "closeCase",
    "claimShen",
    "basisTestimony",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(retried.luoAdmitted, true);
  assert.equal(ending(retried), "solved");

  const repair = walk(["showGateShen", "searchRepair"]);
  const ahe = walk(["askAhe", "promiseAhe"]);
  assert.equal(repair.workbench, true);
  assert.equal(ahe.aheSaw, true);
  assert.equal(basisReady(repair, "workbench"), true);
  assert.equal(basisReady(repair, "testimony"), false);
  assert.equal(
    ending(
      walk([
        "askAhe",
        "promiseAhe",
        "searchOldStacks",
        "closeCase",
        "claimShen",
        "basisWitness",
        "scopeProtect",
        "confirmClose",
      ]),
    ),
    "protected",
  );
  const breached = walk([
    "askXu",
    "promiseXu",
    "showNoteZhou",
    "askAhe",
    "promiseAhe",
    "closeCase",
    "claimShen",
    "basisWitness",
    "scopeFull",
    "confirmClose",
  ]);
  assert.equal(breached.breachedXu, true);
  assert.equal(breached.xuLeft, true);
  assert.equal(ending(breached), "solved");
});

test("misjudged endings explain themselves from material already seen", () => {
  const xuNote = walk([
    "askXu",
    "promiseXu",
    "closeCase",
    "claimXu",
    "scopeFull",
    "confirmClose",
  ]);
  const xuText = scene(xuNote).text;
  assert.match(xuText, /报价便条/);
  assert.match(xuText, /问价/);
  assert.match(xuText, /许闻的旧书摊被查问/);
  assert.doesNotMatch(xuText, /阿禾/);
  assert.doesNotMatch(xuText, /老顾/);

  const xuTalk = walk([
    "askXu",
    "closeCase",
    "claimXu",
    "scopeFull",
    "confirmClose",
  ]);
  assert.match(scene(xuTalk).text, /只是来收旧书的/);
  assert.doesNotMatch(scene(xuTalk).text, /报价便条/);

  const luo = walk([
    "askLuo",
    "askGu",
    "closeCase",
    "claimLuo",
    "scopeFull",
    "confirmClose",
  ]);
  const luoText = scene(luo).text;
  assert.match(luoText, /内线电话/);
  assert.match(luoText, /值班簿/);
  assert.match(luoText, /罗青被停了职/);
  assert.doesNotMatch(luoText, /阿禾/);
  assert.doesNotMatch(luoText, /证据组合/);

  const seenOnly = walk([
    "askAhe",
    "promiseAhe",
    "closeCase",
    "claimLuo",
    "scopeFull",
    "confirmClose",
  ]);
  assert.match(scene(seenOnly).text, /阿禾看见把布包塞进待修书箱的是沈砚/);
  assert.doesNotMatch(scene(seenOnly).text, /内线电话/);
});

test("dossier keeps facts, statements and inferences apart", () => {
  const start = dossier(opening());
  assert.deepEqual(start.facts, [
    "借阅登记卡副本：沈砚 21:05 借出修复材料。",
    "修复室门禁单副本：21:20 有人刷卡进入，副本还在你手里。",
  ]);
  assert.deepEqual(start.statements, []);
  assert.deepEqual(start.inferences, ["推断：手里的材料还不能互相印证。"]);
  assert.deepEqual(findings(opening()), [...start.facts, ...start.statements]);

  const talked = dossier(walk(["askGu", "askLuo", "showCardLuo"]));
  assert.equal(talked.facts.length, 2);
  assert.deepEqual(talked.statements, [
    "老顾证词：21:30 修复室亮灯，沈砚在屋内往布袋塞东西。",
    "罗青改口：没有核对沈砚的离馆时间，之前记错了。",
  ]);
  assert.match(talked.inferences[0], /能互相印证/);
  assert.equal(
    talked.facts.some((line) => line.includes("老顾")),
    false,
  );

  const admitted = dossier(walk(["showGateShen", "askShen"]));
  const admittedText = admitted.statements.join("\n");
  assert.match(admittedText, /看见 21:20 的门禁记录/);
  assert.match(admittedText, /回来修书的/);
  assert.doesNotMatch(admittedText, /自己 21:10 前就离馆了/);

  const shenAlone = walk(["askShen"]);
  assert.doesNotMatch(scene(shenAlone).text, /罗青/);
  assert.doesNotMatch(scene(shenAlone).note, /罗青/);
  assert.doesNotMatch(dossier(shenAlone).statements.join("\n"), /罗青/);
  const shenAfterLuo = walk(["askLuo", "askShen"]);
  assert.match(scene(shenAfterLuo).text, /和罗青一样/);
  assert.match(dossier(shenAfterLuo).statements.join("\n"), /和罗青一致/);

  const evidence = dossier(walk(["showGateShen", "searchRepair", "askShen"]));
  assert.match(evidence.statements.join("\n"), /等天亮再说吧/);
  assert.doesNotMatch(evidence.statements.join("\n"), /不再辩解/);
  assert.match(
    dossier(walk(["showGateShen", "searchRepair"])).inferences[0],
    /指向沈砚。/,
  );
  assert.doesNotMatch(
    dossier(walk(["showGateShen", "searchRepair"])).inferences[0],
    /抵债/,
  );
  assert.equal(claimLabels.shen, "沈砚藏起手稿");

  const zhou = dossier(walk(["askZhou"]));
  assert.match(zhou.statements.join("\n"), /编目日志不能随便翻/);
  assert.equal(
    zhou.facts.some((line) => line.includes("周岚")),
    false,
  );

  const stacks = dossier(walk(["searchOldStacks"]));
  assert.ok(stacks.facts.some((line) => line.includes("报价便条")));
  assert.ok(
    stacks.inferences.some((line) => line.includes("只能说明沈砚问过价")),
  );
  assert.deepEqual(stacks.statements, []);

  const promised = dossier(
    walk(["askXu", "promiseXu", "askZhou", "showCardZhou", "showNoteZhou"]),
  );
  assert.ok(promised.facts.some((line) => line.includes("便条已交周岚登记")));
  const promisedText = promised.statements.join("\n");
  assert.match(promisedText, /许闻说法/);
  assert.match(promisedText, /违背了对许闻的承诺/);
  assert.doesNotMatch(promisedText, /你答应许闻/);
  assert.match(promisedText, /周岚核对/);

  const breach = dossier(walk(["askXu", "promiseXu"]));
  assert.match(breach.statements.join("\n"), /你答应许闻/);
  assert.equal(
    breach.statements.some((line) => /违背/.test(line)),
    false,
  );
});

test("second run unlocks a new lead yet truth still needs in-run evidence", () => {
  assert.equal(opening().second, false);
  assert.equal(opening(true).second, true);
  assert.equal(available(opening()).includes("readLedger"), false);
  assert.ok(available(opening(true)).includes("readLedger"));
  assert.doesNotMatch(scene(opening()).text, /第二次调查/);
  assert.match(scene(opening(true)).text, /第二次调查/);
  assert.match(scene(opening(true)).note, /二周目/);
  assert.equal(advance(opening(), "readLedger"), null);
  assert.deepEqual(bonds(opening(true)), []);
  assert.ok(
    dossier(opening(true)).inferences.some((line) => line.includes("往来信件")),
  );

  const ledger = walk(["readLedger"], true);
  assert.equal(ledger.debtSeen, true);
  assert.equal(investigated(ledger), 1);
  assert.equal(scene(ledger).title, "值班室的催款信");
  assert.ok(dossier(ledger).facts.some((line) => line.includes("催款信")));
  assert.ok(dossier(ledger).inferences.some((line) => line.includes("动机")));
  assert.ok(
    bonds(ledger).some((row) => row.to === "沈砚" && row.via === "已调阅"),
  );
  assert.equal(reasonOf(ledger, "readLedger"), "这件事已经做过了");
  assert.equal(advance(ledger, "readLedger"), null);

  const shortcut = walk(
    ["readLedger", "closeCase", "claimShen", "scopeFull", "confirmClose"],
    true,
  );
  assert.equal(ending(shortcut), "doubt");
  assert.match(scene(shortcut).text, /证据组合/);

  const withEvidence = walk(
    [
      "readLedger",
      "showGateShen",
      "searchRepair",
      "closeCase",
      "claimShen",
      "basisWorkbench",
      "scopeProtect",
      "confirmClose",
    ],
    true,
  );
  assert.equal(ending(withEvidence), "protected");
  assert.equal(withEvidence.second, true);
  assert.equal(investigated(withEvidence), 3);
  assert.match(scene(withEvidence).text, /催款信|外债/);

  const spent = walk(
    ["readLedger", "askLuo", "askShen", "askGu", "askZhou", "askXu"],
    true,
  );
  assert.equal(investigated(spent), 6);
  assert.deepEqual(available(spent), ["closeCase"]);
});

test("restore rejects broken saves and replays legal states", () => {
  const state = walk(["askGu", "askLuo"]);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state);
  assert.equal(trail(state.steps).length, 2);
  for (const legal of [
    walk(solvedSteps),
    walk(protectedSteps),
    walk(misjudgedXuSteps),
    walk(["showGateShen", "searchRepair", "closeCase"]),
    walk(["readLedger", "showGateShen"], true),
  ])
    assert.deepEqual(restore(JSON.parse(JSON.stringify(legal))), legal);
  const ngClosed = walk(
    [
      "readLedger",
      "showGateShen",
      "searchRepair",
      "closeCase",
      "claimShen",
      "basisWorkbench",
      "scopeFull",
      "confirmClose",
    ],
    true,
  );
  assert.deepEqual(restore(JSON.parse(JSON.stringify(ngClosed))), ngClosed);
  assert.equal(trail(ngClosed.steps, true).length, ngClosed.steps.length);
  assert.equal(trail(ngClosed.steps, true)[0].before.second, true);

  const solved = walk(solvedSteps);
  const closing = walk(["showGateShen", "searchRepair", "closeCase"]);
  const noSecond = JSON.parse(JSON.stringify(ngClosed));
  delete noSecond.second;
  for (const broken of [
    null,
    [],
    "askLuo",
    {},
    { steps: ["wait"] },
    { steps: ["searchRepair"] },
    { steps: ["showGateGu", "searchRepair"] },
    { steps: ["showCardLuo"], guWitness: true },
    { ...opening(), steps: ["closeCase", "basisWorkbench"] },
    { ...opening(), steps: ["closeCase", "confirmClose"] },
    { ...opening(), steps: ["closeCase", "claimShen", "confirmClose"] },
    { ...opening(true), debtSeen: true },
    { ...opening(true), steps: ["readLedger"], second: false },
    noSecond,
    { ...closing, closing: false },
    { ...solved, closed: false },
    { ...solved, claim: "xu" },
    { ...solved, basis: "testimony" },
    { ...solved, scope: "protect" },
    { ...solved, steps: solvedSteps.slice(0, -1) },
    { ...state, aheSaw: true },
    { ...state, offerNote: true },
    { ...state, xuLeft: true },
    { ...state, zhouVerified: true },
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
    slots: [
      bookmark(state, 1),
      bookmark(walk(["showGateShen", "searchRepair", "closeCase"]), 2),
      null,
    ],
    previous: bookmark(opening(), 2),
    routes: {
      solved: walk(solvedSteps),
      protected: walk(protectedSteps),
      doubt: walk(["closeCase", "scopeFull", "confirmClose"]),
      misjudged: walk(misjudgedLuoSteps),
    },
    rounds: 4,
  };
  const reloaded = JSON.parse(JSON.stringify(archive));
  assert.equal(validArchive(reloaded), true);
  const resumed = restore(reloaded.slots[0].save);
  assert.deepEqual(resumed.steps, ["askGu"]);
  assert.equal(reasonOf(resumed, "askLuo"), "");
  const solved = advance(advance(resumed, "askLuo"), "showCardLuo");
  assert.equal(solved.luoAdmitted, true);
  const closedFromResume = advance(
    advance(
      advance(advance(solved, "closeCase"), "claimShen"),
      "basisTestimony",
    ),
    "scopeFull",
  );
  assert.equal(ending(advance(closedFromResume, "confirmClose")), "solved");
  const closingSave = restore(reloaded.slots[1].save);
  assert.equal(closingSave.closing, true);
  assert.equal(reasonOf(closingSave, "confirmClose"), "先选定公开范围");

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

test("rejected questions and relationships stay hidden until asked", () => {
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
  assert.match(scene(walk(["askXu"])).note, /下一步：答应许闻不公开报价便条/);
  assert.equal(reasonOf(walk(["askXu"]), "promiseXu"), "");

  const shen = walk(["askShen"]);
  assert.equal(bonds(shen).length, 1);
  assert.equal(bonds(shen)[0].to, "沈砚");
  const ahe = walk(["askAhe"]);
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
  assert.equal(
    bonds(walk(["askXu"])).some(
      (row) => row.from === "周岚" && row.to === "许闻",
    ),
    true,
  );
  const breached = walk(["askXu", "promiseXu", "showNoteZhou"]);
  assert.equal(bonds(breached).find((row) => row.to === "许闻").via, "已离馆");
  assert.equal(scene(breached).title, "周岚登记了便条，许闻离馆");
  assert.equal(
    bonds(walk(["searchOldStacks", "showNoteZhou"])).find(
      (row) => row.to === "许闻",
    ).via,
    "只在存根上见过",
  );
});

test("gallery metadata, flags and gallery text never leak unseen facts", () => {
  const spoilers =
    /沈砚|罗青|老顾|周岚|许闻|阿禾|待修书箱|夹层|工作台|报价便条|存根|21:05|21:20|21:30|21:40|内线电话|催款信/;
  assert.deepEqual(
    [...endingOrder].sort(),
    [...endingGroups.flatMap((group) => group.ids)].sort(),
  );
  assert.equal(new Set(endingOrder.map((id) => endingInfo[id].title)).size, 4);
  for (const id of endingOrder) {
    assert.match(endingInfo[id].hint, /\S/);
    assert.doesNotMatch(endingInfo[id].hint, spoilers, id);
  }
  assert.equal(
    Object.values(endingInfo).some((info) =>
      Object.values(basisLabels).some((label) => info.hint.includes(label)),
    ),
    false,
  );
  for (const choice of choices(opening())) {
    assert.doesNotMatch(
      choice.label + (choice.detail ?? ""),
      /夹层|21:30|21:40|催款信/,
      choice.id,
    );
  }
  const game = allGames.find(({ id }) => id === "closing-time");
  assert.ok(game);
  assert.equal(game.title, "闭馆之后");
  assert.equal(game.category, "故事");
  assert.equal(game.metric, "chapters");
  assert.equal(game.record, "已发现 {n} 个结局");
  assert.equal(game.art, "closing-time");
  for (const value of Object.values(keys))
    assert.equal(checks.has(value), true, value);
  assert.match(scene(opening()).text, /六次行动/);
  assert.equal(people.length, 6);
  assert.deepEqual(
    [...locations],
    ["借阅厅", "修复室", "夜间值班室", "编目室", "旧书库"],
  );
  assert.equal(maxActions, 6);
  assert.equal(actionLog(walk(["askGu", "askLuo"])).length, 2);
  assert.deepEqual(
    actionLog(walk(solvedSteps)).map((entry) => entry.title),
    ["沈砚交出了钥匙", "待修书箱的夹层", "闭馆结案：写下结论"],
  );
  const done = walk(solvedSteps);
  const book = {
    ...emptyClosingArchive(),
    slots: [bookmark(walk(["askShen"])), null, null],
    routes: { solved: done },
    rounds: 1,
  };
  const backup = {
    format: "playisle",
    version: 1,
    createdAt: new Date().toISOString(),
    data: {
      [keys.run]: walk(["askShen"]),
      [keys.records]: ["solved"],
      [keys.archive]: book,
    },
  };
  assert.deepEqual(parseBackup(JSON.stringify(backup)).data[keys.records], [
    "solved",
  ]);
  for (const data of [
    { ...backup.data, [keys.run]: done },
    {
      ...backup.data,
      [keys.run]: { ...walk(["askShen"]), workbench: true },
    },
    { ...backup.data, [keys.records]: ["unknown"] },
    { ...backup.data, [keys.records]: ["solved", "solved"] },
    { ...backup.data, [keys.records]: [] },
    { ...backup.data, [keys.archive]: { ...book, rounds: -1 } },
    {
      ...backup.data,
      [keys.archive]: { ...book, routes: { solved: walk(["askShen"]) } },
    },
    {
      ...backup.data,
      [keys.archive]: { ...book, routes: { doubt: done } },
    },
  ])
    assert.throws(
      () => parseBackup(JSON.stringify({ ...backup, data })),
      /无法识别或损坏/,
    );
});

test("every ending has a rewind stop that branches to another outcome", () => {
  const cases = [
    [protectedSteps, "scopeProtect", "scopeFull", "solved"],
    [solvedSteps, "scopeFull", "scopeProtect", "protected"],
    [
      [
        "showGateShen",
        "searchRepair",
        "closeCase",
        "claimShen",
        "scopeFull",
        "confirmClose",
      ],
      "claimShen",
      "claimLuo",
      "misjudged",
    ],
    [misjudgedXuSteps, "claimXu", "claimShen", "doubt"],
    [
      [
        "askAhe",
        "promiseAhe",
        "searchOldStacks",
        "closeCase",
        "claimShen",
        "basisWitness",
        "scopeFull",
        "confirmClose",
      ],
      "claimShen",
      "claimLuo",
      "misjudged",
    ],
  ];
  for (const [steps, pick, alternative, expected] of cases) {
    const stops = trail(steps);
    assert.ok(stops, steps.join(","));
    const index = stops.findIndex((stop) => stop.choice.id === pick);
    assert.notEqual(index, -1, pick);
    const before = stops[index].before;
    let state = advance(before, alternative);
    assert.ok(state, `${pick} -> ${alternative}`);
    while (!ending(state)) {
      const next = advance(state, "confirmClose");
      if (next) {
        state = next;
        break;
      }
      state = advance(
        state,
        !state.claim
          ? "claimShen"
          : !state.scope
            ? "scopeFull"
            : "confirmClose",
      );
      assert.ok(state, "resume");
    }
    assert.equal(ending(state), expected, `${pick} -> ${alternative}`);
  }
});
