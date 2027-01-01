import assert from "node:assert/strict";
import test from "node:test";
import baseline from "../fixtures/story-v2-baseline.json" with { type: "json" };
import {
  advance,
  choices,
  fromArchive,
  hasProgress,
  opening,
  owesOil,
  phase,
  replayCampaign,
  roundsUsed,
  unlockedLeads,
} from "../../src/games/three-days-ashore/campaign.ts";
import { timeline } from "../../src/games/three-days-ashore/checkpoints.ts";
import { completeSet } from "../../src/games/three-days-ashore/weave.ts";
import {
  parseBackup,
  previousBackup,
  restore,
  snapshot,
} from "../../src/platform/storage/backup.ts";
import { store } from "../fixtures/storage.mjs";

const BEST = "three-days-ashore:classic:best";
const CHECKPOINTS = "three-days-ashore:classic:checkpoints";
const RECORDS = "three-days-ashore:classic:records";
const RUN = "three-days-ashore:classic:run";
const STATS = "three-days-ashore:classic:stats";

function sample(name) {
  return parseBackup(JSON.stringify(baseline.samples[name]));
}

function replayed(backup) {
  const run = replayCampaign(backup.data[RUN]);
  assert.ok(run, "saved position must replay");
  return run;
}

function options(run, records = []) {
  const list = choices(run, records);
  return {
    enabled: list.filter((option) => !option.reason).map((option) => option.id),
    locked: Object.fromEntries(
      list
        .filter((option) => option.reason)
        .map((option) => [option.id, option.reason]),
    ),
  };
}

test("four V1.9-L baseline samples restore, export and undo without losing data", () => {
  assert.deepEqual(Object.keys(baseline.samples), [
    "legacyRecords",
    "councilBorrowedOil",
    "weaveSingleMaterial",
    "decadeTwoStopsWithSlot",
  ]);
  for (const [name, value] of Object.entries(baseline.samples)) {
    const backup = parseBackup(JSON.stringify(value));
    const storage = store();
    restore(storage, backup, snapshot(storage));
    assert.deepEqual(snapshot(storage).data, value.data, name);
    restore(storage, previousBackup(storage), snapshot(storage));
    assert.deepEqual(snapshot(storage).data, {}, name);
  }
});

test("legacy records-only sample stays at the opening with archived handoffs", () => {
  const backup = sample("legacyRecords");
  assert.equal(backup.data[RUN], undefined);
  assert.equal(backup.data[CHECKPOINTS], undefined);
  assert.deepEqual(backup.data[RECORDS], ["relay", "mutual", "hold", "watch"]);
  assert.equal(backup.data[STATS].rounds, 2);
  assert.equal(backup.data[BEST], 3);

  const records = backup.data[RECORDS];
  const start = opening([]);
  assert.equal(hasProgress(start.save), false);
  assert.equal(phase(start), "outings");
  assert.deepEqual(
    records.filter((id) =>
      ["relay", "passage", "inquiry", "medical", "hold"].includes(id),
    ),
    ["relay", "hold"],
  );
  assert.deepEqual(unlockedLeads(records), ["cot", "knot"]);
  assert.deepEqual(options(start, records), {
    enabled: ["cot", "knot", "dispatch", "clinic", "wharf", "tower", "wait"],
    locked: {
      pilot: "先弄清昨夜是哪个班组卸了货",
      survey: "最快要等第二天上午的低潮",
      repair: "要从码头找来备用灯，并查清灯塔的线路",
      shelter: "先约到医师，或查到她留在站里的求援单",
      audit: "需要停航记录和一份来自现场的凭据",
      shore: "先确认航道，或让对岸认出我们的灯号",
      parcel: "先找到卸货单上的灯箱",
      promise: "先查明油布包的来历",
      report: "要有包裹编号和停航原始联",
      bellhouse: "找守塔人或老船工问钟房的小路",
      landHorn: "先去北岬钟房取铜簧",
      bowHorn: "先去北岬钟房取铜簧",
      reserve: "得先有人肯为渡运站作保",
    },
  });

  const archived = fromArchive("relay");
  assert.equal(phase(archived), "storm");
  assert.deepEqual(archived.save, { history: [], plan: "relay", storm: [] });
  assert.deepEqual(
    choices(archived)
      .filter((option) => !option.reason)
      .map((option) => option.id),
    ["signal", "shelterCheck", "standby"],
  );
});

test("borrowed-oil council sample keeps its mid-session debt and choices", () => {
  const backup = sample("councilBorrowedOil");
  assert.deepEqual(backup.data[RECORDS], ["medical"]);
  assert.equal(backup.data[STATS], undefined);
  assert.equal(backup.data[BEST], 2);
  const run = replayed(backup);
  assert.equal(phase(run), "council");
  assert.deepEqual(run.save.history, [
    "clinic",
    "dispatch",
    "shelter",
    "reserve",
    "wait",
    "wait",
  ]);
  assert.deepEqual(run.save.storm, ["lift", "shelterCheck", "oldRoad"]);
  assert.equal(run.save.response, "ward");
  assert.deepEqual(run.save.council, ["doctor"]);
  assert.equal(roundsUsed(run.save.council), 1);
  assert.equal(owesOil(run.save), true);
  assert.deepEqual(
    timeline(backup.data[RUN]).map((stop) => stop.label),
    [
      "给诊所送油",
      "调出停航记录",
      "和医师拟定转运名单",
      "向渔船借一格应急油",
      "留守，等下一个值班时段",
      "留守，等下一个值班时段",
      "保留停航令，先为诊所开专班",
      "为许医师派一趟转运船",
      "请程栖清点接待条件",
      "打开旧堤道，把人接进学校",
      "把有限船位优先留给诊所",
      "请医师核对转运顺序",
    ],
  );
  assert.deepEqual(options(run, backup.data[RECORDS]), {
    enabled: ["caretaker", "repay", "vote", "listen"],
    locked: {
      captains: "需要已经建立联系的接应船",
      chart: "需要首章实测记录或防汛时的带航记录",
      doctor: "本章已办",
      openLedger: "需要上一章留存的原件或两岸签收记录",
      keeper: "需保守秘密并接通盐埠电台",
      clerk: "需追查乙七的收款记录",
      shoreVoice: "需要沈姨亲历滩头试响，或收到船方的黄旗",
      boatVoice: "需要丁师傅亲自试航，或收到岸上的潮册",
    },
  });

  assert.equal(advance(run, "doctor"), null);
  assert.equal(advance(run, "essential"), null);
  const repaid = advance(run, "repay");
  assert.deepEqual(repaid.save.council, ["doctor", "repay"]);
  assert.equal(roundsUsed(repaid.save.council), 1);
  assert.equal(owesOil(repaid.save), false);
  assert.equal(phase(repaid), "council");
  assert.equal(
    choices(repaid, backup.data[RECORDS]).find(
      (option) => option.id === "repay",
    ).reason,
    "本章已办",
  );
  const heard = advance(run, "caretaker");
  assert.deepEqual(heard.save.council, ["doctor", "caretaker"]);
  assert.equal(owesOil(heard.save), true);
  assert.equal(phase(heard), "council");
});

test("single-material weave sample keeps one pending material and its sources", () => {
  const backup = sample("weaveSingleMaterial");
  const { data } = backup;
  const records = data[RECORDS];
  assert.equal(completeSet(records), true);
  assert.deepEqual(data[RUN], { history: [], weave: ["cloth"] });
  assert.equal(data[STATS].rounds, 15);
  assert.equal(data[BEST], 3);
  assert.equal(Object.keys(data[CHECKPOINTS].routes).length, 15);
  assert.deepEqual(Object.keys(data[CHECKPOINTS].bonds), [
    "nightShift",
    "apprentice",
    "receipt",
  ]);
  assert.deepEqual(Object.keys(data[CHECKPOINTS].proofs), [
    "cot",
    "knot",
    "carbon",
  ]);
  assert.deepEqual(data[CHECKPOINTS].slots, [null, null, null]);
  assert.equal(data[CHECKPOINTS].previous, undefined);

  const run = replayed(backup);
  assert.equal(phase(run), "weave");
  assert.deepEqual(
    timeline(data[RUN]).map((stop) => stop.label),
    ["第1组 · 门后的鞋袋"],
  );
  assert.deepEqual(options(run, records), {
    enabled: ["cloth", "air"],
    locked: {
      stub: "这两份材料没有共同的记号。谁提到穿走了三十八码的鞋？",
      window: "这两份材料没有共同的记号。谁提到穿走了三十八码的鞋？",
      shift: "这两份材料没有共同的记号。谁提到穿走了三十八码的鞋？",
    },
  });

  const released = advance(run, "cloth");
  assert.deepEqual(released.save.weave, []);
  assert.equal(phase(released), "weave");
  const paired = advance(run, "air");
  assert.deepEqual(paired.save.weave, ["cloth", "air"]);
  assert.equal(phase(paired), "weave");
  assert.equal(advance(run, "window"), null);
});

test("two-stop decade sample restores its manual slot and next visit choice", () => {
  const backup = sample("decadeTwoStopsWithSlot");
  const { data } = backup;
  assert.equal(data[STATS].rounds, 19);
  assert.equal(data[BEST], 3);
  assert.equal(Object.keys(data[CHECKPOINTS].routes).length, 19);
  assert.equal(Object.keys(data[CHECKPOINTS].bonds).length, 3);
  assert.equal(Object.keys(data[CHECKPOINTS].proofs).length, 3);
  assert.equal(data[CHECKPOINTS].slots[1], null);
  assert.equal(data[CHECKPOINTS].slots[2], null);
  assert.deepEqual(data[CHECKPOINTS].slots[0].save, data[RUN]);

  const run = replayed(backup);
  assert.equal(phase(run), "decade");
  assert.equal(run.save.decade.line, "doorClass");
  assert.equal(run.save.decade.third.contract, "satchel");
  assert.equal(run.save.decade.third.second.winter, "reserveBoat");
  assert.deepEqual(run.save.decade.steps, ["inlet", "pier"]);
  assert.deepEqual(
    timeline(data[RUN]).map((stop) => stop.label),
    ["去北汊看船头背面", "去盐埠认领退信"],
  );
  assert.deepEqual(options(run), {
    enabled: ["homeEarly"],
    locked: {},
  });
  assert.equal(advance(run, "shareWatch"), null);
  const next = advance(run, "homeEarly");
  assert.deepEqual(next.save.decade.steps, ["inlet", "pier", "homeEarly"]);
  assert.equal(phase(next), "decade");

  const slot = replayCampaign(data[CHECKPOINTS].slots[0].save);
  assert.deepEqual(slot, run);
});

test("removing a required prerequisite rejects the sample and keeps current data", () => {
  const mutations = [
    {
      name: "councilBorrowedOil",
      mutate(data) {
        data[RUN].history = data[RUN].history.filter((id) => id !== "reserve");
      },
    },
    {
      name: "weaveSingleMaterial",
      mutate(data) {
        data[RECORDS] = data[RECORDS].filter((id) => id !== "homecoming");
      },
    },
    {
      name: "decadeTwoStopsWithSlot",
      mutate(data) {
        data[RECORDS] = data[RECORDS].filter((id) => id !== "doorClass");
      },
    },
  ];
  for (const { name, mutate } of mutations) {
    const storage = store();
    restore(storage, sample("legacyRecords"), snapshot(storage));
    const before = snapshot(storage);
    const damaged = structuredClone(baseline.samples[name]);
    mutate(damaged.data);
    assert.throws(() => parseBackup(JSON.stringify(damaged)), /损坏/, name);
    assert.throws(() => restore(storage, damaged, before), /损坏/, name);
    assert.deepEqual(snapshot(storage).data, before.data, name);
  }
});
