import {
  advanceDecision,
  decisionTrail,
  replayDecisions,
} from "../../src/shared/story/decision.ts";

const startState = () => ({
  steps: [],
  ticketUsed: false,
  driverTrusted: true,
  driverVouched: false,
  returned: false,
});

export function ending(state) {
  if (state.returned)
    return state.ticketUsed
      ? "ticketClaim"
      : state.driverVouched
        ? "driverWitness"
        : "returned";
  if (state.steps.length >= 2) return "leftOnBus";
  return undefined;
}

export function choices(state) {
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

function step(state, id) {
  const steps = [...state.steps, id];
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

const rules = {
  choices,
  step,
  ended: (state) => Boolean(ending(state)),
};

export function opening() {
  return startState();
}

export function advance(state, id) {
  return advanceDecision(rules, state, id);
}

export function trail(steps) {
  return decisionTrail(rules, startState(), steps);
}

export function replayCampaign(value) {
  if (!value || typeof value !== "object" || !Array.isArray(value.steps))
    return null;
  return replayDecisions(rules, startState(), value.steps);
}
