import { filterGallery, relationshipMap } from "./reader";
import {
  addRecord,
  bookmark,
  updateArchive,
} from "../../shared/story/archive.ts";
import { $, key, read, tone, write } from "../../shared/ui/base";
import { page } from "../../shared/ui/game";
import {
  type Accord,
  accords,
  advance,
  type Campaign,
  choices,
  connection,
  councilMoves,
  councilTurns,
  fromArchive,
  fuel,
  hasProgress,
  investigation,
  opening,
  owesOil,
  phase,
  type RecordId,
  replayCampaign,
  roundsUsed,
  startDecade,
  startLetter,
  startSecond,
  startThird,
  startWeave,
  startYear,
  stormMoves,
  stormTurns,
  unlockedLeads,
} from "./campaign";
import {
  endings,
  opening as firstText,
  journalEntry,
  transitions,
} from "./chapter";
import {
  cargoNote,
  councilEntries,
  councilOpening,
  finalAfterword,
  finalScenes,
  stormClose,
  stormEntries,
  stormOpening,
} from "./later";
import {
  album,
  correspondence,
  decadeInbox,
  dossier,
  evidenceBoard,
  gallery,
  inbox,
  ledger,
  library,
  locationLabel,
  nextLetters,
  reply,
  roster,
  routeList,
  slotList,
  storeLibrary,
  thirdInbox,
  yearEntry,
} from "./archive";
import {
  collected,
  letterMemory,
  type Library,
  rememberProofs,
  timeline,
  yearMemory,
} from "./checkpoints";
import { letterEntry, letterScene, memoryNotes } from "./finale";
import { atlas, contacts, hornNote, possessions } from "./island";
import {
  investigations,
  isLead,
  isLink,
  links,
  type Plan,
  plans,
  watches,
} from "./rules";
import {
  completeSet,
  fragments,
  pieces,
  reconstruction,
  weaveScene,
} from "./weave";
import { afterScene, districts, type Winter, winters, yearLog } from "./after";
import { decadeLog, decadeScene, type Line, portraits } from "./decade";
import {
  type Contract,
  futures,
  handovers,
  inheritance,
  thirdLog,
  thirdScene,
} from "./third";
import {
  contracts,
  replies,
  secondLog,
  secondPorts,
  secondScene,
} from "./second";
import "./style.css";

const id = "three-days-ashore";
const runKey = key(id, "run");
const recordKey = key(id, "records");
const saved = read<Record<string, unknown> | null>(runKey, null);
let run = (saved && replayCampaign(saved)) ?? opening([])!;
let pendingRun: Campaign | undefined;
const ui = page(
  id,
  "",
  "第一章每次行动推进一个值班时段。第二章有三次防汛行动，防汛开始时补给一格油。第三章有三轮议事，补还油款不占轮次。达成全剧结局后，在开局或结局页展开二周目调查。图鉴会保留取到的证物，两件可互证，集齐三件后可在开局或结局页合查。读完两种夜渡结局后的回信，可进入隐藏终章。新开启终章会带入最新证物和关系，旧路线保留当时的线索。收齐五个终章结局，展开最后一页，两两比对材料并判断第十三响。「等两扇窗都亮」之后，可从图鉴开启后日谈。改建两处、派驻一支班组，再决定冬船去向。从第一年结局的三地来信可接续第二年。冬至回信可进入第三年，选定接班人，安排离任并试班。第三年结局展开「离任以后」，可回访十年后的群岛。前面签下的安排、认识的人和欠下的承诺会影响后续选择。海图可查看地点和回访路线，人物关系图的连线可查看本次来往，人物与行囊可直接发起行动。图鉴可按篇章和收集状态筛选，伏笔回看只显示已读内容。「大字」切换本页字号。查看不花时间，执行会推进当前轮次。离开后从大厅继续。",
  () => {
    run = pendingRun ?? opening([])!;
    pendingRun = undefined;
    render(true);
  },
);
ui.board.insertAdjacentHTML(
  "afterend",
  '<aside class="story-reference" aria-label="故事记录"></aside>',
);
const reference = $(".story-reference");

$(".three-days-ashore .intro").insertAdjacentHTML(
  "beforeend",
  `<div class="guide-tabs" aria-label="随身手册">
    <button data-guide="map">海图</button><button data-guide="people">人物</button><button data-guide="bag">行囊</button>
  </div>`,
);
ui.board.insertAdjacentHTML(
  "beforebegin",
  '<section class="guide" hidden aria-label="随身手册"></section>',
);
const guide = $(".guide");
const tabs = $(".guide-tabs");
ui.board.insertAdjacentHTML(
  "afterend",
  '<nav class="archive-nav" aria-label="路线管理"><button data-archive="slots">存档</button><button data-archive="rewind">章节回溯</button><button data-archive="gallery">结局图鉴</button></nav>',
);
const archiveNav = $(".archive-nav");
const game = $(".game.three-days-ashore");
let large = false;

let displayedBook = library();
let stops: ReturnType<typeof timeline> = [];
function showArchive(view: string, ending?: Accord, message = ""): void {
  displayedBook = library();
  if (ending && !displayedBook.routes[ending]) return showArchive("gallery");
  stops = [];
  let body: string;
  if (view === "gallery")
    body = gallery(
      read<RecordId[]>(recordKey, []),
      displayedBook,
      Boolean(run.save.weave && !run.accord),
    );
  else if (view === "rewind") {
    const route = ending ? displayedBook.routes[ending]! : run.save;
    const target = ending ?? run.accord;
    stops = timeline(route, target);
    body =
      (ending ? `<h3>${finalScenes[ending].title}</h3>` : "") +
      routeList(stops);
  } else body = slotList(displayedBook, run);
  closeGuide();
  guide.innerHTML = `<div class="guide-head"><strong>${view === "gallery" ? "结局图鉴" : view === "rewind" ? "章节回溯" : "管理存档"}</strong><button data-back>返回故事</button></div>
 <nav class="archive-switch">${["slots", "rewind", "gallery"].map((tab, i) => `<button data-archive="${tab}" aria-pressed="${tab === view}">${["存档", "回溯", "图鉴"][i]}</button>`).join("")}</nav>
 <div role="status">${message}</div>${body}`;
  archiveNav.hidden = true;
  guide.hidden = false;
  ui.board.hidden = true;
  reference.hidden = true;
  guide
    .querySelector<HTMLButtonElement>('[aria-pressed="true"]')!
    .focus({ preventScroll: true });
  guide.scrollIntoView({ block: "start" });
}

function changeBook(update: (book: Library) => void, message: string) {
  const book = updateArchive(library(), displayedBook, update);
  if (!book) {
    showArchive("slots", undefined, "存档已在其他页面更新，请重新选择。");
    return false;
  }
  if (!storeLibrary(book)) return false;
  if (message) showArchive("slots", undefined, message);
  return true;
}

function switchRoute(next: Campaign, label: string) {
  if (guide.hidden) displayedBook = library();
  const previous = run.save;
  const active = hasProgress(previous);
  const apply = () => {
    if (
      active &&
      !changeBook((book) => {
        book.previous = bookmark(previous);
      }, "")
    )
      return;
    pendingRun = next;
    ui.restart();
    if (hasProgress(next.save)) ui.start();
  };
  if (active)
    ui.confirmSwitch(
      label + "？",
      "将保留切换前的进度，替换上一次切换备份。手动存档和已见结局会保留。",
      apply,
    );
  else apply();
}

function archiveAction(target: HTMLButtonElement) {
  const data = target.dataset;
  if (data.echo) {
    for (const select of guide.querySelectorAll<HTMLSelectElement>(
      ".gallery-filters select",
    ))
      select.value = "";
    filterGallery(guide);
    const row = guide.querySelector<HTMLDetailsElement>(
      `[data-ending="${data.echo}"]`,
    )!;
    row.open = true;
    row.querySelector("summary")!.focus({ preventScroll: true });
    row.scrollIntoView({ block: "start" });
  } else if (data.decade) openDecade(data.decade);
  else if (data.third) openThird(data.third);
  else if (data.second) openSecond(data.second);
  else if (data.year !== undefined) openYear();
  else if (data.weave !== undefined) openWeave();
  else if (data.letter !== undefined) openLetter();
  else if (data.archive) showArchive(data.archive);
  else if (data.route) showArchive("rewind", data.route as Accord);
  else if (data.rewind !== undefined) {
    const stop = stops[Number(data.rewind)];
    switchRoute(stop.before, "回到「" + stop.label + "」之前");
  } else if (data.load !== undefined) {
    const mark =
      data.load === "previous"
        ? displayedBook.previous
        : displayedBook.slots[Number(data.load)];
    const next = replayCampaign(mark!.save)!;
    switchRoute(next, "读取" + locationLabel(next));
  } else {
    const i = Number(data.save ?? data.clear);
    const clear = data.clear !== undefined;
    const label = "存档 " + (i + 1);
    const save = () =>
      changeBook(
        (book) => {
          book.slots[i] = clear ? null : bookmark(run.save);
        },
        label + (clear ? " 已清空" : " 已保存"),
      );
    if (displayedBook.slots[i]) {
      const cancel = () => $<HTMLDialogElement>("dialog").close();
      ui.ask(
        (clear ? "清空" : "覆盖") + label + "？",
        "原来的手动存档将被替换。当前故事进度和结局图鉴会保留。",
        { 确认: save, 取消: cancel },
        cancel,
        "confirm",
      );
    } else save();
  }
}

archiveNav.addEventListener("click", (event) => {
  const tab = (event.target as Element).closest<HTMLButtonElement>(
    "[data-archive]",
  );
  if (tab && !ui.blocked()) showArchive(tab.dataset.archive!);
});

function closeGuide() {
  archiveNav.hidden = false;
  guide.hidden = true;
  guide.replaceChildren();
  ui.board.hidden = false;
  reference.hidden = false;
  for (const tab of tabs.querySelectorAll("button"))
    tab.setAttribute("aria-expanded", "false");
}

function guideAction(choice: ReturnType<typeof choices>[number]) {
  if (choice.reason)
    return `<p class="guide-lock">${choice.label} · ${choice.reason}</p>`;
  return `<button class="story-option" data-use="${choice.id}">${choice.label}<small>${choice.place}${choice.fuel ? " · " + choice.fuel + " 格油" : ""}</small></button>`;
}

function showGuide(view: string, selected?: string) {
  const hint =
    scene(run).current +
    (run.save.decade ||
    run.save.third ||
    run.save.second ||
    run.save.year ||
    run.save.weave ||
    run.save.finale ||
    run.save.council
      ? ""
      : " · 油 " + fuel(run) + " 格");
  let body: string;
  if (run.save.decade) {
    const decade = run.save.decade;
    const list =
      view === "map"
        ? portraits(decade, !["shareWatch", "cover"].includes(decade.steps[3]))
        : view === "people"
          ? futures(decade.third, decade.line)
          : decadeLog(decade);
    body =
      list
        .map(
          (n) =>
            `<section class="guide-item"><h3>${n.title}</h3><p>${n.text}</p></section>`,
        )
        .join("") || "<p>一张船票，一张缺了你的合影。</p>";
    if (view === "people")
      body = `<details class="route-section"><summary>回看第三年交接记录</summary>${body}</details>`;
    body += choices(run).map(guideAction).join("");
  } else if (run.save.third) {
    const third = run.save.third;
    const list =
      view === "map"
        ? inheritance(third)
        : view === "people"
          ? replies(third.second, third.contract)
          : thirdLog(third);
    body =
      list
        .map(
          (n) =>
            `<section class="guide-item"><h3>${n.title}</h3><p>${n.text}</p></section>`,
        )
        .join("") || "<p>饭盒里有两份申请，等你点名。</p>";
    body += choices(run).map(guideAction).join("");
  } else if (run.save.second) {
    const second = run.save.second;
    if (view === "map")
      body =
        secondPorts(second)
          .map(
            (site) =>
              `<section class="guide-item"><h3>${site.place} · ${site.person}</h3><p>${site.rebuilt ? (site.early ? "春季先建" : "夏季改建") : "未改建"} · ${site.status} · ${site.sailed ? "有班船" : site.base ? "应急值守" : "无固定冬班"}</p>${choices(
                run,
              )
                .filter((item) => item.id === site.id)
                .map(guideAction)
                .join("")}</section>`,
          )
          .join("") +
        (second.steps.length ? choices(run).map(guideAction).join("") : "");
    else if (view === "people")
      body = correspondence(second.first, second.winter, false);
    else
      body =
        secondLog(second)
          .map(
            (note) =>
              `<section class="guide-item"><h3>${note.title}</h3><p>${note.text}</p></section>`,
          )
          .join("") || "<p>等你选定第一封要回的信。</p>";
  } else if (run.save.year) {
    const year = run.save.year;
    if (view === "map")
      body =
        districts(year)
          .map(
            (site) =>
              `<section class="guide-item"><h3>${site.place} · ${site.person}</h3><p>${site.status}</p>${choices(
                run,
              )
                .filter((item) =>
                  [
                    site.id,
                    "staff-" + site.id,
                    "lamp-" + site.id,
                    site.ending,
                  ].includes(item.id),
                )
                .map(guideAction)
                .join("")}</section>`,
          )
          .join("") +
        choices(run)
          .filter((item) =>
            ["chainLights", "reserveBoat", "islandLoop"].includes(item.id),
          )
          .map(guideAction)
          .join("");
    else if (view === "people")
      body = `<section class="route-section">${roster(year)}</section>`;
    else
      body =
        `<section class="guide-item"><h3>港务拨给的物资</h3><p>木料余 ${Math.max(0, 2 - year.steps.length)} 船 · 新班组${year.steps.length >= 3 ? "已派驻" : "待派驻"} · 冬灯${year.steps.length >= 4 ? "已交接" : "待分配"}</p></section>` +
        yearLog(year)
          .map(
            (note) =>
              `<section class="guide-item"><h3>${note.title}</h3><p>${note.text}</p></section>`,
          )
          .join("");
  } else if (run.save.weave) {
    if (view === "map")
      body =
        journal(run)
          .map(
            (note) =>
              `<section class="guide-item"><h3>${note.title}</h3><p>${note.text}</p></section>`,
          )
          .join("") ||
        "<p>尚未核实任何一组。返回故事，选择有共同细节的两份材料。</p>";
    else if (view === "people")
      body =
        "<section class='guide-item'><h3>母亲与程栖</h3><p>谁守着床？谁送你下船？鞋码和口述能帮你分清。</p></section><section class='guide-item'><h3>周姐和调度员</h3><p>周姐拉绳十二次。调度员还记得绳子另一头通往哪里。</p></section>";
    else
      body = pieces
        .map(
          (key) =>
            `<section class="guide-item"><h3>${fragments[key].label}</h3><p>${fragments[key].detail}</p></section>`,
        )
        .join("");
  } else if (run.save.finale) {
    const state = run.save.finale;
    const actions = choices(run);
    if (view === "map")
      body =
        actions.map(guideAction).join("") ||
        "<p>终章已结束，可从图鉴回溯。</p>";
    else
      body =
        memoryNotes(state)
          .map(
            ({ name, item, action, detail }) =>
              `<section class="guide-item"><h3>${view === "people" ? name : item}</h3><p>${detail}</p>${actions
                .filter((choice) => choice.id === action)
                .map(guideAction)
                .join("")}</section>`,
          )
          .join("") + `<p class="archive-tip">${saltMemory(state.memory)}</p>`;
  } else if (view === "map") {
    const sites = atlas(run);
    const site =
      sites.find((item) => item.place === selected) ??
      sites.find((item) => item.actions.some((action) => !action.reason)) ??
      sites[0];
    body = `<div class="island-chart"><span aria-hidden="true">北 ↑</span>${sites.map((item) => `<button style="grid-area:${item.position}" aria-pressed="${item === site}" data-site="${item.place}">${item.place}<small>${item.visited ? "已访" : "未访"}${item.actions.some((action) => !action.reason) ? " · 可去" : ""}</small></button>`).join("")}</div>
   <section class="guide-item"><h3>${site.place}</h3><p>${site.detail}</p>
   ${site.actions.map(guideAction).join("") || "<p>当前没有现场行动。可查看人物或返回故事。</p>"}</section>`;
  } else {
    const actions = choices(run);
    const entries =
      view === "people" ? contacts(run.save) : possessions(run.save);
    body =
      entries
        .map(
          ([
            name,
            detail,
            ...ids
          ]) => `<section class="guide-item"><h3>${name}</h3><p>${detail}</p>
   ${actions
     .filter((item) => ids.includes(item.id) && !item.reason)
     .map(guideAction)
     .join("")}</section>`,
        )
        .join("") ||
      `<p>${view === "people" ? "还没有结识岛民。去旧灯塔找沈姨，或到诊所拜访许医师。" : "还没有随身物品。退水码头的灯箱和北岬钟房值得一查。"}</p>`;
  }
  if (view === "people") {
    const past = run.save.third
      ? "第二年冬至来信"
      : run.save.second
        ? "第一年三地来信"
        : "";
    body =
      relationshipMap(run) +
      (past ? `<h3 class="past-letter">${past}</h3>` : "") +
      body;
  }
  for (const tab of tabs.querySelectorAll("button"))
    tab.setAttribute("aria-expanded", String(tab.dataset.guide === view));
  guide.innerHTML = `<div class="guide-head"><span>${hint}</span><button data-back>返回故事</button></div>${body}`;
  archiveNav.hidden = true;
  guide.hidden = false;
  ui.board.hidden = true;
  reference.hidden = true;
  if (selected)
    guide
      .querySelector<HTMLElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
}

tabs.addEventListener("click", (event) => {
  const tab = (event.target as Element).closest<HTMLButtonElement>(
    "[data-guide]",
  );
  if (!tab || ui.blocked()) return;
  if (tab.getAttribute("aria-expanded") === "true") closeGuide();
  else showGuide(tab.dataset.guide!);
});
guide.addEventListener("change", (event) => {
  if ((event.target as Element).matches(".gallery-filters select"))
    filterGallery(guide);
});
guide.addEventListener("click", (event) => {
  const target = (event.target as Element).closest("button");
  if (!target || ui.blocked()) return;
  if (target.dataset.site) showGuide("map", target.dataset.site);
  else if (target.dataset.use) choose(target.dataset.use);
  else if (!target.hasAttribute("data-back")) archiveAction(target);
  else {
    closeGuide();
    $("#board h2").focus();
  }
});

function button(id: string, place: string, label: string, cost?: number) {
  const tag = cost ? `${place} · ${cost} 格油` : place;
  return `<button class="story-option" type="button" data-decision="${id}">${label}<small>${tag}</small></button>`;
}

function scene(run: Campaign) {
  const { save, accord } = run;
  const { history, plan, storm, council } = save;
  const action = history.at(-1);
  const entry = action ? journalEntry(action, history.slice(0, -1)) : null;
  const stormMove = storm?.at(-1);
  const councilMove = council?.at(-1);
  switch (phase(run)) {
    case "decade":
      return decadeScene(save.decade!);
    case "third":
      return thirdScene(save.third!);
    case "second":
      return secondScene(save.second!);
    case "year":
      return afterScene(save.year!);
    case "weave":
      return weaveScene(save.weave!);
    case "finale":
      return letterScene(save.finale!);
    case "outings":
      return {
        current: watches[history.length],
        title: entry?.title ?? "雾中的交班单",
        text: entry?.text ?? firstText,
        note: entry ? transitions[history.length] : "",
      };
    case "firstPlan":
      return {
        current: "第三日 · 交班",
        title: "在值班簿上落款",
        text: transitions[watches.length],
        note: entry?.text,
      };
    case "firstClose":
      return {
        current: "第一章结束",
        ...endings[plan!],
        note: history.includes("reserve") ? "借油的白绳还留在值班桌上。" : "",
      };
    case "storm":
      return {
        current: `第二章 · 防汛 ${storm!.length + 1} / ${stormTurns}`,
        ...(stormMove ? stormEntries[stormMove] : stormOpening(save)),
        note: stormMove
          ? ""
          : history.length
            ? "防汛补给已到，余油增加一格。"
            : "沿用交班记录，领取两格应急油。",
      };
    case "response":
      return {
        current: "第二章 · 暴雨交班",
        title: "在雨落下来前",
        text: "港内只给出一份交班安排。把已经准备好的方案交给下一班，或者留在岸上就地安置。",
        note: stormMove ? stormEntries[stormMove].text : "",
      };
    case "secondClose":
      return { current: "第二章结束", ...stormClose(save) };
    case "council":
      return {
        current: `第三章 · 议事 ${roundsUsed(council!) + 1} / ${councilTurns}`,
        ...(councilMove ? councilEntries[councilMove] : councilOpening(save)),
      };
    case "accord":
      return {
        current: "第三章 · 最后表决",
        title: "给下一次停航留下规则",
        text: "表决材料即将封存。只签有人愿意执行的条款，有争议的事项可以暂缓。",
        note: councilMove ? councilEntries[councilMove].text : "",
      };
    case "ending":
      return {
        current: save.decade
          ? accord === "lastKnot"
            ? "岁月终章 · 隐藏大结局"
            : "岁月终章 · 十年后"
          : save.third
            ? "复航第三年 · 岁末"
            : save.second
              ? "复航第二年 · 岁末"
              : save.year
                ? "后日谈 · 岁末"
                : save.weave
                  ? "最终隐藏结局"
                  : save.finale
                    ? "隐藏终章 · 尾声"
                    : "全剧结束",
        ...finalScenes[accord!],
        note: finalAfterword(save),
      };
  }
}

function journal({ save }: Campaign) {
  if (save.decade) return decadeLog(save.decade);
  if (save.third) return thirdLog(save.third);
  if (save.second) return secondLog(save.second);
  if (save.year) return yearLog(save.year);
  if (save.weave) return reconstruction(save.weave);
  if (save.finale) {
    const { memory, steps } = save.finale;
    return steps.map((id) => letterEntry(id, memory));
  }
  const firstNotes = save.history.flatMap((id, index) =>
    id === "wait" ? [] : [journalEntry(id, save.history.slice(0, index))],
  );
  return [
    ...firstNotes,
    ...(save.plan ? [endings[save.plan]] : []),
    ...(save.storm ?? []).flatMap((id) =>
      id === "standby" ? [] : [stormEntries[id]],
    ),
    ...(save.response ? [stormClose(save)] : []),
    ...(save.council ?? []).flatMap((id) =>
      id === "listen" ? [] : [councilEntries[id]],
    ),
  ];
}

function isPlan(id: RecordId): id is Plan {
  return Object.hasOwn(plans, id);
}

function archiveOptions(records: RecordId[]) {
  if (hasProgress(run.save)) return "";
  const firstPlans = records.filter(isPlan);
  return firstPlans.length
    ? `<details class="story-archive-start"><summary>沿用已记录的第一章交班</summary>
      <p>直接从第二章开始，只沿用已归档的交班决定。从两格应急油起步，不继承六次行动、余油和借据。</p>
      <div class="story-actions">${firstPlans.map((plan) => button("archive-" + plan, "从第二章开始", endings[plan].title)).join("")}</div>
    </details>`
    : "";
}

const hornActions = new Set([
  "landHorn",
  "bowHorn",
  "flats",
  "sound",
  "shareLog",
  "shareFlag",
  "shoreVoice",
  "boatVoice",
  "watch",
  "crossing",
  "duet",
]);
const cargoActions = new Set([
  "promise",
  "report",
  "trace",
  "radio",
  "ferry",
  "keeper",
  "clerk",
  "beacon",
  "restitution",
]);

function jointNote({ save, accord }: Campaign) {
  const path = connection(save);
  if (!path) return "";
  if (accord)
    return accord === "byHour" || accord === "byName"
      ? ""
      : "九号的卷宗又扎上了白绳。下次议事前，仍有人要问起那十五分钟。";
  if (!save.history.includes(path.visit))
    return (
      (save.history.length === watches.length ? "回溯到第一章。" : "") +
      path.hint
    );
  if (!save.storm?.includes("manifest")) {
    const found = save.storm?.includes(path.event);
    if (stormTurns - (save.storm?.length ?? 0) < (found ? 1 : 2))
      return "回溯到防汛开始，留两轮寻找残页和复原换班簿。";
    return (
      (found ? "" : "暴雨时先" + stormMoves[path.event].label + "，再") +
      "回渡运站复原换班簿。"
    );
  }
  const heard = save.council ?? [];
  const left = councilTurns - roundsUsed(heard);
  const paths = [
    ["consent", "openLedger", "caretaker"],
    ["redact", "caretaker", "vote"],
  ] as const;
  const labels = {
    consent: "本人署名",
    openLedger: "公开签收页",
    caretaker: "学校核实",
    redact: "剪去姓名",
    vote: "执行方签字",
  };
  const options = paths
    .map((steps) => steps.filter((id) => !heard.includes(id)))
    .filter((steps) => steps.length <= left);
  if (!options.length) return "议事时间不足，可回溯到第一次发言前。";
  return options
    .map((steps) =>
      steps.length
        ? steps.map((id) => labels[id]).join(" → ")
        : "材料已齐，最后表决可提出夜班安排。",
    )
    .join("。或选 ");
}

function caseNote(run: Campaign) {
  const { save, accord } = run;
  const file = investigation(save);
  if (!file) return "";
  const found = save.storm?.includes(file.event);
  const spoke = save.council?.includes(file.voice);
  if (accord) {
    if (accord === file.ending) return "";
    if (!found) return "风季过去，最初那条线索仍夹在值班簿里。";
    if (spoke)
      return "证词留在了会议记录里。新安排没能写进公约，下一班还得重新提案。";
    return {
      locker:
        "你没有把布条摆上桌。程栖又值了一夜，天亮时她的拖鞋还放在柜门口。",
      mooring: "你把铭牌还给了丁师傅。徒弟等到散会，默默把那张旧罚单叠好。",
      press:
        "你把拓印浸进了茶水。没人知道收信人是谁，下一袋信也只能等周姐自己买票。",
    }[file.event];
  }
  if (!found) {
    if (!save.history.includes(file.visit))
      return save.history.length === watches.length
        ? "回溯到第一章，留出调查时间。" + file.hint
        : file.hint;
    if (!save.storm) return file.hint;

    if (file.event === "press" && !save.storm.includes("crosscheck")) {
      const needRoad =
        !save.history.includes("audit") &&
        save.plan !== "inquiry" &&
        !save.storm.includes("oldRoad");
      if (needRoad && save.plan !== "hold")
        return "回溯到第一章签发前，选择延长停航，才能从第一轮走旧堤取证。";
      if (stormTurns - save.storm.length < (needRoad ? 3 : 2))
        return "回溯到第二章开头，给签收页和蓝联留出轮次。";
      return needRoad
        ? "先打开旧堤道，再收齐签收页，最后拓印蓝联。"
        : "先收齐两岸签收页，下一轮再拓印蓝联。";
    }
    if (save.storm.length === stormTurns)
      return "回溯到第二章防汛时，留出取证的轮次。";
    if (file.event === "mooring" && !fuel(run))
      return "回溯到第二章用油前，给潜查旧锚留一格油。";
    return "防汛期间，" + stormMoves[file.event].label + "。";
  }
  const steps: (keyof typeof councilMoves)[] = [
    file.voice,
    file.ally,
    "vote" as const,
  ].filter((id) => !save.council?.includes(id));
  if (steps.length > councilTurns - roundsUsed(save.council ?? []))
    return "议事时间不够了。可回溯到本章第一次发言。";
  if (file.ending === "tandem" && owesOil(save)) {
    if (!steps.length) return "回溯到最后一次发言前，先补还油款，再表决。";
    steps.unshift("repay");
  }
  if (!steps.length) return "证词与签字已齐，可以在最后表决中提出新安排。";
  return steps.map((id) => councilMoves[id].label).join(" · ");
}

function saltMemory(memory: string[]) {
  return (
    [
      memory.includes("beacon") ? "阿禾还记得保密的约定。" : "",
      memory.includes("restitution") ? "盐埠的退费记录可以调阅。" : "",
    ].join("") || "尚未达成盐埠呼号或退费结局。"
  );
}

function render(focus = false) {
  const records = read<RecordId[]>(recordKey, []);
  const notes = journal(run);
  const visible: string[] = [];
  const locked: string[] = [];
  const current = phase(run);
  const { save, accord } = run;
  const used =
    current === "storm"
      ? save.storm!
      : current === "council"
        ? save.council!
        : current === "outings"
          ? save.history
          : [];
  closeGuide();
  tabs.querySelector('[data-guide="map"]')!.textContent = save.weave
    ? "证词"
    : "海图";
  const priority: string[] = [];
  const file = investigation(save);
  const note = caseNote(run);
  const path = connection(save);
  const joint = jointNote(run);
  const book = library();
  const filed = rememberProofs(book, save) && storeLibrary(book);
  const leads = !hasProgress(save) || accord ? unlockedLeads(records) : [];
  for (const choice of choices(run)) {
    const cargoAction = cargoActions.has(choice.id);
    const hornAction = hornActions.has(choice.id);
    if (hornAction && !save.history.includes("bellhouse")) continue;
    if (cargoAction && !save.history.includes("parcel")) continue;
    if (save.weave || !choice.reason) {
      const followUp =
        choice.id === path?.event ||
        ["manifest", "consent", "redact", "byName", "byHour"].includes(
          choice.id,
        ) ||
        choice.id === file?.event ||
        choice.id === file?.voice ||
        choice.id === file?.ending ||
        hornAction ||
        choice.id === "bellhouse" ||
        cargoAction ||
        choice.id === "parcel" ||
        (choice.id === "crosscheck" && save.history.includes("report"));
      const row = followUp ? priority : visible;
      row.push(button(choice.id, choice.place, choice.label, choice.fuel));
    } else if (!(used as string[]).includes(choice.id))
      locked.push(
        `<li><strong>${choice.label}</strong><span>${choice.reason}</span></li>`,
      );
  }
  visible.unshift(...priority);
  const content = scene(run);
  const cargo = cargoNote(run);
  const horn = hornNote(run);
  const finalCount = records.filter((record) =>
    Object.hasOwn(accords, record),
  ).length;
  const archiveCount = records.length - finalCount;
  const completed =
    accord || finalCount
      ? 3
      : save.response
        ? 2
        : save.plan || archiveCount
          ? 1
          : 0;
  ui.update(
    completed,
    hasProgress(save) && !accord ? save : null,
    completed > 0,
  );
  const detailsOpen =
    reference.querySelector<HTMLDetailsElement>(".story-log")?.open;
  const balance =
    save.decade ||
    save.third ||
    save.second ||
    save.year ||
    save.weave ||
    save.finale ||
    save.council
      ? ""
      : `<span>${save.storm ? "应急油" : "余油"} <strong>${fuel(run)}</strong> 格</span>`;
  ui.board.innerHTML = `
    <div class="story-scene${save.weave ? " weave-scene" : ""}">
      <div class="story-clock"><span>${content.current}</span>${balance}<button type="button" data-font aria-label="大字阅读" aria-pressed="${large}">大字</button></div>
      <h2 tabindex="-1">${content.title}</h2>
      <p class="story-text">${content.text}</p>
      ${content.note ? `<p class="story-transition">${content.note}</p>` : ""}
    </div>
    ${save.decade ? album(save.decade, accord) : ""}
    ${save.third ? ledger(save.third, accord) : ""}
    ${save.second ? (accord ? nextLetters(save.second, accord) : `<details class="route-section last-year"><summary>去年来信 · ${finalScenes[save.second.winter].title}</summary>${correspondence(save.second.first, save.second.winter, false)}</details>`) : ""}
    ${!hasProgress(save) ? decadeInbox(book) + thirdInbox(book) + inbox(book) : ""}
    ${save.year ? (accord ? correspondence(save.year, accord) : `<details class="route-section roster"><summary>复航名册 · ${districts(save.year).filter((site) => site.ready).length} 处有人值守</summary>${roster(save.year)}</details>`) : ""}
    ${!hasProgress(save) || accord ? yearEntry(records) : ""}
    ${!hasProgress(save) || (accord && !save.weave) ? dossier(records) : ""}
    ${save.weave && !accord ? '<p role="status" class="weave-feedback"></p>' : ""}
    ${save.weave && notes.length ? `<details class="route-section findings"><summary>${accord ? "重读当夜经过" : "已核实的证词"} · ${notes.length} / 4</summary>${notes.map((note) => `<h3>${note.title}</h3><p>${note.text}</p>`).join("")}</details>` : ""}
    ${accord === "byName" || accord === "byHour" || (save.finale && accord) || !hasProgress(save) ? reply(records) : ""}
    ${
      save.finale && !accord
        ? `<details class="route-section"><summary>拆信时的线索与故人</summary>${memoryNotes(
            save.finale,
          )
            .map(({ name, detail }) => `<p>${name} · ${detail}</p>`)
            .join(
              "",
            )}<p>${saltMemory(save.finale.memory)}</p><small>回溯保留拆信时的记录。带入新线索请从图鉴重新拆信。</small></details>`
        : ""
    }
    ${joint ? `<p class="cargo-note"><strong>九号夜渡</strong> ${joint}</p>` : ""}
    ${!hasProgress(save) || accord ? evidenceBoard(records, book, true) : ""}
    ${leads.length ? `<details class="route-section investigations"><summary>二周目调查 · 已解锁 ${leads.length} / 3</summary><p>选一条口述开始新路线，占用第一天上午。</p>${leads.map((id) => `<button data-lead="${id}">${investigations[id].label}</button>`).join("")}</details>` : ""}
    ${filed ? `<p class="story-transition">新的证物或证词已归档，后续周目可用。</p>` : ""}
    ${note ? `<p class="cargo-note"><strong>调查 · ${investigations[save.history[0] as keyof typeof investigations].label}</strong> ${note}</p>` : ""}
    ${horn ? `<p class="cargo-note"><strong>北岬雾号</strong> ${horn}</p>` : ""}
    ${cargo ? `<p class="cargo-note"><strong>盐埠旧票</strong> ${cargo}</p>` : ""}
    ${visible.length ? `<div class="story-actions${save.weave ? " weave-actions" : ""}" aria-label="下一步行动">${visible.join("")}</div>` : ""}`;
  reference.innerHTML = `
    ${locked.length ? `<details class="story-locked"><summary>查看暂时办不到的安排（${locked.length}）</summary><ul>${locked.join("")}</ul></details>` : ""}
    <details class="story-log"${detailsOpen ? " open" : ""}>
      <summary>值班簿（${notes.length}）${archiveCount ? `<span>第一章交班 ${archiveCount} / ${Object.keys(plans).length}</span>` : ""}${finalCount ? `<span>全剧结局 ${finalCount} / ${Object.keys(accords).length}</span>` : ""}</summary>
      ${notes.length ? `<ul>${notes.map((note) => `<li><strong>${note.title}</strong><p>${note.text}</p></li>`).join("")}</ul>` : "<p>首条现场记录会记在这里。</p>"}
      ${records.length ? `<p class="story-archive">已见结局：${records.map((record) => (isPlan(record) ? endings[record].title : finalScenes[record].title)).join("、")}</p>` : ""}
    </details>
    ${archiveOptions(records)}`;
  if (focus) {
    const heading = $("h2[tabindex='-1']");
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: "nearest" });
  }
}

function record(ending: RecordId) {
  const records = read<RecordId[]>(recordKey, []);
  const next = addRecord(records, ending);
  if (next) write(recordKey, next);
}

function openDecade(id: string) {
  if (!Object.hasOwn(handovers, id)) return;
  const line = id as Line;
  const third =
    guide.hidden && run.accord === line
      ? run.save.third
      : (guide.hidden ? library() : displayedBook).routes[line]?.third;
  if (third)
    switchRoute(
      startDecade(third, line),
      "接续《" + finalScenes[line].title + "》，回到十年后的群岛",
    );
}
function openThird(id: string) {
  if (!Object.hasOwn(contracts, id)) return;
  const contract = id as Contract;
  const second =
    guide.hidden && run.accord === contract
      ? run.save.second
      : (guide.hidden ? library() : displayedBook).routes[contract]?.second;
  if (second)
    switchRoute(
      startThird(second, contract),
      "接续《" + finalScenes[contract].title + "》，开启复航第三年",
    );
}
function openSecond(id: string) {
  if (!Object.hasOwn(winters, id)) return;
  const winter = id as Winter;
  const year =
    guide.hidden && run.accord === winter
      ? run.save.year
      : (guide.hidden ? library() : displayedBook).routes[winter]?.year;
  if (year)
    switchRoute(
      startSecond(year, winter),
      "沿用《" + finalScenes[winter].title + "》的来信，开启第二年",
    );
}

function openYear() {
  const legacy = yearMemory(read<RecordId[]>(recordKey, []), library());
  if (legacy)
    switchRoute(startYear(legacy), "带上最新的故人和旧约，开始复航第一年");
}

function openWeave() {
  if (completeSet(read<RecordId[]>(recordKey, [])))
    switchRoute(startWeave(), "摊开五份终章材料");
}
function openLetter() {
  const memory = letterMemory(read<RecordId[]>(recordKey, []), library());
  if (memory) switchRoute(startLetter(memory), "拆开母亲的回信，进入隐藏终章");
}

function decide(event: MouseEvent) {
  if (ui.blocked()) return;
  const font = (event.target as Element).closest<HTMLButtonElement>(
    "[data-font]",
  );
  if (font) {
    large = !large;
    game.classList.toggle("large-type", large);
    font.setAttribute("aria-pressed", String(large));
    return;
  }
  const line = (event.target as Element).closest<HTMLButtonElement>(
    "[data-decade]",
  )?.dataset.decade;
  if (line) return openDecade(line);
  const contract = (event.target as Element).closest<HTMLButtonElement>(
    "[data-third]",
  )?.dataset.third;
  if (contract) return openThird(contract);
  const winter = (event.target as Element).closest<HTMLButtonElement>(
    "[data-second]",
  )?.dataset.second;
  if (winter) return openSecond(winter);
  if ((event.target as Element).closest("[data-year]")) return openYear();
  if ((event.target as Element).closest("[data-weave]")) return openWeave();
  if ((event.target as Element).closest("[data-letter]")) return openLetter();
  const link = (event.target as Element).closest<HTMLButtonElement>(
    "[data-link]",
  )?.dataset.link;
  if (link && isLink(link)) {
    const records = read<RecordId[]>(recordKey, []);
    const next = advance(
      opening([])!,
      link,
      records,
      collected(records, library().proofs).length === 3,
    );
    if (next) switchRoute(next, "合查「" + links[link].label + "」");
    return;
  }
  const lead = (event.target as Element).closest<HTMLButtonElement>(
    "[data-lead]",
  )?.dataset.lead;
  if (lead && isLead(lead)) {
    const next = advance(opening([])!, lead, read<RecordId[]>(recordKey, []));
    if (next)
      switchRoute(next, "开始调查「" + investigations[lead].label + "」");
    return;
  }
  if (run.accord) return;
  const decision = (event.target as Element).closest<HTMLButtonElement>(
    "button[data-decision]",
  )?.dataset.decision;
  if (decision) choose(decision);
}

function choose(decision: string) {
  let next: Campaign | null;
  if (decision.startsWith("archive-")) {
    const plan = decision.slice("archive-".length) as Plan;
    if (
      hasProgress(run.save) ||
      !read<RecordId[]>(recordKey, []).filter(isPlan).includes(plan)
    )
      return;
    next = fromArchive(plan);
  } else next = advance(run, decision);
  if (!next) {
    if (run.save.weave) {
      const reason = choices(run).find((item) => item.id === decision)?.reason;
      if (reason) {
        const feedback = $(".weave-feedback");
        feedback.textContent = reason;
        feedback.scrollIntoView({ block: "nearest" });
      }
    }
    return;
  }

  ui.start();
  if (next.save.plan && !run.save.plan) record(next.save.plan);
  if (next.accord) {
    record(next.accord);
    if (read<RecordId[]>(recordKey, []).includes(next.accord)) {
      const book = library();
      book.routes[next.accord] = next.save;
      storeLibrary(book);
    }
    ui.finish();
  }
  run = next;
  tone();
  render(true);
}

ui.board.addEventListener("click", decide);
reference.addEventListener("click", decide);
render();
if (hasProgress(run.save)) ui.resume();
