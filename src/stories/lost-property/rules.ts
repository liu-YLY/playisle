import {
  advanceDecision,
  type Decision,
  type DecisionRules,
  decisionTrail,
  replayDecisions,
} from "../../shared/story/decision.ts";

export type LostChoiceId = "checkTicket" | "askDriver" | "returnLost";
export type LostEnding =
  "ticketClaim" | "driverWitness" | "returned" | "leftOnBus";

export type LostState = {
  steps: LostChoiceId[];
  ticketUsed: boolean;
  driverTrusted: boolean;
  driverVouched: boolean;
  returned: boolean;
};

export type LostChoice = Decision & {
  place: string;
};

const choiceIds: LostChoiceId[] = ["checkTicket", "askDriver", "returnLost"];

export function opening(): LostState {
  return {
    steps: [],
    ticketUsed: false,
    driverTrusted: true,
    driverVouched: false,
    returned: false,
  };
}

export function ending(state: LostState): LostEnding | undefined {
  if (state.returned)
    return state.ticketUsed
      ? "ticketClaim"
      : state.driverVouched
        ? "driverWitness"
        : "returned";
  if (state.steps.length >= 2) return "leftOnBus";
  return undefined;
}

export function choices(state: LostState): LostChoice[] {
  if (ending(state)) return [];
  return [
    {
      id: "checkTicket",
      label: "查票",
      place: "核对票面日期和剪口",
      reason: state.ticketUsed ? "这张票已经用过了" : "",
    },
    {
      id: "askDriver",
      label: "问司机",
      place: "请司机为失物作证",
      reason: !state.driverTrusted
        ? "司机已经失信，拒绝担保"
        : state.driverVouched
          ? "司机已经作过证"
          : "",
    },
    {
      id: "returnLost",
      label: "送还失物",
      place: "交到终点站值班室",
      reason: state.returned ? "失物已经送还" : "",
    },
  ];
}

function step(state: LostState, id: string): LostState | null {
  const steps = [...state.steps, id as LostChoiceId];
  switch (id) {
    case "checkTicket":
      return { ...state, steps, ticketUsed: true, driverTrusted: false };
    case "askDriver":
      return { ...state, steps, driverVouched: true };
    case "returnLost":
      return { ...state, steps, returned: true };
    default:
      return null;
  }
}

const rules: DecisionRules<LostState, LostChoice> = {
  choices,
  step,
  ended: (state) => Boolean(ending(state)),
};

export function advance(state: LostState, id: string) {
  return advanceDecision(rules, state, id);
}

export function trail(steps: unknown) {
  return decisionTrail(rules, opening(), steps);
}

export function replayCampaign(value: unknown): LostState | null {
  if (
    !value ||
    typeof value !== "object" ||
    !Array.isArray((value as { steps?: unknown }).steps)
  )
    return null;
  return replayDecisions(rules, opening(), (value as { steps: unknown }).steps);
}

export function restore(value: unknown): LostState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const state = replayCampaign(value);
  if (!state) return null;
  const given = value as Partial<LostState>;
  if (
    !Array.isArray(given.steps) ||
    given.steps.length !== state.steps.length ||
    given.ticketUsed !== state.ticketUsed ||
    given.driverTrusted !== state.driverTrusted ||
    given.driverVouched !== state.driverVouched ||
    given.returned !== state.returned
  )
    return null;
  return state;
}

export function isValidChoice(id: unknown): id is LostChoiceId {
  return typeof id === "string" && choiceIds.includes(id as LostChoiceId);
}
