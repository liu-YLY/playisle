export type Decision = {
  id: string;
  label: string;
  reason?: string;
};

export type DecisionRules<S, D extends Decision = Decision> = {
  choices: (state: S) => readonly D[];
  step: (state: S, id: string) => S | null;
  ended?: (state: S) => boolean;
};

export function advanceDecision<S, D extends Decision>(
  rules: DecisionRules<S, D>,
  state: S,
  id: string,
): S | null {
  if (rules.ended?.(state)) return null;
  const choice = rules
    .choices(state)
    .find((item) => item.id === id && !item.reason);
  if (!choice) return null;
  return rules.step(state, id);
}

export function replayDecisions<S, D extends Decision>(
  rules: DecisionRules<S, D>,
  initial: S,
  steps: unknown,
): S | null {
  if (!Array.isArray(steps)) return null;
  let state = initial;
  for (const id of steps) {
    if (typeof id !== "string") return null;
    const next = advanceDecision(rules, state, id);
    if (!next) return null;
    state = next;
  }
  return state;
}
