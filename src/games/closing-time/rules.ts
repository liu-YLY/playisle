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
  | "readLedger"
  | "closeCase"
  | "claimShen"
  | "claimXu"
  | "claimLuo"
  | "basisWorkbench"
  | "basisTestimony"
  | "basisWitness"
  | "scopeFull"
  | "scopeProtect"
  | "confirmClose";

export type Claim = "shen" | "xu" | "luo";
export type Basis = "workbench" | "testimony" | "witness";
export type Scope = "full" | "protect";
export type ClosingEnding = "solved" | "protected" | "doubt" | "misjudged";
export type GateHolder = "player" | "shen" | "gu";
export type NoteHolder = "player" | "zhou";

export const closingPickIds: readonly ClosingActionId[] = [
  "claimShen",
  "claimXu",
  "claimLuo",
  "basisWorkbench",
  "basisTestimony",
  "basisWitness",
  "scopeFull",
  "scopeProtect",
  "confirmClose",
];

const nonInvestigative = new Set<string>(["closeCase", ...closingPickIds]);

export type ClosingState = {
  steps: ClosingActionId[];
  second: boolean;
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
  debtSeen: boolean;
  closing: boolean;
  claim: Claim | null;
  basis: Basis | null;
  scope: Scope | null;
  closed: boolean;
};

export type ClosingChoice = Decision & {
  place: ClosingPlace;
  detail?: string;
  reason?: string;
};

export function opening(second = false): ClosingState {
  return {
    steps: [],
    second,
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
    debtSeen: false,
    closing: false,
    claim: null,
    basis: null,
    scope: null,
    closed: false,
  };
}

export function investigated(state: ClosingState) {
  return state.steps.filter((id) => !nonInvestigative.has(id)).length;
}

export function canConclude(state: ClosingState) {
  return (
    state.workbench ||
    (state.guWitness && state.luoAdmitted) ||
    (state.zhouVerified && (state.luoAdmitted || state.aheSaw)) ||
    (state.aheSaw && state.offerNote)
  );
}

export function basisReady(state: ClosingState, basis: Basis) {
  if (basis === "workbench") return state.workbench;
  if (basis === "testimony")
    return state.luoAdmitted && (state.guWitness || state.zhouVerified);
  return state.aheSaw && (state.offerNote || state.zhouVerified);
}

export function basisReason(state: ClosingState, basis: Basis) {
  if (basisReady(state, basis)) return "";
  if (basis === "workbench") return "还没有取得修复室的物证";
  if (basis === "testimony")
    return "老顾的证词或周岚的核对还没有和罗青的改口对上";
  return "阿禾的证词还没有和报价便条或周岚的核对对上";
}

export function claimLeads(state: ClosingState, claim: Claim) {
  if (claim === "xu")
    return (
      state.offerNote ||
      state.steps.includes("askXu") ||
      state.aheSaw ||
      state.workbench ||
      state.guWitness ||
      state.zhouVerified
    );
  if (claim === "luo")
    return (
      state.luoAlerted ||
      state.guWitness ||
      state.zhouVerified ||
      state.workbench ||
      state.offerNote ||
      state.aheSaw
    );
  return false;
}

export function ending(state: ClosingState): ClosingEnding | undefined {
  if (!state.closed) return undefined;
  if (state.claim === "shen" && state.basis && basisReady(state, state.basis))
    return state.scope === "protect" ? "protected" : "solved";
  if (state.claim && claimLeads(state, state.claim)) return "misjudged";
  return "doubt";
}

function lockFor(state: ClosingState, id: ClosingActionId, extra = "") {
  if (state.steps.includes(id)) return "这件事已经做过了";
  if (investigated(state) >= maxActions) return "天快亮了，只能结案";
  if (extra) return extra;
  return "";
}

function showCardLuoReason(state: ClosingState): string {
  if (investigated(state) >= maxActions) return "天快亮了，只能结案";
  if (state.luoAdmitted) return "罗青已经改口，不用再出示";
  if (state.steps.includes("showCardLuo"))
    return state.guWitness || state.zhouVerified
      ? ""
      : "罗青看过登记卡没有松口；拿到老顾的证词或周岚的核对后可以再来";
  return state.steps.includes("askLuo")
    ? ""
    : "先听罗青怎么说，再决定要不要出示";
}

function pick(selected: boolean) {
  return selected ? "已选" : "";
}

function closingChoices(state: ClosingState): ClosingChoice[] {
  return [
    {
      id: "claimShen",
      label: "主张：沈砚藏起手稿",
      place: "案卷",
      detail: ["主张", pick(state.claim === "shen")]
        .filter(Boolean)
        .join(" · "),
      reason: "",
    },
    {
      id: "claimXu",
      label: "主张：许闻借收旧书收购手稿",
      place: "案卷",
      detail: ["主张", pick(state.claim === "xu")].filter(Boolean).join(" · "),
      reason: "",
    },
    {
      id: "claimLuo",
      label: "主张：罗青失职后编了离馆时间",
      place: "案卷",
      detail: ["主张", pick(state.claim === "luo")].filter(Boolean).join(" · "),
      reason: "",
    },
    {
      id: "basisWorkbench",
      label: "证据组合：修复室物证",
      place: "案卷",
      detail: ["以工作台搜出的物证为据", pick(state.basis === "workbench")]
        .filter(Boolean)
        .join(" · "),
      reason: basisReason(state, "workbench"),
    },
    {
      id: "basisTestimony",
      label: "证据组合：证词与记录互证",
      place: "案卷",
      detail: ["老顾或周岚的记录与罗青改口", pick(state.basis === "testimony")]
        .filter(Boolean)
        .join(" · "),
      reason: basisReason(state, "testimony"),
    },
    {
      id: "basisWitness",
      label: "证据组合：阿禾证词与单据",
      place: "案卷",
      detail: ["阿禾证词配报价便条或周岚核对", pick(state.basis === "witness")]
        .filter(Boolean)
        .join(" · "),
      reason: basisReason(state, "witness"),
    },
    {
      id: "scopeFull",
      label: "公开范围：全部公开",
      place: "案卷",
      detail: ["证词、便条与证人姓名一并归档", pick(state.scope === "full")]
        .filter(Boolean)
        .join(" · "),
      reason: "",
    },
    {
      id: "scopeProtect",
      label: "公开范围：保护证人",
      place: "案卷",
      detail: [
        "公开结论，隐去证人与牵连者姓名",
        pick(state.scope === "protect"),
      ]
        .filter(Boolean)
        .join(" · "),
      reason: "",
    },
    {
      id: "confirmClose",
      label: "按此归档结案",
      place: "案卷",
      detail: !state.scope
        ? "还没定公开范围"
        : !state.claim
          ? "未写主张，将按疑点归档"
          : state.basis
            ? "按当前选择封存案卷"
            : "未选证据组合，将按材料不足归档",
      reason: !state.scope ? "先选定公开范围" : "",
    },
  ];
}

export function choices(state: ClosingState): ClosingChoice[] {
  if (ending(state)) return [];
  if (state.closing) return closingChoices(state);
  const list: ClosingChoice[] = [
    {
      id: "askLuo",
      label: "询问罗青",
      place: "借阅厅",
      detail: "沈砚几点离馆",
      reason: lockFor(state, "askLuo"),
    },
    {
      id: "showCardLuo",
      label: "向罗青出示借阅登记卡",
      place: "借阅厅",
      detail: "登记卡副本上写着 21:05",
      reason: showCardLuoReason(state),
    },
    {
      id: "askShen",
      label: "询问沈砚",
      place: "修复室",
      detail: "何时离馆、进过修复室没有",
      reason: lockFor(state, "askShen"),
    },
    {
      id: "showGateShen",
      label: "把门禁单交给沈砚",
      place: "修复室",
      detail: "让他解释 21:20 的记录，交出后拿不回来",
      reason: lockFor(
        state,
        "showGateShen",
        state.gateHolder === "gu" ? "门禁单已被老顾封存，拿不回来" : "",
      ),
    },
    {
      id: "searchRepair",
      label: "搜查修复室",
      place: "修复室",
      detail: "查看工作台、抽屉与待修书箱",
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
      detail: "按规程封存，交出后拿不回来",
      reason: lockFor(
        state,
        "showGateGu",
        state.gateHolder === "shen" ? "门禁单已经交给沈砚核对" : "",
      ),
    },
  ];
  if (state.second)
    list.push({
      id: "readLedger",
      label: "调阅值班室的信件",
      place: "夜间值班室",
      detail: "查沈砚名下的往来信",
      reason: lockFor(state, "readLedger"),
    });
  list.push(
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
      detail: "旧书商来馆里做什么",
      reason: lockFor(
        state,
        "askXu",
        state.xuLeft ? "许闻已经提着箱子离馆了" : "",
      ),
    },
    {
      id: "promiseXu",
      label: "答应许闻不公开便条",
      place: "编目室",
      detail: "不交给别人，也不写进案卷",
      reason: lockFor(
        state,
        "promiseXu",
        state.steps.includes("askXu")
          ? state.offerNote
            ? "报价便条已经在你手里，不必再答应许闻"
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
        ? "手里的材料已经能互相印证，写下结论"
        : "材料还不够，也可以把疑点记进案卷",
      reason: "",
    },
  );
  return list;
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
    case "readLedger":
      return state.second ? { ...state, steps, debtSeen: true } : null;
    case "closeCase":
      return { ...state, steps, closing: true };
    case "claimShen":
      return { ...state, steps, claim: "shen" };
    case "claimXu":
      return { ...state, steps, claim: "xu" };
    case "claimLuo":
      return { ...state, steps, claim: "luo" };
    case "basisWorkbench":
      return { ...state, steps, basis: "workbench" };
    case "basisTestimony":
      return { ...state, steps, basis: "testimony" };
    case "basisWitness":
      return { ...state, steps, basis: "witness" };
    case "scopeFull":
      return { ...state, steps, scope: "full" };
    case "scopeProtect":
      return { ...state, steps, scope: "protect" };
    case "confirmClose":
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

export function trail(steps: unknown, second = false) {
  return decisionTrail(rules, opening(second), steps);
}

function replayCampaign(value: unknown): ClosingState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const given = value as Record<string, unknown>;
  if (typeof given.second !== "boolean") return null;
  return replayDecisions(rules, opening(given.second), given.steps);
}

export function restore(value: unknown): ClosingState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const state = replayCampaign(value);
  if (!state) return null;
  const given = value as Partial<ClosingState>;
  if (
    !Array.isArray(given.steps) ||
    given.steps.length !== state.steps.length ||
    given.second !== state.second ||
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
    given.debtSeen !== state.debtSeen ||
    given.closing !== state.closing ||
    given.claim !== state.claim ||
    given.basis !== state.basis ||
    given.scope !== state.scope ||
    given.closed !== state.closed
  )
    return null;
  return state;
}
