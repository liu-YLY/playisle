import { echoBook, shelf } from "./reader";
import { key, read, write } from "../../shared/ui/base";
import {
  type Accord,
  accords,
  type Campaign,
  connections,
  fuel,
  hasProgress,
  phase,
  type RecordId,
  replayCampaign,
  unlockedLeads,
} from "./campaign";
import { endings } from "./chapter";
import {
  type Bookmark,
  collected,
  emptyLibrary,
  type Library,
  timeline,
} from "./checkpoints";
import { finalScenes } from "./later";
import {
  investigations,
  type Link,
  links,
  type Plan,
  plans,
  watches,
} from "./rules";

import { completeSet, fragments, pieces } from "./weave";
import {
  type After,
  districts,
  seasons,
  type Winter,
  winters,
  yearEnd,
} from "./after";
import { afterTen, type Decade, hours, portraits } from "./decade";
import { futures, handovers, inheritance, shifts, type Third } from "./third";
import { contracts, replies, type Second, terms } from "./second";

export function decadeInbox(book: Library) {
  const ids = (Object.keys(handovers) as (keyof typeof handovers)[]).filter(
    (id) => book.routes[id]?.third,
  );
  if (!ids.length) return "";
  return `<details class="route-section decade"><summary>十年后 · 岁月终章</summary>${ids.map((id) => `<button data-decade="${id}">${finalScenes[id].title}<small>${finalScenes[book.routes[id]!.third!.contract].title}</small></button>`).join("")}</details>`;
}
export function album(state: Decade, ending?: Accord) {
  return `<details class="route-section album" ${ending ? "open" : ""}><summary>${ending ? "十年合影" : "故人名册"} · ${finalScenes[state.line].title}</summary><small>${finalScenes[state.third.second.winter].title} · ${finalScenes[state.third.contract].title}</small>${(ending ? afterTen(state, ending) : portraits(state)).map((n) => `<h3>${n.title}</h3><p>${n.text}</p>`).join("")}</details>`;
}
export function thirdInbox(book: Library) {
  const ids = (Object.keys(contracts) as (keyof typeof contracts)[]).filter(
    (id) => book.routes[id]?.second,
  );
  if (!ids.length) return "";
  return `<details class="route-section succession"><summary>复航第三年 · 群岛传承</summary>${ids.map((id) => `<button data-third="${id}">${finalScenes[id].title}<small>${finalScenes[book.routes[id]!.second!.winter].title}</small></button>`).join("")}</details>`;
}
export function ledger(state: Third, ending?: Accord) {
  return `<details class="route-section ledger" ${ending ? "open" : ""}><summary>${ending ? "离任以后" : "交班簿"} · ${finalScenes[state.contract].title}</summary><small>${finalScenes[state.second.winter].title}</small>${(ending ? futures(state, ending) : inheritance(state)).map((n) => `<h3>${n.title}</h3><p>${n.text}</p>`).join("")}${ending ? `<button data-decade="${ending}">岁月终章 · 十年后再回群岛</button>` : ""}</details>`;
}
export function inbox(book: Library) {
  const ids = (Object.keys(winters) as Winter[]).filter(
    (id) => book.routes[id]?.year,
  );
  if (!ids.length) return "";
  return `<details class="route-section inbox"><summary>复航第二年 · 选择去年来信</summary><p>沿用这次的改建、班组和冬船，不合并其他周目的安排。</p>${ids
    .map((id) => {
      const first = book.routes[id]!.year!;
      const sites = districts(first);
      return `<button data-second="${id}">${finalScenes[id].title}<small>春建 · ${sites.find((s) => s.id === first.steps[0])!.place} · 夏建 · ${sites.find((s) => s.id === first.steps[1])!.place} · 驻地 · ${sites.find((s) => s.crew)!.place}</small></button>`;
    })
    .join("")}</details>`;
}
export function nextLetters(state: Second, ending: Accord) {
  return `<details class="route-section replies" open><summary>冬至回信 · 复航第二年</summary><small>沿用《${finalScenes[state.winter].title}》的安排</small>${replies(
    state,
    ending,
  )
    .map((item) => `<h3>${item.title}</h3><p>${item.text}</p>`)
    .join(
      "",
    )}<button data-third="${ending}">群岛传承 · 进入复航第三年</button></details>`;
}
export function yearEntry(records: RecordId[]) {
  return records.includes("bothLights")
    ? `<section class="route-section year-entry"><button data-year>后日谈 · 复航第一年<small>带上各周目留下的人情与旧约</small></button></section>`
    : "";
}
export function roster(year: After) {
  return (
    districts(year)
      .map(
        (site) =>
          `<h3>${site.place} · ${site.person}</h3><p>${site.status}。<br>${site.why}。</p>`,
      )
      .join("") +
    `<p>${year.legacy.includes("mutual") || year.legacy.includes("duet") ? "两岸已有接力约定。有证人和旧约的地方可借旧址轮班。" : "有证人和旧约的地方可自行轮班。达成两岸互助或共同发令后，还能借用旧址。"}${year.legacy.includes("watch") ? "沈姨的预警表还在，可留船救急。" : ""}</p><small>回溯沿用年初的名册。带入新增记录请重新进入后日谈。</small>`
  );
}
export function correspondence(year: After, ending: Accord, playable = true) {
  return `<details class="route-section letters" open><summary>三地来信 · 一年后</summary>${yearEnd(
    year,
    ending,
  )
    .map((note) => `<h3>${note.title}</h3><p>${note.text}</p>`)
    .join(
      "",
    )}${playable ? `<button data-second="${ending}">带着这三封信进入复航第二年</button>` : ""}</details>`;
}
const libraryKey = key("three-days-ashore", "checkpoints");
export function library() {
  return read<Library>(libraryKey, emptyLibrary());
}
export function storeLibrary(value: Library) {
  return write(libraryKey, value);
}

const hints: Record<Accord, string> = {
  shoreDesk: "第三年 · 让阿满在改建或自建的教室试班，邮袋班要先补课。",
  tideLine: "第三年 · 让小砚跟直达船实习，缺课可留师傅补足。",
  circleLine: "第三年 · 环线实习后，给小砚留齐六个人。",
  fogLine: "第三年 · 安排应急队的小砚试一次岸船对答。",
  twinLine: "第三年 · 两地轮岗过的学徒可以共同署名。",
  familyTable: "十年后 · 留在灶间，读完信。",
  rollCall:
    "十年后 · 回访学校，让阿满参与接班，请学徒值夜。学校需要首年改建，或由护理班搭起新屋。",
  returnSail: "十年后 · 去北汊，请继承船班的新人接手。",
  doorBell: "十年后 · 去盐埠取信，再回家吃饭。",
  leaveBook: "十年后 · 借调后没安排轮岗，第三年又未补班，十年后替人值守。",
  lastKnot:
    "十年后 · 至少两地落实旧约，继承环线或两地轮班。把有旧约的一站留到最后，三枚章到手后让学徒接班。",
  doorClass: "第三年 · 从邮袋班或没有教室的地方出发，带上讲义。",
  footLine: "第三年 · 先送人回家，航照可以再等一年。",
  careClass: "第二年 · 回复程栖，请人带教并留下护理班。",
  chartClass: "第二年 · 沿丁师傅的潮图办学，给学徒留下教室。",
  stampClass: "第二年 · 帮周姐办邮务班，别错过秋季实习。",
  roaming: "第二年 · 在三站环线上用甲板上课，断堤时选择随船实习。",
  watchClass: "第二年 · 找到接过冬灯的应急值守点，借船坞实训。",
  satchel: "第二年 · 断堤时，邮袋也能把课送出去。",
  nightSchool: "后日谈 · 让岬角学校有人接夜班，把冬灯留给程栖。",
  newPilot: "后日谈 · 让丁师傅的学徒接住冬灯。",
  islandPost: "后日谈 · 给盐埠安排人手和固定停靠时间。",
  islandLoop: "后日谈 · 三地都有常驻人手，才接得住同一盏灯。",
  reserveBoat: "后日谈 · 用听潮滩的预警轮值表留一艘应急船。",
  bothLights: "最后一页 · 集齐五个终章结局，查清报班绳的最后一响。",
  forwarding: "终章 · 用一小时走完那十五分钟，再看看旧信该寄往哪里。",
  homecoming: "终章 · 问完以后，给母亲留一顿饭的时间。",
  keepsake: "终章 · 盐埠的呼号能找到当年抱你过海的人。",
  correction: "终章 · 沿着退费记录核对那张免票。",
  relayBook: "终章 · 请三位证人带上各自保管的那一角。",
  byName: "合查 · 谁能决定那张纸上该留下谁的名字？",
  byHour: "合查 · 留下时刻，给不愿署名的人一个席位。",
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
    case "decade":
      return "岁月终章 · " + hours[save.decade!.steps.length];
    case "third":
      return "复航第三年 · " + shifts[save.third!.steps.length];
    case "second":
      return "复航第二年 · " + terms[save.second!.steps.length];
    case "year":
      return "后日谈 · " + seasons[save.year!.steps.length];
    case "weave":
      return (
        "最后一页 · " +
        (save.weave!.length === 9
          ? "落笔前"
          : "核实 " + Math.floor(save.weave!.length / 2) + " / 4")
      );
    case "finale":
      return (
        "隐藏终章 · " +
        (save.finale!.steps.length < 3
          ? "走访第 " + (save.finale!.steps.length + 1) + " 处"
          : save.finale!.steps.length === 3
            ? "核实"
            : "回信前")
      );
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
  return `<p>${locationLabel(restored)} · ${date}</p><small>${last?.label ?? (mark.save.decade ? finalScenes[mark.save.decade.line].title : mark.save.third ? finalScenes[mark.save.third.contract].title : mark.save.second ? finalScenes[mark.save.second.winter].title : mark.save.year ? "复航第一年" : mark.save.weave ? "刚摊开材料" : mark.save.finale ? "刚拆开回信" : "沿用首章交班")}${mark.save.decade || mark.save.third || mark.save.second || mark.save.year || mark.save.finale || mark.save.weave ? "" : " · 油 " + fuel(restored) + " 格"}</small>`;
}

export function slotList(book: Library, run: Campaign) {
  const playable = hasProgress(run.save);
  const cards = book.slots.map(
    (
      slot,
      i,
    ) => `<section class="guide-item"><h3>存档 ${i + 1}</h3>${slot ? summary(slot) : "<p>空位</p>"}
 <div class="slot-actions">${slot ? `<button data-load="${i}">读取</button>` : ""}
 ${playable ? `<button data-save="${i}">${slot ? "覆盖" : "保存到此处"}</button>` : ""}
 ${slot ? `<button data-clear="${i}">清空</button>` : ""}</div></section>`,
  );
  return `<p class="archive-tip">${run.accord ? "已通关，保存时记录最后决定前的进度。" : playable ? "当前自动续玩 · " + locationLabel(run) : "行动后可手动保存。大厅继续游戏会打开最近的自动进度。"}</p>${cards.join("")}
 ${book.previous ? `<section class="guide-item"><h3>上次切换前</h3>${summary(book.previous)}<button data-load="previous">恢复这条路线</button></section>` : ""}`;
}

export function routeList(stops: ReturnType<typeof timeline>) {
  if (!stops.length) return "<p>做出选择后，这里会出现可回溯的决定点。</p>";
  const titles = [
    "停航交班",
    "灯号之外",
    "复航公约",
    "母亲的回信",
    "第十三响",
    "复航第一年",
    "复航第二年",
    "复航第三年",
    "岁月终章",
  ];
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
          ? `<details class="route-section" ${i === stops.at(-1)!.chapter - 1 ? "open" : ""}><summary>${i >= 5 ? "后日谈" : i === 4 ? "最后一页" : i === 3 ? "隐藏终章" : "第" + "一二三"[i] + "章"} · ${title}</summary>${rows}</details>`
          : "";
      })
      .join("")
  );
}

export function reply(records: RecordId[]) {
  if (!records.includes("byName") || !records.includes("byHour")) return "";
  return `<details class="route-section night-letter"><summary>两种结局之后 · 母亲的回信</summary>
 <p>你问，后来我到底签了没有？</p>
 <p>我把两张纸都摊在桌上。一张能领到钱，一张能让我安安静静地回家。我想了半宿，最后还是在布条上补完了那一针。</p>
 <p>你小时候睡得浅，我下了夜班，进门总得先把鞋脱在楼下。有天雨太大，鞋让水冲走了一只。第二天，床底下多了双干拖鞋，鞋尖朝外。</p>
 <p>你总在查谁替谁值过班。也替我问问程栖，那双鞋穿几码？</p>
 <small>信封里夹着一截线，末尾打了两个结。</small><button data-letter>进入隐藏终章 · 鞋尖朝外</button></details>`;
}

export function evidenceBoard(
  records: RecordId[],
  book: Library,
  canStart: boolean,
) {
  const found = collected(records, book.proofs);
  if (!found.length) return "";
  const ready = found.length === 3;
  const names = { cot: "换班布条", knot: "旧锚铭牌", carbon: "退件拓印" };
  return `<details class="route-section evidence"><summary>跨周目证物 · ${found.length} / 3</summary>
 <p>${found.map((id) => names[id]).join(" · ")}。取证后自动留档，回溯也会保留。</p>
 ${Object.entries(investigations)
   .filter(([id]) => !found.some((item) => item === id))
   .map(([, item]) => `<small>待查 · ${item.label}</small>`)
   .join("<br>")}
 ${(Object.keys(connections) as Link[])
   .map((id) => {
     const entry = connections[id];
     if (!entry.pair.every((key) => found.includes(key))) return "";
     return `<details class="route-section"><summary>${links[id].label}</summary><p>${entry.finding}</p>${ready && canStart ? `<button data-link="${id}">从这里开始合查</button>` : ""}</details>`;
   })
   .join("")}
 <p>${ready ? (canStart ? "选一组证物合查，占用第一天上午。" : "回到第一次行动前或通关后，可选择合查入口。") : "两件可以互证，三件齐全后可重查停航之夜。"}</p></details>`;
}

export function dossier(records: RecordId[], active = false) {
  const found = pieces.filter((key) => records.includes(fragments[key].source));
  if (!found.length) return "";
  return `<details class="route-section dossier"><summary>最后一页 · 终章材料 ${found.length} / 5</summary>
 ${completeSet(records) ? (active ? "<p>合卷进行中，返回故事继续比对。</p>" : "<button data-weave>摊开五份材料，核对第十三响</button>") : "<p>每个终章结局留下一份材料。集齐后可以合卷。</p>"}
 ${pieces
   .map((key) => {
     const part = fragments[key];
     return found.includes(key)
       ? `<h3>✓ ${part.label}</h3><small>《${finalScenes[part.source].title}》</small><p>${part.detail}</p>`
       : `<p>待补 · ${part.missing}</p>`;
   })
   .join("")}</details>`;
}

export function gallery(records: RecordId[], book: Library, active = false) {
  const ids = Object.keys(accords) as Accord[];
  const groups = [...new Set(ids.map(shelf))].map((name) => {
    const items = ids.filter((id) => shelf(id) === name);
    return {
      name,
      items,
      count: items.filter((id) => records.includes(id)).length,
    };
  });
  const unlocked = ids.filter((id) => records.includes(id));
  const handoffs = (Object.keys(plans) as Plan[]).filter((plan) =>
    records.includes(plan),
  );
  return (
    `<p class="archive-tip">全剧结局 ${unlocked.length} / ${ids.length} · 首章交班 ${handoffs.length} / ${Object.keys(plans).length}</p>` +
    yearEntry(records) +
    dossier(records, active) +
    reply(records) +
    evidenceBoard(records, book, false) +
    echoBook(records) +
    `<div class="gallery-filters"><label>篇章<select data-shelf><option value="">全部篇章</option>${groups.map(({ name, count, items }) => `<option value="${name}">${name} · ${count}/${items.length}</option>`).join("")}</select></label><label>收集状态<select data-seen><option value="">全部</option><option value="seen">已发现</option><option value="missing">未发现</option></select></label></div><small role="status" data-results>显示 ${ids.length} 个结局</small>` +
    groups
      .map(
        ({ name, items, count }) =>
          `<section class="ending-group" data-group="${name}"><h3>${name}<span>${count} / ${items.length}</span></h3>${items
            .map((id) => {
              const i = ids.indexOf(id);
              const seen = records.includes(id);
              const scene = finalScenes[id];
              const year = book.routes[id]?.year;
              const decade = book.routes[id]?.decade;
              const third = book.routes[id]?.third;
              const second = book.routes[id]?.second;
              return `<details class="route-section" data-ending="${id}" data-state="${seen ? "seen" : "missing"}"><summary>${seen ? "✓ " + scene.title : "未发现 · 线索 " + (i + 1)}</summary>
 <p>${seen ? scene.text : hints[id]}</p>
 ${seen && year ? correspondence(year, id) : ""}
 ${seen && decade ? album(decade, id) : ""}
 ${seen && third ? ledger(third, id) : ""}
 ${seen && second ? nextLetters(second, id) : ""}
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
            .join("")}</section>`,
      )
      .join("") +
    (handoffs.length
      ? `<details class="route-section"><summary>已签发的首章交班</summary>${handoffs.map((plan) => `<h3>${endings[plan].title}</h3><p>${endings[plan].text}</p>`).join("")}</details>`
      : "")
  );
}
