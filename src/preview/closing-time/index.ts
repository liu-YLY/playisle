import {
  addRecord,
  type Bookmark,
  bookmark,
  updateArchive,
} from "../../shared/story/archive.ts";
import {
  actionsHtml,
  archiveSwitch,
  bondMap,
  choiceButton,
  confirmSwitchRun,
  filterGallery,
  focusPanelTab,
  focusStory,
  galleryFilters,
  galleryGroup,
  type GalleryGroup,
  lockedChoices,
  panelHeader,
  previousCard,
  rewindButton,
  sceneHtml,
  slotCard,
  typeToggle,
} from "../../shared/story/reader.ts";
import "../../shared/story/reader.css";
import { $, read, tone, write } from "../../shared/ui/base.ts";
import { gameShell } from "../../shared/ui/game.ts";
import {
  type ClosingArchive,
  emptyClosingArchive,
  keys,
  validArchive,
} from "../../stories/closing-time/archive.ts";
import {
  actionLog,
  bonds,
  dossier,
  endingGroups,
  endingInfo,
  endingOrder,
  scene,
} from "../../stories/closing-time/content.ts";
import {
  advance,
  choices,
  type ClosingEnding,
  type ClosingState,
  ending,
  investigated,
  opening,
  restore,
  trail,
} from "../../stories/closing-time/rules.ts";
import "./style.css";

const archiveTabs = [
  { id: "slots", label: "存档" },
  { id: "rewind", label: "回溯" },
  { id: "gallery", label: "结局图鉴" },
];

let pendingRun: ClosingState | undefined;
const saved = read<unknown>(keys.run, null);
let run = restore(saved) ?? opening(records().length > 0);

function records(): ClosingEnding[] {
  const value = read<unknown>(keys.records, []);
  return Array.isArray(value)
    ? value.filter(
        (id): id is ClosingEnding =>
          typeof id === "string" && endingOrder.includes(id as ClosingEnding),
      )
    : [];
}

function library(): ClosingArchive {
  const value = read<unknown>(keys.archive, emptyClosingArchive());
  return validArchive(value) ? value : emptyClosingArchive();
}

const ui = gameShell({
  title: "闭馆之后",
  art: "closing-time",
  gameLabel: "闭馆之后 · 预览样例",
  labels: ["本局进度", "已完成结局"],
  metric: null,
  value: String,
  best: 0,
  tip: "",
  rules:
    "这是悬疑调查的可玩预览，不在默认大厅展示。闭馆后珍本《潮汐手稿》失窃，你有六次行动，在借阅厅、修复室、夜间值班室、编目室和旧书库之间询问、出示证物、搜查。线索页把事实、口述与玩家推断分开记录；结案时要选定主张、证据组合与公开范围，按材料落卷为查明真相、保护证人、保留疑点或误判。看过任一结局后再开局可用第二次调查的视角：值班室多一条可调阅的线索，但结论仍要靠本局证据。暂停、新开一局、重开确认、存档与回溯都由公共游戏页和阅读组件提供。",
  story: true,
  practice: false,
  storageKey: (kind) => "closing-time:classic:" + kind,
  stats: null,
  newGame: () => {
    run = pendingRun ?? opening(records().length > 0);
    pendingRun = undefined;
    write(keys.run, ending(run) || !run.steps.length ? null : run);
    render(true);
  },
});

ui.board.insertAdjacentHTML(
  "afterend",
  '<aside class="story-reference" aria-label="故事记录"></aside>',
);
const reference = $(".story-reference");
$(".closing-time .intro").insertAdjacentHTML(
  "beforeend",
  `<div class="guide-tabs" aria-label="随身手册">
    <button data-guide="people">人物</button>
    <button data-guide="clues">线索</button>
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
  '<nav class="archive-nav" aria-label="路线管理"><button data-archive="slots">存档</button><button data-archive="rewind">回溯</button><button data-archive="gallery">结局图鉴</button></nav>',
);
const archiveNav = $(".archive-nav");
const game = $(".game.closing-time");
const type = typeToggle(game);

let displayedBook = library();
let stops: NonNullable<ReturnType<typeof trail>> = [];

function location(state: ClosingState) {
  return scene(state).title;
}

function summary(mark: Bookmark<ClosingState>) {
  const state = mark.save;
  const result = ending(state);
  const last = trail(state.steps, state.second)?.at(-1);
  const date = new Date(mark.time).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `<p>${result ? "结局" : "已行动 " + investigated(state) + " 步"} · ${date}</p><small>${result ? endingInfo[result].title : last ? last.choice.label : "还没开始调查"}</small>`;
}

function slotsView(book: ClosingArchive, state: ClosingState) {
  const playable = state.steps.length > 0;
  const cards = book.slots.map((slot, i) =>
    slotCard({
      index: i,
      summary: slot ? summary(slot) : "<p>空位</p>",
      filled: Boolean(slot),
      playable,
    }),
  );
  const tip = ending(state)
    ? "已结案，保存时记录最后的进度。"
    : playable
      ? "当前自动续玩 · " + location(state)
      : "行动后可手动保存。";
  return `<p class="archive-tip">${tip}</p>${cards.join("")}${book.previous ? previousCard(summary(book.previous)) : ""}`;
}

function routeView(list: typeof stops) {
  if (!list.length)
    return `<p class="archive-tip">做出选择后，这里会出现可回溯的决定点。</p>`;
  return `<p class="archive-tip">选择要重新决定的一步。之后的行动、证词和访问权会一起回退，已发现结局会保留。</p><details class="route-section" open><summary>本局行动</summary>${list.map((stop, n) => rewindButton(n, stop.choice.label)).join("")}</details>`;
}

function galleryView() {
  const seen = records();
  const blocks: GalleryGroup[] = endingGroups.map((group) => ({
    name: group.name,
    seen: group.ids.filter((id) => seen.includes(id)).length,
    total: group.ids.length,
    rows: group.ids
      .map((id) => {
        const found = seen.includes(id);
        const info = endingInfo[id];
        const index = endingOrder.indexOf(id);
        const route = displayedBook.routes[id];
        return `<details class="route-section" data-ending="${id}" data-state="${found ? "seen" : "missing"}"><summary>${found ? "✓ " + info.title : "未发现 · 结局 " + (index + 1)}</summary>
 <p>${found ? info.text : info.hint}</p>
 ${found ? (route ? `<button data-route="${id}">回溯最近一次达成路线</button>` : "<small>旧记录仅保留结局，再次达成后可回溯。</small>") : ""}</details>`;
      })
      .join(""),
  }));
  return `<p class="archive-tip">已发现结局 ${seen.length} / ${endingOrder.length} · 归档 ${displayedBook.rounds} 次</p>${galleryFilters(blocks, { groupLabel: "类型" })}${blocks.map(galleryGroup).join("")}`;
}

function showArchive(view: string, route?: ClosingEnding, message = ""): void {
  displayedBook = library();
  if (route && !displayedBook.routes[route]) return showArchive("gallery");
  stops = [];
  let body: string;
  if (view === "gallery") body = galleryView();
  else if (view === "rewind") {
    const state = route ? displayedBook.routes[route]! : run;
    stops = trail(state.steps, state.second) ?? [];
    body =
      (route ? `<h3>${endingInfo[route].title}</h3>` : "") + routeView(stops);
  } else body = slotsView(displayedBook, run);
  closeGuide();
  guide.innerHTML = `${panelHeader(view === "gallery" ? "结局图鉴" : view === "rewind" ? "路线回溯" : "管理存档")}${archiveSwitch(archiveTabs, view)}<div role="status">${message}</div>${body}`;
  archiveNav.hidden = true;
  guide.hidden = false;
  ui.board.hidden = true;
  reference.hidden = true;
  focusPanelTab(guide);
  guide.scrollIntoView({ block: "start" });
}

function changeBook(update: (book: ClosingArchive) => void, message: string) {
  const book = updateArchive(library(), displayedBook, update);
  if (!book) {
    showArchive("slots", undefined, "存档已在其他页面更新，请重新选择。");
    return false;
  }
  if (!write(keys.archive, book)) return false;
  if (message) showArchive("slots", undefined, message);
  return true;
}

function switchRoute(next: ClosingState, label: string) {
  if (guide.hidden) displayedBook = library();
  const previous = run;
  const active = previous.steps.length > 0;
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
    if (next.steps.length > 0) ui.start();
  };
  confirmSwitchRun(ui, active, label, apply);
}

function archiveAction(target: HTMLButtonElement) {
  const data = target.dataset;
  if (data.archive) showArchive(data.archive);
  else if (data.route) showArchive("rewind", data.route as ClosingEnding);
  else if (data.rewind !== undefined) {
    const stop = stops[Number(data.rewind)];
    switchRoute(stop.before, "回到「" + stop.choice.label + "」之前");
  } else if (data.load !== undefined) {
    const mark =
      data.load === "previous"
        ? displayedBook.previous
        : displayedBook.slots[Number(data.load)];
    const next = mark ? restore(mark.save) : null;
    if (next) switchRoute(next, "读取「" + location(next) + "」");
  } else {
    const i = Number(data.save ?? data.clear);
    const clear = data.clear !== undefined;
    const label = "存档 " + (i + 1);
    const save = () =>
      changeBook(
        (book) => {
          book.slots[i] = clear ? null : bookmark(run);
        },
        label + (clear ? " 已清空" : " 已保存"),
      );
    if (displayedBook.slots[i]) {
      const cancel = () => $<HTMLDialogElement>("dialog").close();
      ui.ask(
        (clear ? "清空" : "覆盖") + label + "？",
        "原来的手动存档将被替换。当前调查进度和结局图鉴会保留。",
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

function showGuide(view: string) {
  const known = bonds(run);
  const sheet = dossier(run);
  const group = (name: string, lines: string[], empty: string) =>
    `<section class="guide-item"><h3>${name}</h3><ul class="clue-list">${
      lines.length
        ? lines.map((line) => `<li>${line}</li>`).join("")
        : `<li>${empty}</li>`
    }</ul></section>`;
  const body =
    view === "people"
      ? (known.length
          ? bondMap("人物关系", known)
          : '<p class="archive-tip">关系图只显示已经问出来的关系。还没问到任何人，先去各处问问。</p>') +
        '<p class="archive-tip">人物页只记录已经问过的话；同一份证物先交给谁，会改变他们后面的说法与你能进的门。</p>'
      : group("事实", sheet.facts, "还没有取得物证或书证。") +
        group("口述", sheet.statements, "还没有听到任何人开口。") +
        group("推断", sheet.inferences, "还没有能写下的推断。") +
        '<p class="archive-tip">事实是手里的物证与书证，口述是别人说过的话，推断是据此写下的判断；结案时只有事实与口述能组合成证据，推断不能当证据。</p>';
  guide.innerHTML = panelHeader(scene(run).current, "span") + body;
  for (const tab of tabs.querySelectorAll("button")) {
    const active = tab.getAttribute("data-guide") === view;
    tab.setAttribute("aria-expanded", String(active));
  }
  archiveNav.hidden = true;
  guide.hidden = false;
  ui.board.hidden = true;
  reference.hidden = true;
  guide
    .querySelector<HTMLButtonElement>("[data-back]")
    ?.focus({ preventScroll: true });
}

tabs.addEventListener("click", (event) => {
  const tab = (event.target as Element).closest<HTMLButtonElement>(
    "[data-guide]",
  );
  if (!tab || ui.blocked()) return;
  const current = tab.getAttribute("aria-expanded") === "true";
  if (current) closeGuide();
  else showGuide(tab.dataset.guide!);
});

guide.addEventListener("change", (event) => {
  if ((event.target as Element).matches(".gallery-filters select"))
    filterGallery(guide, "没有符合条件的结局，换个类型或状态试试。");
});

guide.addEventListener("click", (event) => {
  const target = (event.target as Element).closest("button");
  if (!target || ui.blocked()) return;
  if (target.dataset.use) choose(target.dataset.use);
  else if (target.hasAttribute("data-back")) {
    closeGuide();
    focusStory(ui.board);
  } else archiveAction(target);
});

function render(focus = false) {
  closeGuide();
  const list = choices(run);
  const logOpen =
    reference.querySelector<HTMLDetailsElement>(".story-log")?.open;
  const buttons = list
    .filter((choice) => !choice.reason)
    .map((choice) =>
      choiceButton({
        id: choice.id,
        label: choice.label,
        detail: [choice.place, choice.detail].filter(Boolean).join(" · "),
      }),
    );
  const lockedCount = list.filter((choice) => choice.reason).length;
  const history = actionLog(run);
  const seen = records();
  ui.board.innerHTML = `${sceneHtml(scene(run), { large: type.active })}
    ${actionsHtml(buttons)}`;
  reference.innerHTML = `
    ${lockedCount ? `<details class="story-locked"><summary>查看暂时办不到的安排（${lockedCount}）</summary><ul>${lockedChoices(list)}</ul></details>` : ""}
    <details class="story-log"${logOpen ? " open" : ""}>
      <summary>本局行动（${history.length}）</summary>
      ${history.length ? `<ul>${history.map((note) => `<li><strong>${note.title}</strong><p>${note.text}</p></li>`).join("")}</ul>` : "<p>第一次行动后会记在这里。</p>"}
      ${seen.length ? `<p class="story-archive">已发现结局：${seen.map((id) => endingInfo[id].title).join("、")}</p>` : ""}
    </details>`;
  if (focus) focusStory(ui.board);
}

function decide(event: MouseEvent) {
  if (ui.blocked()) return;
  const font = (event.target as Element).closest<HTMLButtonElement>(
    "[data-font]",
  );
  if (font) {
    font.setAttribute("aria-pressed", String(type.toggle()));
    return;
  }
  const decision = (event.target as Element).closest<HTMLButtonElement>(
    "button[data-decision]",
  )?.dataset.decision;
  if (decision) choose(decision);
}

function choose(decision: string) {
  const next = advance(run, decision);
  if (!next) return;
  ui.start();
  const result = ending(next);
  if (result) {
    const updated = addRecord(records(), result);
    if (updated) write(keys.records, updated);
    const book = library();
    book.routes[result] = next;
    book.rounds += 1;
    write(keys.archive, book);
    ui.finish();
  }
  run = next;
  write(keys.run, result ? null : run);
  tone();
  render(true);
}

ui.board.addEventListener("click", decide);
render();
if (run.steps.length) ui.resume();
