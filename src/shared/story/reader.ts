export type StoryScene = {
  current: string;
  title: string;
  text: string;
  note?: string;
};

export type StoryChoice = {
  id: string;
  label: string;
  detail?: string;
  cost?: number;
  reason?: string;
};

export type Bond = {
  from: string;
  via: string;
  to: string;
  detail: string;
};

export type GalleryGroup = {
  name: string;
  seen: number;
  total: number;
  rows: string;
};

export type PanelTab = {
  id: string;
  label: string;
};

export function sceneHtml(
  scene: StoryScene,
  options: { large: boolean; balance?: string; sceneClass?: string },
) {
  return `<div class="story-scene${options.sceneClass ? " " + options.sceneClass : ""}">
      <div class="story-clock"><span>${scene.current}</span>${options.balance ?? ""}<button type="button" data-font aria-label="大字阅读" aria-pressed="${options.large}">大字</button></div>
      <h2 tabindex="-1">${scene.title}</h2>
      <p class="story-text">${scene.text}</p>
      ${scene.note ? `<p class="story-transition">${scene.note}</p>` : ""}
    </div>`;
}

export function choiceButton(choice: StoryChoice, attribute = "data-decision") {
  if (choice.reason) return "";
  const detail = [choice.detail, choice.cost ? choice.cost + " 格油" : ""]
    .filter(Boolean)
    .join(" · ");
  return `<button class="story-option" type="button" ${attribute}="${choice.id}">${choice.label}${detail ? `<small>${detail}</small>` : ""}</button>`;
}

export function lockedNote(choice: StoryChoice) {
  return `<p class="guide-lock">${choice.label} · ${choice.reason}</p>`;
}

export function lockedChoices(choices: readonly StoryChoice[]) {
  return choices
    .filter((choice) => choice.reason)
    .map(
      (choice) =>
        `<li><strong>${choice.label}</strong><span>${choice.reason}</span></li>`,
    )
    .join("");
}

export function actionsHtml(
  buttons: readonly string[],
  options: { label?: string; className?: string } = {},
) {
  const rows = buttons.filter(Boolean);
  if (!rows.length) return "";
  return `<div class="story-actions${options.className ? " " + options.className : ""}" aria-label="${options.label ?? "下一步行动"}">${rows.join("")}</div>`;
}

export function bondMap(
  title: string,
  rows: readonly Bond[],
  hint = "本次路线 · 点连线查看来往",
) {
  if (!rows.length) return "";
  return `<section class="bond-map"><h3>${title}</h3><small>${hint}</small>${rows
    .map(
      (row) =>
        `<details><summary><b>${row.from}</b><span>${row.via}</span><b>${row.to}</b></summary><p>${row.detail}</p></details>`,
    )
    .join("")}</section>`;
}

export function galleryGroup(group: GalleryGroup) {
  return `<section class="ending-group" data-group="${group.name}"><h3>${group.name}<span>${group.seen} / ${group.total}</span></h3>${group.rows}</section>`;
}

export function galleryFilters(
  groups: readonly GalleryGroup[],
  options: { groupLabel?: string } = {},
) {
  const total = groups.reduce((count, group) => count + group.total, 0);
  return `<div class="gallery-filters"><label>${options.groupLabel ?? "篇章"}<select data-shelf><option value="">全部${options.groupLabel ?? "篇章"}</option>${groups.map(({ name, seen, total: size }) => `<option value="${name}">${name} · ${seen}/${size}</option>`).join("")}</select></label><label>收集状态<select data-seen><option value="">全部</option><option value="seen">已发现</option><option value="missing">未发现</option></select></label></div><small role="status" data-results>显示 ${total} 个结局</small>`;
}

export function filterGallery(
  root: ParentNode,
  emptyText = "没有符合条件的结局，试试其他篇章或状态。",
) {
  const section =
    root.querySelector<HTMLSelectElement>("[data-shelf]")?.value ?? "";
  const mode =
    root.querySelector<HTMLSelectElement>("[data-seen]")?.value ?? "";
  let count = 0;
  for (const group of root.querySelectorAll<HTMLElement>(".ending-group")) {
    let visible = 0;
    for (const row of group.querySelectorAll<HTMLDetailsElement>(
      "[data-ending]",
    )) {
      row.hidden = !!(
        (section && group.dataset.group !== section) ||
        (mode && row.dataset.state !== mode)
      );
      if (!row.hidden) visible++;
    }
    group.hidden = !visible;
    count += visible;
  }
  const results = root.querySelector<HTMLElement>("[data-results]");
  if (results)
    results.textContent = count ? "显示 " + count + " 个结局" : emptyText;
}

export function panelHeader(
  lead: string,
  leadTag: "strong" | "span" = "strong",
  backLabel = "返回故事",
) {
  return `<div class="guide-head"><${leadTag}>${lead}</${leadTag}><button data-back>${backLabel}</button></div>`;
}

export function archiveSwitch(
  tabs: readonly PanelTab[],
  active: string,
  attribute = "data-archive",
) {
  return `<nav class="archive-switch">${tabs
    .map(
      (tab) =>
        `<button ${attribute}="${tab.id}" aria-pressed="${tab.id === active}">${tab.label}</button>`,
    )
    .join("")}</nav>`;
}

export function slotCard(options: {
  index: number;
  summary: string;
  filled: boolean;
  playable: boolean;
}) {
  const { index, summary, filled, playable } = options;
  return `<section class="guide-item"><h3>存档 ${index + 1}</h3>${summary}
 <div class="slot-actions">${filled ? `<button data-load="${index}">读取</button>` : ""}
 ${playable ? `<button data-save="${index}">${filled ? "覆盖" : "保存到此处"}</button>` : ""}
 ${filled ? `<button data-clear="${index}">清空</button>` : ""}</div></section>`;
}

export function previousCard(summary: string) {
  return `<section class="guide-item"><h3>上次切换前</h3>${summary}<button data-load="previous">恢复这条路线</button></section>`;
}

export function rewindButton(index: number, label: string) {
  return `<button data-rewind="${index}"><small>回到选择前</small>${label}</button>`;
}

export function focusStory(board: HTMLElement) {
  const heading = board.querySelector<HTMLElement>("h2");
  if (!heading) return;
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "nearest" });
}

export function focusPanelTab(panel: HTMLElement) {
  panel
    .querySelector<HTMLElement>('[aria-pressed="true"]')
    ?.focus({ preventScroll: true });
}

export function typeToggle(container: HTMLElement) {
  let large = false;
  return {
    get active() {
      return large;
    },
    toggle() {
      large = !large;
      container.classList.toggle("large-type", large);
      return large;
    },
  };
}

export function confirmSwitchRun(
  ui: {
    confirmSwitch: (title: string, message: string, apply: () => void) => void;
  },
  active: boolean,
  label: string,
  apply: () => void,
) {
  if (!active) {
    apply();
    return;
  }
  ui.confirmSwitch(
    label + "？",
    "将保留切换前的进度，替换上一次切换备份。手动存档和已见结局会保留。",
    apply,
  );
}
