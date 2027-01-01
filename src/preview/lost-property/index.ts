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
  emptyLostArchive,
  keys,
  type LostArchive,
  validArchive,
} from "../../stories/lost-property/archive.ts";
import {
  bonds,
  endingGroups,
  endingInfo,
  endingOrder,
  scene,
  stepNotes,
} from "../../stories/lost-property/content.ts";
import {
  advance,
  choices,
  ending,
  type LostEnding,
  type LostState,
  opening,
  restore,
  trail,
} from "../../stories/lost-property/rules.ts";
import "./style.css";

const archiveTabs = [
  { id: "slots", label: "存档" },
  { id: "rewind", label: "回溯" },
  { id: "gallery", label: "图鉴" },
];

let pendingRun: LostState | undefined;
const saved = read<unknown>(keys.run, null);
let run = restore(saved) ?? opening();

function records(): LostEnding[] {
  const value = read<unknown>(keys.records, []);
  return Array.isArray(value)
    ? value.filter(
        (id): id is LostEnding =>
          typeof id === "string" && endingOrder.includes(id as LostEnding),
      )
    : [];
}

function library(): LostArchive {
  const value = read<unknown>(keys.archive, emptyLostArchive());
  return validArchive(value) ? value : emptyLostArchive();
}

const ui = gameShell({
  title: "末班车的失物",
  art: "lost-property",
  gameLabel: "末班车的失物 · 预览样例",
  labels: ["本局进度", "已完成结局"],
  metric: null,
  value: String,
  best: 0,
  tip: "",
  rules:
    "这是文字冒险引擎的预览样例，不在默认大厅展示。每次行动推进一页，两次行动内把失物送到值班室，或者错过末班车。核对车票会让司机拒绝担保；请司机作证则留下签名。「大字」切换字号；人物、存档、回溯和图鉴只供查看，不推进故事。",
  story: true,
  practice: false,
  storageKey: (kind) => "lost-property:classic:" + kind,
  stats: null,
  newGame: () => {
    run = pendingRun ?? opening();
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
$(".lost-property .intro").insertAdjacentHTML(
  "beforeend",
  `<div class="guide-tabs" aria-label="随身手册">
    <button data-guide="people">人物</button>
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
const game = $(".game.lost-property");
const type = typeToggle(game);

let displayedBook = library();
let stops: NonNullable<ReturnType<typeof trail>> = [];

function location(state: LostState) {
  return scene(state).current;
}

function summary(mark: Bookmark<LostState>) {
  const state = mark.save;
  const result = ending(state);
  const last = trail(state.steps)?.at(-1);
  const date = new Date(mark.time).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `<p>${result ? "结局" : "已选择 " + state.steps.length + " 步"} · ${date}</p><small>${result ? endingInfo[result].title : last ? last.choice.label : "刚走进候车室"}</small>`;
}

function slotsView(book: LostArchive, state: LostState) {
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
    ? "已通关，保存时记录最后的进度。"
    : playable
      ? "当前自动续玩 · " + location(state)
      : "行动后可手动保存。";
  return `<p class="archive-tip">${tip}</p>${cards.join("")}${book.previous ? previousCard(summary(book.previous)) : ""}`;
}

function routeView(list: typeof stops) {
  if (!list.length)
    return `<p class="archive-tip">做出选择后，这里会出现可回溯的决定点。</p>`;
  return `<p class="archive-tip">选择要重新决定的一步。之后的失物去向和人物关系会一起回退，已见结局会保留。</p><details class="route-section" open><summary>本局决定</summary>${list.map((stop, n) => rewindButton(n, stop.choice.label)).join("")}</details>`;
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
        return `<details class="route-section" data-ending="${id}" data-state="${found ? "seen" : "missing"}"><summary>${found ? "✓ " + info.title : "未发现 · 线索 " + (index + 1)}</summary>
 <p>${found ? info.text : info.hint}</p>
 ${found ? (route ? `<button data-route="${id}">回溯最近一次达成路线</button>` : "<small>旧记录仅保留结局，再次达成后可回溯。</small>") : ""}</details>`;
      })
      .join(""),
  }));
  return `<p class="archive-tip">已发现结局 ${seen.length} / ${endingOrder.length} · 通关 ${displayedBook.rounds} 次</p>${galleryFilters(blocks, { groupLabel: "分组" })}${blocks.map(galleryGroup).join("")}`;
}

function showArchive(view: string, route?: LostEnding, message = ""): void {
  displayedBook = library();
  if (route && !displayedBook.routes[route]) return showArchive("gallery");
  stops = [];
  let body: string;
  if (view === "gallery") body = galleryView();
  else if (view === "rewind") {
    const state = route ? displayedBook.routes[route]! : run;
    stops = trail(state.steps) ?? [];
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

function changeBook(update: (book: LostArchive) => void, message: string) {
  const book = updateArchive(library(), displayedBook, update);
  if (!book) {
    showArchive("slots", undefined, "存档已在其他页面更新，请重新选择。");
    return false;
  }
  if (!write(keys.archive, book)) return false;
  if (message) showArchive("slots", undefined, message);
  return true;
}

function switchRoute(next: LostState, label: string) {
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
  else if (data.route) showArchive("rewind", data.route as LostEnding);
  else if (data.rewind !== undefined) {
    const stop = stops[Number(data.rewind)];
    switchRoute(stop.before, "回到「" + stop.choice.label + "」之前");
  } else if (data.load !== undefined) {
    const mark =
      data.load === "previous"
        ? displayedBook.previous
        : displayedBook.slots[Number(data.load)];
    const next = mark ? restore(mark.save) : null;
    if (next) switchRoute(next, "读取" + location(next));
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

function showGuide() {
  guide.innerHTML =
    panelHeader(scene(run).current, "span") +
    bondMap("人物关系", bonds(run)) +
    '<p class="archive-tip">选择会改变司机是否愿意作证，以及失物能否赶在熄灯前送到值班室。</p>';
  for (const tab of tabs.querySelectorAll("button"))
    tab.setAttribute("aria-expanded", "true");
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
  if (tab.getAttribute("aria-expanded") === "true") closeGuide();
  else showGuide();
});

guide.addEventListener("change", (event) => {
  if ((event.target as Element).matches(".gallery-filters select"))
    filterGallery(guide, "没有符合条件的结局，换个分组或状态试试。");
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
        detail: choice.place,
      }),
    );
  const lockedCount = list.filter((choice) => choice.reason).length;
  const history = run.steps.map((id) => stepNotes[id]);
  const seen = records();
  ui.board.innerHTML = `${sceneHtml(scene(run), { large: type.active })}
    ${actionsHtml(buttons)}`;
  reference.innerHTML = `
    ${lockedCount ? `<details class="story-locked"><summary>查看暂时办不到的安排（${lockedCount}）</summary><ul>${lockedChoices(list)}</ul></details>` : ""}
    <details class="story-log"${logOpen ? " open" : ""}>
      <summary>本局决定（${history.length}）</summary>
      ${history.length ? `<ul>${history.map((note) => `<li><strong>${note.title}</strong><p>${note.text}</p></li>`).join("")}</ul>` : "<p>第一次选择后会记在这里。</p>"}
      ${seen.length ? `<p class="story-archive">已见结局：${seen.map((id) => endingInfo[id].title).join("、")}</p>` : ""}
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
