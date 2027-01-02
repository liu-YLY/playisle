import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  actionsHtml,
  archiveSwitch,
  bondMap,
  choiceButton,
  galleryFilters,
  galleryGroup,
  lockedChoices,
  lockedNote,
  panelHeader,
  previousCard,
  rewindButton,
  sceneHtml,
  slotCard,
} from "../../src/shared/story/reader.ts";
import { bookmark, validBookmark } from "../../src/shared/story/archive.ts";
import {
  emptyLostArchive,
  keys,
  validArchive,
} from "../../src/stories/lost-property/archive.ts";
import {
  bonds,
  endingGroups,
  endingInfo,
  endingOrder,
  scene,
  stepNotes,
} from "../../src/stories/lost-property/content.ts";
import * as lost from "../fixtures/lost-property-story.mjs";

test("shared scene and choice markup keeps the reading contract", () => {
  const markup = sceneHtml(
    {
      current: "候车室",
      title: "末班车的失物",
      text: "第一段。\n\n第二段。",
      note: "过渡",
    },
    { large: false, balance: "<span>余油 2</span>", sceneClass: "weave-scene" },
  );
  assert.match(markup, /class="story-scene weave-scene"/);
  assert.match(markup, /<span>候车室<\/span><span>余油 2<\/span>/);
  assert.match(markup, /data-font aria-label="大字阅读" aria-pressed="false"/);
  assert.match(markup, /<h2 tabindex="-1">末班车的失物<\/h2>/);
  assert.match(markup, /第一段。\n\n第二段。/);
  assert.match(markup, /<p class="story-transition">过渡<\/p>/);
  assert.match(
    sceneHtml({ current: "结局", title: "终点", text: "完" }, { large: true }),
    /aria-pressed="true"/,
  );

  assert.equal(
    choiceButton({ id: "tower", label: "去灯塔", detail: "旧灯塔", cost: 1 }),
    '<button class="story-option" type="button" data-decision="tower">去灯塔<small>旧灯塔 · 1 格油</small></button>',
  );
  assert.equal(
    choiceButton(
      { id: "tower", label: "去灯塔", detail: "旧灯塔" },
      "data-use",
    ),
    '<button class="story-option" type="button" data-use="tower">去灯塔<small>旧灯塔</small></button>',
  );
  assert.equal(
    choiceButton({ id: "tower", label: "去灯塔", reason: "已经去过" }),
    "",
  );
  assert.equal(
    lockedNote({ id: "tower", label: "去灯塔", reason: "已经去过" }),
    '<p class="guide-lock">去灯塔 · 已经去过</p>',
  );
  assert.equal(
    lockedChoices([
      { id: "a", label: "甲", reason: "" },
      { id: "b", label: "乙", reason: "办不到" },
    ]),
    "<li><strong>乙</strong><span>办不到</span></li>",
  );
  assert.equal(actionsHtml(["", ""]), "");
  assert.match(
    actionsHtml(["<button>甲</button>"], { className: "weave-actions" }),
    /class="story-actions weave-actions"/,
  );
});

test("shared relationship, gallery and archive markup is reusable", () => {
  assert.equal(bondMap("人物关系图", []), "");
  const map = bondMap("人物关系图", [
    { from: "你", via: "作证", to: "司机", detail: "写了工号。" },
  ]);
  assert.match(map, /<h3>人物关系图<\/h3>/);
  assert.match(map, /<b>你<\/b><span>作证<\/span><b>司机<\/b>/);
  assert.match(map, /<p>写了工号。<\/p>/);

  const groups = [
    { name: "交还失物", seen: 1, total: 2, rows: "<p>甲</p>" },
    { name: "错过末班", seen: 0, total: 1, rows: "<p>乙</p>" },
  ];
  const filters = galleryFilters(groups, { groupLabel: "分组" });
  assert.match(filters, /<select data-shelf>/);
  assert.match(filters, /全部分组/);
  assert.match(filters, /交还失物 · 1\/2/);
  assert.match(filters, /显示 3 个结局/);
  const group = galleryGroup(groups[0]);
  assert.match(group, /data-group="交还失物"/);
  assert.match(group, /<h3>交还失物<span>1 \/ 2<\/span><\/h3>/);
  assert.match(panelHeader("管理存档"), /<strong>管理存档<\/strong>/);
  assert.match(panelHeader("提示", "span"), /<span>提示<\/span>/);
  assert.match(
    archiveSwitch(
      [
        { id: "slots", label: "存档" },
        { id: "gallery", label: "图鉴" },
      ],
      "gallery",
    ),
    /data-archive="gallery" aria-pressed="true"/,
  );
  const slot = slotCard({
    index: 1,
    summary: "<p>空位</p>",
    filled: false,
    playable: true,
  });
  assert.match(slot, /<h3>存档 2<\/h3>/);
  assert.match(slot, /data-save="1"/);
  assert.doesNotMatch(slot, /data-load|data-clear/);
  assert.match(
    slotCard({
      index: 0,
      summary: "<p>已存</p>",
      filled: true,
      playable: false,
    }),
    /data-load="0"[\s\S]*data-clear="0"/,
  );
  assert.match(previousCard("<p>旧路线</p>"), /data-load="previous"/);
  assert.match(
    rewindButton(2, "问司机"),
    /<button data-rewind="2"><small>回到选择前<\/small>问司机<\/button>/,
  );
});

test("the short story provides text, relationships and grouped endings", () => {
  assert.deepEqual(
    endingGroups.flatMap((group) => group.ids),
    endingOrder,
  );
  assert.equal(new Set(endingOrder).size, 4);
  for (const id of endingOrder) {
    const info = endingInfo[id];
    assert.ok(info.title && info.text && info.hint, id);
    assert.ok(info.hint.length > 4, id);
  }
  for (const id of Object.keys(stepNotes)) assert.ok(lost.isValidChoice(id));

  const opening = lost.opening();
  const first = scene(opening);
  assert.equal(first.title, "末班车的失物");
  assert.ok(first.text.includes("\n\n"));
  assert.match(first.note, /图鉴/);
  assert.equal(
    scene(lost.advance(opening, "checkTicket")).title,
    "票口剪了一个缺口",
  );
  assert.equal(scene(lost.advance(opening, "askDriver")).title, "司机愿意作证");
  const claim = lost.replayCampaign({
    steps: ["checkTicket", "returnLost"],
  });
  assert.equal(scene(claim).title, endingInfo.ticketClaim.title);
  assert.equal(scene(claim).current, "末班车 · 结局");
  assert.deepEqual(
    bonds(opening).map((row) => row.via),
    ["待询问", "待送还", "未核对"],
  );
  assert.deepEqual(
    bonds(claim).map((row) => row.via),
    ["已失信", "已送还", "已核对"],
  );
  assert.notDeepEqual(bonds(opening), bonds(claim));
});

test("the preview archive validation accepts saves and rejects broken data", () => {
  assert.deepEqual(emptyLostArchive(), {
    slots: [null, null, null],
    routes: {},
    rounds: 0,
  });
  assert.equal(keys.run, "lost-property:classic:run");
  assert.ok(
    validBookmark(
      bookmark(lost.opening(), 1),
      (save) => lost.restore(save) !== null,
    ),
  );
  assert.equal(
    lost.restore({ steps: ["checkTicket"], ticketUsed: false }),
    null,
  );
  assert.equal(lost.restore({ steps: ["checkTicket", "askDriver"] }), null);
  const claim = lost.replayCampaign({ steps: ["checkTicket", "returnLost"] });
  const archive = {
    ...emptyLostArchive(),
    slots: [bookmark(lost.opening(), 1), null, null],
    previous: bookmark(lost.advance(lost.opening(), "askDriver"), 2),
    routes: { ticketClaim: claim },
    rounds: 3,
  };
  assert.equal(validArchive(archive), true);
  assert.equal(validArchive(structuredClone(archive)), true);
  assert.equal(validArchive({ ...archive, slots: [null, null] }), false);
  assert.equal(validArchive({ ...archive, rounds: -1 }), false);
  assert.equal(validArchive({ ...archive, routes: { unknown: claim } }), false);
  assert.equal(
    validArchive({
      ...archive,
      slots: [bookmark({ steps: [], ticketUsed: true }, 1), null, null],
    }),
    false,
  );
  assert.equal(validArchive({ ...archive, previous: null }), false);
  assert.equal(validArchive(null), false);
});

test("shared story reader stays free of game, DOM and storage references", () => {
  const source = readFileSync(
    new URL("../../src/shared/story/reader.ts", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(source, /\bfrom\s+["']/);
  assert.doesNotMatch(
    source,
    /\b(localStorage|sessionStorage|indexedDB|document|window|fetch)\b/,
  );
  assert.doesNotMatch(
    source,
    /three-days-ashore|lost-property|shared\/ui|platform\//,
  );
});
