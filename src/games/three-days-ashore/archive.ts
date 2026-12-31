import { key, read, write } from "../../shared/ui/base";
import {
  type Accord,
  accords,
  type Campaign,
  fuel,
  phase,
  type RecordId,
  replayCampaign,
  unlockedLeads,
} from "./campaign";
import { endings } from "./chapter";
import {
  type Bookmark,
  emptyLibrary,
  type Library,
  timeline,
} from "./checkpoints";
import { finalScenes } from "./later";
import { investigations, type Plan, plans, watches } from "./rules";

const libraryKey = key("three-days-ashore", "checkpoints");
export function library() {
  return read<Library>(libraryKey, emptyLibrary());
}
export function storeLibrary(value: Library) {
  return write(libraryKey, value);
}

const hints: Record<Accord, string> = {
  respite: "二周目 · 找到九号床的去向，让医师和看守人交班。",
  tandem: "二周目 · 两个绳结之间，需要一张能签字的海图。",
  returnPost: "二周目 · 只有两岸都能查到的编号，才能代替姓名。",
  mutual: "让船方和岸上接待点一起承诺，别忘了旧借据。",
  measured: "保留一张实测海图，议事时确认限载条件。",
  accountable: "追查两岸的交接记录，再找现场的人核实。",
  essential: "同一张转运表上，既要有船位，也要有床位。",
  beacon: "替送票人保密，听一听红门里的电台。",
  restitution: "从公开的货号追到六份船资，再把缴费人接回来。",
  watch: "把钟房里唯一的铜簧留在岸上，去最远的蛎棚听一次。",
  crossing: "带着黄旗和一格油，去试一条雾里的航线。",
  duet: "雾号只能装一次，但另一方仍然值得回访。",
  deferred: "最后表决时，也可以把签字的机会留给明天。",
};

export function locationLabel(run: Campaign) {
  const { save } = run;
  switch (phase(run)) {
    case "outings":
      return "第一章 · " + watches[save.history.length];
    case "firstPlan":
      return "第一章 · 签发前";
    case "firstClose":
      return "第一章 · " + endings[save.plan!].title;
    case "storm":
      return "第二章 · 防汛第 " + (save.storm!.length + 1) + " 轮";
    case "response":
      return "第二章 · 交班前";
    case "secondClose":
      return "第二章 · 已交班";
    case "council":
      return "第三章 · 议事";
    case "accord":
      return "第三章 · 表决前";
    case "ending":
      return "结局 · " + finalScenes[run.accord!].title;
  }
}

function summary(mark: Bookmark) {
  const restored = replayCampaign(mark.save)!;
  const last = timeline(restored.save).at(-1);
  const date = new Date(mark.time).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `<p>${locationLabel(restored)} · ${date}</p><small>${last?.label ?? "沿用首章交班"} · 油 ${fuel(restored)} 格</small>`;
}

export function slotList(book: Library, run: Campaign) {
  const playable = run.save.history.length || run.save.plan;
  const cards = book.slots.map(
    (
      slot,
      i,
    ) => `<section class="guide-item"><h3>存档 ${i + 1}</h3>${slot ? summary(slot) : "<p>空位</p>"}
 <div class="slot-actions">${slot ? `<button data-load="${i}">读取</button>` : ""}
 ${playable ? `<button data-save="${i}">${slot ? "覆盖" : "保存到此处"}</button>` : ""}
 ${slot ? `<button data-clear="${i}">清空</button>` : ""}</div></section>`,
  );
  return `<p class="archive-tip">${run.accord ? "已通关，保存时记录最后表决前的进度。" : playable ? "当前自动续玩 · " + locationLabel(run) : "行动后可手动保存。大厅继续游戏会打开最近的自动进度。"}</p>${cards.join("")}
 ${book.previous ? `<section class="guide-item"><h3>上次切换前</h3>${summary(book.previous)}<button data-load="previous">恢复这条路线</button></section>` : ""}`;
}

export function routeList(stops: ReturnType<typeof timeline>) {
  if (!stops.length) return "<p>做出选择后，这里会出现可回溯的决定点。</p>";
  const titles = ["停航交班", "灯号之外", "复航公约"];
  return (
    `<p class="archive-tip">选择要重新决定的一步。之后取得的物品、承诺和用掉的油会一起回退。</p>` +
    titles
      .map((title, i) => {
        const rows = stops
          .map(({ chapter, label }, n) =>
            chapter === i + 1
              ? `<button data-rewind="${n}"><small>回到选择前</small>${label}</button>`
              : "",
          )
          .join("");
        return rows
          ? `<details class="route-section" ${i === stops.at(-1)!.chapter - 1 ? "open" : ""}><summary>第${"一二三"[i]}章 · ${title}</summary>${rows}</details>`
          : "";
      })
      .join("")
  );
}

export function gallery(records: RecordId[], book: Library) {
  const ids = Object.keys(accords) as Accord[];
  const unlocked = ids.filter((id) => records.includes(id));
  const handoffs = (Object.keys(plans) as Plan[]).filter((plan) =>
    records.includes(plan),
  );
  return (
    `<p class="archive-tip">全剧结局 ${unlocked.length} / ${ids.length} · 首章交班 ${handoffs.length} / ${Object.keys(plans).length}</p>` +
    ids
      .map((id, i) => {
        const seen = records.includes(id);
        const scene = finalScenes[id];
        return `<details class="route-section"><summary>${seen ? "✓ " + scene.title : "未发现 · 线索 " + (i + 1)}</summary>
 <p>${seen ? scene.text : hints[id]}</p>
 ${
   seen
     ? unlockedLeads([id])
         .map(
           (lead) =>
             `<small>二周目已解锁 · ${investigations[lead].label}。回到首次行动或重新开局即可调查。</small>`,
         )
         .join("")
     : ""
 }
 ${seen ? (book.routes[id] ? `<button data-route="${id}">回溯最近一次达成路线</button>` : "<small>旧记录仅保留结局，再次达成后可回溯。</small>") : ""}</details>`;
      })
      .join("") +
    (handoffs.length
      ? `<details class="route-section"><summary>已签发的首章交班</summary>${handoffs.map((plan) => `<h3>${endings[plan].title}</h3><p>${endings[plan].text}</p>`).join("")}</details>`
      : "")
  );
}
