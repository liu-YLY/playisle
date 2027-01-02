import {
  advanceDecision,
  type Decision,
  type DecisionRules,
  decisionTrail,
  replayDecisions,
} from "../../shared/story/decision.ts";

export const maxActions = 6;
export const locations = [
  "借阅厅",
  "修复室",
  "夜间值班室",
  "编目室",
  "旧书库",
] as const;

export type ClosingPlace = (typeof locations)[number] | "案卷";
export type ClosingActionId =
  | "askLuo"
  | "showCardLuo"
  | "askShen"
  | "showGateShen"
  | "searchRepair"
  | "askGu"
  | "showGateGu"
  | "askZhou"
  | "showCardZhou"
  | "askXu"
  | "promiseXu"
  | "searchOldStacks"
  | "showNoteZhou"
  | "askAhe"
  | "promiseAhe"
  | "closeCase";
export type ClosingEnding = "solved" | "doubt";
export type GateHolder = "player" | "shen" | "gu";
export type NoteHolder = "player" | "zhou";

export type ClosingState = {
  steps: ClosingActionId[];
  gateHolder: GateHolder;
  repairOpen: boolean;
  workbench: boolean;
  luoAlerted: boolean;
  luoAdmitted: boolean;
  guWitness: boolean;
  shenAdmitted: boolean;
  zhouVerified: boolean;
  xuPromised: boolean;
  offerNote: boolean;
  noteHolder: NoteHolder;
  aheTrusted: boolean;
  aheSaw: boolean;
  breachedXu: boolean;
  xuLeft: boolean;
  closed: boolean;
};

export type ClosingChoice = Decision & {
  place: ClosingPlace;
  detail?: string;
  reason?: string;
};

export function opening(): ClosingState {
  return {
    steps: [],
    gateHolder: "player",
    repairOpen: false,
    workbench: false,
    luoAlerted: false,
    luoAdmitted: false,
    guWitness: false,
    shenAdmitted: false,
    zhouVerified: false,
    xuPromised: false,
    offerNote: false,
    noteHolder: "player",
    aheTrusted: false,
    aheSaw: false,
    breachedXu: false,
    xuLeft: false,
    closed: false,
  };
}

export function investigated(state: ClosingState) {
  return state.steps.filter((id) => id !== "closeCase").length;
}

export function canConclude(state: ClosingState) {
  return (
    state.workbench ||
    (state.guWitness && state.luoAdmitted) ||
    (state.zhouVerified && (state.luoAdmitted || state.aheSaw)) ||
    (state.aheSaw && state.offerNote)
  );
}

export function ending(state: ClosingState): ClosingEnding | undefined {
  if (!state.closed) return undefined;
  return canConclude(state) ? "solved" : "doubt";
}

function lockFor(state: ClosingState, id: ClosingActionId, extra = "") {
  if (state.steps.includes(id)) return "这件事已经做过了";
  if (investigated(state) >= maxActions) return "闭馆铃已经响过，只能结案";
  if (extra) return extra;
  return "";
}

export function choices(state: ClosingState): ClosingChoice[] {
  if (ending(state)) return [];
  return [
    {
      id: "askLuo",
      label: "询问罗青",
      place: "借阅厅",
      detail: "沈砚昨晚几点离馆",
      reason: lockFor(state, "askLuo"),
    },
    {
      id: "showCardLuo",
      label: "向罗青出示借阅登记卡",
      place: "借阅厅",
      detail: "登记卡副本上写着 21:05",
      reason: lockFor(
        state,
        "showCardLuo",
        state.steps.includes("askLuo")
          ? ""
          : "先听罗青怎么说，再决定要不要出示",
      ),
    },
    {
      id: "askShen",
      label: "询问沈砚",
      place: "修复室",
      detail: "昨晚何时离馆、进过修复室没有",
      reason: lockFor(state, "askShen"),
    },
    {
      id: "showGateShen",
      label: "把门禁单交给沈砚",
      place: "修复室",
      detail: "让他自己解释 21:20 的记录",
      reason: lockFor(
        state,
        "showGateShen",
        state.gateHolder === "gu" ? "门禁单已被老顾封存，拿不回来" : "",
      ),
    },
    {
      id: "searchRepair",
      label: "搜查修复室工作台",
      place: "修复室",
      detail: "查看待修书箱与抽屉",
      reason: lockFor(
        state,
        "searchRepair",
        state.repairOpen
          ? ""
          : state.gateHolder === "gu"
            ? "修复室的门锁着，沈砚见门禁单被封存，不肯再开门"
            : "修复室的门还锁着，需要先让沈砚同意你进入",
      ),
    },
    {
      id: "askGu",
      label: "询问老顾",
      place: "夜间值班室",
      detail: "夜巡时看见了什么",
      reason: lockFor(state, "askGu"),
    },
    {
      id: "showGateGu",
      label: "把门禁单交给老顾",
      place: "夜间值班室",
      detail: "请他按规程处理",
      reason: lockFor(
        state,
        "showGateGu",
        state.gateHolder === "shen" ? "门禁单已经交给沈砚核对" : "",
      ),
    },
    {
      id: "askZhou",
      label: "询问周岚",
      place: "编目室",
      detail: "编目日志与 21:05 的借阅登记",
      reason: lockFor(
        state,
        "askZhou",
        state.zhouVerified ? "周岚已经核对过登记，不用再问" : "",
      ),
    },
    {
      id: "showCardZhou",
      label: "把借阅登记卡交给周岚",
      place: "编目室",
      detail: "请她核对 21:05 的借阅底稿",
      reason: lockFor(
        state,
        "showCardZhou",
        state.steps.includes("askZhou") ? "" : "先问问周岚在顾虑什么",
      ),
    },
    {
      id: "askXu",
      label: "询问许闻",
      place: "编目室",
      detail: "旧书商昨晚来做什么",
      reason: lockFor(
        state,
        "askXu",
        state.xuLeft ? "许闻已经提着箱子离馆了" : "",
      ),
    },
    {
      id: "promiseXu",
      label: "答应许闻不记名",
      place: "编目室",
      detail: "不把报价便条交给别人",
      reason: lockFor(
        state,
        "promiseXu",
        state.steps.includes("askXu")
          ? state.offerNote
            ? "报价便条已经在你手里，不需要再许诺"
            : ""
          : "先听许闻怎么说",
      ),
    },
    {
      id: "showNoteZhou",
      label: "把报价便条交给周岚",
      place: "编目室",
      detail: "请她对照编目日志登记",
      reason: lockFor(
        state,
        "showNoteZhou",
        state.noteHolder === "zhou"
          ? "便条已经交给周岚"
          : state.offerNote
            ? ""
            : "手里还没有报价便条：可以问许闻，或去旧书库翻待处理书堆",
      ),
    },
    {
      id: "searchOldStacks",
      label: "翻旧书库的待处理书堆",
      place: "旧书库",
      detail: "找沈砚留下的纸面东西",
      reason: lockFor(
        state,
        "searchOldStacks",
        state.offerNote ? "报价便条已经在你手里" : "",
      ),
    },
    {
      id: "askAhe",
      label: "询问阿禾",
      place: "旧书库",
      detail: "夜班保洁看见了什么",
      reason: lockFor(state, "askAhe"),
    },
    {
      id: "promiseAhe",
      label: "答应阿禾不记名",
      place: "旧书库",
      detail: "不把她的名字写进案卷",
      reason: lockFor(
        state,
        "promiseAhe",
        state.steps.includes("askAhe") ? "" : "先听听阿禾怎么说",
      ),
    },
    {
      id: "closeCase",
      label: "闭馆结案",
      place: "案卷",
      detail: canConclude(state)
        ? "手里的材料已经能互相印证"
        : "没有关键证据时，把疑点记进案卷",
      reason: "",
    },
  ];
}

function step(state: ClosingState, id: string): ClosingState | null {
  const steps = [...state.steps, id as ClosingActionId];
  switch (id) {
    case "askLuo":
      return { ...state, steps, luoAlerted: true };
    case "showCardLuo":
      return state.guWitness || state.zhouVerified
        ? { ...state, steps, luoAdmitted: true }
        : { ...state, steps };
    case "askShen":
      return { ...state, steps };
    case "showGateShen":
      return {
        ...state,
        steps,
        gateHolder: "shen",
        repairOpen: true,
        shenAdmitted: true,
      };
    case "searchRepair":
      return { ...state, steps, workbench: true };
    case "askGu":
      return state.luoAlerted
        ? { ...state, steps }
        : { ...state, steps, guWitness: true };
    case "showGateGu":
      return { ...state, steps, gateHolder: "gu", repairOpen: false };
    case "askZhou":
      return { ...state, steps };
    case "showCardZhou":
      return { ...state, steps, zhouVerified: true };
    case "askXu":
      return { ...state, steps };
    case "promiseXu":
      return {
        ...state,
        steps,
        xuPromised: true,
        offerNote: true,
        noteHolder: "player",
      };
    case "searchOldStacks":
      return {
        ...state,
        steps,
        offerNote: true,
        noteHolder: "player",
      };
    case "showNoteZhou":
      return {
        ...state,
        steps,
        noteHolder: "zhou",
        zhouVerified: true,
        breachedXu: state.xuPromised,
        xuLeft: state.xuPromised,
      };
    case "askAhe":
      return { ...state, steps };
    case "promiseAhe":
      return { ...state, steps, aheTrusted: true, aheSaw: true };
    case "closeCase":
      return { ...state, steps, closed: true };
    default:
      return null;
  }
}

const rules: DecisionRules<ClosingState, ClosingChoice> = {
  choices,
  step,
  ended: (state) => Boolean(ending(state)),
};

export function advance(state: ClosingState, id: string) {
  return advanceDecision(rules, state, id);
}

export function trail(steps: unknown) {
  return decisionTrail(rules, opening(), steps);
}

function replayCampaign(value: unknown): ClosingState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return replayDecisions(
    rules,
    opening(),
    (value as { steps?: unknown }).steps,
  );
}

export function restore(value: unknown): ClosingState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const state = replayCampaign(value);
  if (!state) return null;
  const given = value as Partial<ClosingState>;
  if (
    !Array.isArray(given.steps) ||
    given.steps.length !== state.steps.length ||
    given.gateHolder !== state.gateHolder ||
    given.repairOpen !== state.repairOpen ||
    given.workbench !== state.workbench ||
    given.luoAlerted !== state.luoAlerted ||
    given.luoAdmitted !== state.luoAdmitted ||
    given.guWitness !== state.guWitness ||
    given.shenAdmitted !== state.shenAdmitted ||
    given.zhouVerified !== state.zhouVerified ||
    given.xuPromised !== state.xuPromised ||
    given.offerNote !== state.offerNote ||
    given.noteHolder !== state.noteHolder ||
    given.aheTrusted !== state.aheTrusted ||
    given.aheSaw !== state.aheSaw ||
    given.breachedXu !== state.breachedXu ||
    given.xuLeft !== state.xuLeft ||
    given.closed !== state.closed
  )
    return null;
  return state;
}
