import { districts, winters } from "./after";
import { type Accord, type Campaign, type RecordId } from "./campaign";
import { lastWords, memoryNotes } from "./finale";
import { contacts } from "./island";
import { contracts } from "./second";
import { handovers } from "./third";
import { farewells } from "./decade";
import { seal } from "./weave";

type Bond = { from: string; via: string; to: string; detail: string };

export function bonds({ save, accord }: Campaign): Bond[] {
  const third = save.decade?.third ?? save.third;
  const second = third?.second ?? save.second;
  const first = second?.first ?? save.year;
  if (first) {
    const sites = districts(first);
    const links: Bond[] = sites.map((s) => ({
      from: s.person,
      via: s.crew
        ? "班组驻守"
        : s.supported
          ? "兑现旧约"
          : s.known
            ? "曾作证"
            : "待联络",
      to: s.place,
      detail:
        s.why +
        "。" +
        (s.crew
          ? "首年派驻班组。"
          : s.rebuilt
            ? "首年完成改建。"
            : "首年沿用旧址。") +
        s.status +
        "。",
    }));
    if (second?.steps.length) {
      const [home, , teacher, practice] = second.steps;
      const lead = sites.find((s) => s.id === home)!;
      const crew = sites.find((s) => s.crew)!;
      const [student, exit] = third?.steps ?? [];
      links.push({
        from: lead.person,
        via: exit === "coach" ? "带教后离任" : exit ? "已交班" : "主办",
        to:
          student === "man"
            ? "阿满"
            : student === "yan"
              ? "小砚"
              : student === "pair"
                ? "两人联签"
                : "六名学徒",
        detail:
          lead.place +
          "办班。" +
          (practice === "raise"
            ? "学徒搭起新教室。"
            : practice === "exchange"
              ? "两人到原驻地轮岗，主站缩短实习。"
              : student === "pair"
                ? "阿满记到港，小砚记离岸。"
                : student === "yan"
                  ? "小砚接值班簿，阿满编制门牌。"
                  : student === "man"
                    ? "阿满守岸站，小砚补记潮时。"
                    : "接班人尚未选定。"),
      });
      if (teacher === "borrowCrew") {
        const action = save.decade?.steps[3];
        const paid =
          practice === "exchange" ||
          exit === "repayShift" ||
          action === "cover" ||
          action === "shareWatch";
        links.push({
          from: crew.person,
          via: paid ? "已补班" : "借调",
          to: lead.person,
          detail:
            crew.place +
            "借出班组。" +
            (practice === "exchange"
              ? "两名学徒已回去轮岗。"
              : exit === "repayShift"
                ? "拨回两人补班，主站只剩四人。"
                : action === "cover"
                  ? "你替原岗守一季。"
                  : action === "shareWatch"
                    ? "新人轮流承担欠班。"
                    : second.steps.length === 3
                      ? "断堤后可以送两人回原岗。"
                      : "原岗尚欠一季补休。"),
        });
      }
    }
    links.push({
      from: "母亲",
      via: "替班",
      to: "程栖",
      detail:
        accord === "lastKnot"
          ? "这次她们一起带着鞋来接你。"
          : "程栖在三点四十送你上岸，母亲替她守床。两人交班时，学校回了铃。",
    });
    return links;
  }
  if (save.finale)
    return memoryNotes(save.finale).map((n) => ({
      from: n.name,
      via: save.finale!.steps.some((step) => step === n.action)
        ? "已走访"
        : "待走访",
      to: n.item,
      detail: n.detail,
    }));
  if (save.weave)
    return [
      {
        from: "母亲",
        via: "鞋袋",
        to: "程栖",
        detail: "把两双鞋的尺码同口述对照。",
      },
      {
        from: "周姐",
        via: "报班绳",
        to: "调度员",
        detail: "周姐报过十二班，最后一声要去学校核实。",
      },
    ];
  const people = contacts(save);
  const nodes = people.map(([name, detail, ...actions]) => ({
    from: "你",
    via:
      name === "阿禾" && save.history.includes("report")
        ? "已离开"
        : save.council?.some((step) => actions.includes(step))
          ? "已到席"
          : "联络",
    to: name,
    detail,
  }));
  if (save.storm?.some((m) => m === "shareFlag" || m === "shareLog"))
    nodes.unshift({
      from: "沈姨",
      via: "联防",
      to: "丁师傅",
      detail:
        accord === "duet"
          ? "已签下共同发令的约定。"
          : accord
            ? "两人约定下次试班，联防还没有写进公约。"
            : save.storm?.includes("shareLog")
              ? "丁师傅收下潮册，两人愿意共同作证。"
              : "沈姨收下黄旗，两人愿意共同作证。",
    });
  if (save.storm?.includes("manifest"))
    nodes.unshift({
      from: "程栖",
      via: save.council?.includes("caretaker") ? "已核实" : "核对",
      to: "换班簿",
      detail: save.council?.includes("consent")
        ? "已交本人决定是否署名。"
        : save.council?.includes("redact")
          ? "已依约剪去姓名，保留换班时刻。"
          : "学校可以核实换班人数。署名与匿名只能选一种。",
    });
  return nodes;
}

export function relationshipMap(run: Campaign) {
  const rows = bonds(run);
  if (!rows.length) return "";
  return `<section class="bond-map"><h3>人物关系图</h3><small>本次路线 · 点连线查看来往</small>${rows.map((r) => `<details><summary><b>${r.from}</b><span>${r.via}</span><b>${r.to}</b></summary><p>${r.detail}</p></details>`).join("")}</section>`;
}

export function shelf(id: Accord) {
  if (Object.hasOwn(farewells, id)) return "十年后";
  if (Object.hasOwn(handovers, id)) return "复航第三年";
  if (Object.hasOwn(contracts, id)) return "复航第二年";
  if (Object.hasOwn(winters, id)) return "复航第一年";
  if (Object.hasOwn(lastWords, id) || id === seal.id) return "母亲的回信";
  if (["respite", "tandem", "returnPost", "byName", "byHour"].includes(id))
    return "调查与合查";
  return "复航公约";
}

const echoes = [
  ["homecoming", "鞋袋", "母亲给替班人留下两双不同尺码的鞋。"],
  ["keepsake", "被抹掉的声音", "录音已按约抹掉，留下的是你亲耳听过的口述。"],
  ["correction", "免票", "欠下的是一班工，急送孩子的船费本就免收。"],
  ["relayBook", "第十二格", "守床和送人同时发生。两份记录各算十五分钟。"],
  ["forwarding", "第十三封信", "退信等着当年写下两个歪结的孩子认领。"],
  ["bothLights", "两扇窗", "第十三响送去交班消息，母亲回拉铃绳报平安。"],
  ["lastKnot", "第三个结", "你终于也等到了来接班的人。合影里的空位留给了你。"],
] as const;
export function echoBook(records: RecordId[]) {
  const found = echoes.filter(([id]) => records.includes(id));
  if (!found.length) return "";
  return `<details class="route-section echoes"><summary>伏笔回看 · ${found.length} / ${echoes.length}</summary><small>只展示已读过的故事。点标题翻到对应结局。</small>${found.map(([id, title, detail]) => `<button data-echo="${id}">${title}<small>${detail}</small></button>`).join("")}</details>`;
}
export function filterGallery(guide: HTMLElement) {
  const section = guide.querySelector<HTMLSelectElement>("[data-shelf]")!.value;
  const mode = guide.querySelector<HTMLSelectElement>("[data-seen]")!.value;
  let count = 0;
  for (const group of guide.querySelectorAll<HTMLElement>(".ending-group")) {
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
  guide.querySelector("[data-results]")!.textContent = count
    ? "显示 " + count + " 个结局"
    : "没有符合条件的结局，试试其他篇章或状态。";
}
