import { $, key, read, tone, write } from "../../shared/ui/base";
import { page } from "../../shared/ui/game";
import {
  accords,
  advance,
  type Campaign,
  choices,
  councilTurns,
  fromArchive,
  fuel,
  opening,
  phase,
  type RecordId,
  replayCampaign,
  roundsUsed,
  stormTurns,
} from "./campaign";
import {
  endings,
  opening as firstText,
  journalEntry,
  transitions,
} from "./chapter";
import {
  councilEntries,
  councilOpening,
  finalAfterword,
  finalScenes,
  stormClose,
  stormEntries,
  stormOpening,
} from "./later";
import { type Plan, plans, watches } from "./rules";
import "./style.css";

const id = "three-days-ashore";
const runKey = key(id, "run");
const recordKey = key(id, "records");
const saved = read<Record<string, unknown> | null>(runKey, null);
let run = (saved && replayCampaign(saved)) ?? opening([])!;
const ui = page(
  id,
  "",
  "第一章每次行动推进一个值班时段。第二章有三次防汛行动，防汛开始时补给一格油。第三章有三轮议事，补还油款不占轮次。前面签下的安排、认识的人和欠下的承诺会影响后续选择。随时翻看值班簿，离开后从大厅继续。",
  () => {
    run = opening([])!;
    render(true);
  },
);
ui.board.insertAdjacentHTML(
  "afterend",
  '<aside class="story-reference" aria-label="故事记录"></aside>',
);
const reference = $(".story-reference");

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
        current: "全剧结束",
        ...finalScenes[accord!],
        note: finalAfterword(save),
      };
  }
}

function journal({ save }: Campaign) {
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
  if (run.save.history.length || run.save.plan) return "";
  const firstPlans = records.filter(isPlan);
  return firstPlans.length
    ? `<details class="story-archive-start"><summary>沿用已记录的第一章交班</summary>
      <p>直接从第二章开始，只沿用已归档的交班决定。从两格应急油起步，不继承六次行动、余油和借据。</p>
      <div class="story-actions">${firstPlans.map((plan) => button("archive-" + plan, "从第二章开始", endings[plan].title)).join("")}</div>
    </details>`
    : "";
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
  for (const choice of choices(run)) {
    if (!choice.reason)
      visible.push(button(choice.id, choice.place, choice.label, choice.fuel));
    else if (!(used as string[]).includes(choice.id))
      locked.push(
        `<li><strong>${choice.label}</strong><span>${choice.reason}</span></li>`,
      );
  }
  const content = scene(run);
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
    (save.history.length || save.plan) && !accord ? save : null,
    completed > 0,
  );
  const detailsOpen =
    reference.querySelector<HTMLDetailsElement>(".story-log")?.open;
  const balance = save.council
    ? ""
    : `<span>${save.storm ? "应急油" : "余油"} <strong>${fuel(run)}</strong> 格</span>`;
  ui.board.innerHTML = `
    <div class="story-scene">
      <div class="story-clock"><span>${content.current}</span>${balance}</div>
      <h2 tabindex="-1">${content.title}</h2>
      <p class="story-text">${content.text}</p>
      ${content.note ? `<p class="story-transition">${content.note}</p>` : ""}
    </div>
    ${visible.length ? `<div class="story-actions" aria-label="下一步行动">${visible.join("")}</div>` : ""}`;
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
  if (!records.includes(ending)) write(recordKey, [...records, ending]);
}

function decide(event: MouseEvent) {
  if (ui.blocked() || run.accord) return;
  const decision = (event.target as Element).closest<HTMLButtonElement>(
    "button[data-decision]",
  )?.dataset.decision;
  if (!decision) return;
  let next: Campaign | null;
  if (decision.startsWith("archive-")) {
    const plan = decision.slice("archive-".length) as Plan;
    if (
      run.save.history.length ||
      run.save.plan ||
      !read<RecordId[]>(recordKey, []).filter(isPlan).includes(plan)
    )
      return;
    next = fromArchive(plan);
  } else next = advance(run, decision);
  if (!next) return;

  ui.start();
  if (next.save.plan && !run.save.plan) record(next.save.plan);
  if (next.accord) {
    record(next.accord);
    ui.finish();
  }
  run = next;
  tone();
  render(true);
}

ui.board.addEventListener("click", decide);
reference.addEventListener("click", decide);
render();
if (run.save.history.length || run.save.plan) ui.resume();
