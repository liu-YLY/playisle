import {
  advanceDecision,
  type Decision,
  type DecisionRules,
  decisionTrail,
  replayDecisions,
} from "../../shared/story/decision.ts";

export const maxActions = 4;

export type ClosingPlace = "借阅厅" | "修复室" | "夜间值班室" | "案卷";
export type ClosingActionId =
  | "askLuo"
  | "showCardLuo"
  | "askShen"
  | "showGateShen"
  | "searchRepair"
  | "askGu"
  | "showGateGu"
  | "closeCase";
export type ClosingEnding = "solved" | "doubt";
export type GateHolder = "player" | "shen" | "gu";

export type ClosingState = {
  steps: ClosingActionId[];
  gateHolder: GateHolder;
  repairOpen: boolean;
  workbench: boolean;
  luoAlerted: boolean;
  luoAdmitted: boolean;
  guWitness: boolean;
  shenAdmitted: boolean;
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
    closed: false,
  };
}

export function investigated(state: ClosingState) {
  return state.steps.filter((id) => id !== "closeCase").length;
}

export function canConclude(state: ClosingState) {
  return state.workbench || (state.guWitness && state.luoAdmitted);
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
      return state.guWitness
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
    given.closed !== state.closed
  )
    return null;
  return state;
}
