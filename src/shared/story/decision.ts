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

export type DecisionStop<S, D extends Decision = Decision> = {
  before: S;
  choice: D;
  after: S;
};

function openChoice<S, D extends Decision>(
  rules: DecisionRules<S, D>,
  state: S,
  id: string,
): D | undefined {
  if (rules.ended?.(state)) return undefined;
  return rules.choices(state).find((item) => item.id === id && !item.reason);
}

export function advanceDecision<S, D extends Decision>(
  rules: DecisionRules<S, D>,
  state: S,
  id: string,
): S | null {
  if (!openChoice(rules, state, id)) return null;
  return rules.step(state, id);
}

export function decisionTrail<S, D extends Decision>(
  rules: DecisionRules<S, D>,
  initial: S,
  steps: unknown,
): DecisionStop<S, D>[] | null {
  if (!Array.isArray(steps)) return null;
  const stops: DecisionStop<S, D>[] = [];
  let state = initial;
  for (const id of steps) {
    if (typeof id !== "string") return null;
    const choice = openChoice(rules, state, id);
    if (!choice) return null;
    const after = rules.step(state, id);
    if (!after) return null;
    stops.push({ before: state, choice, after });
    state = after;
  }
  return stops;
}

export function replayDecisions<S, D extends Decision>(
  rules: DecisionRules<S, D>,
  initial: S,
  steps: unknown,
): S | null {
  const trail = decisionTrail(rules, initial, steps);
  if (!trail) return null;
  return trail.length ? trail.at(-1)!.after : initial;
}
