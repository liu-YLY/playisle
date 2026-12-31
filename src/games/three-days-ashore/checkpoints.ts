import {
  type Accord,
  advance,
  type Campaign,
  choices,
  fromArchive,
  investigation,
  opening,
  phase,
  type Save,
} from "./campaign.ts";

export const slotCount = 3;
export type Bookmark = { save: Save; time: number };
export type Library = {
  slots: (Bookmark | null)[];
  previous?: Bookmark;
  routes: Partial<Record<Accord, Save>>;
};

export function emptyLibrary(): Library {
  return { slots: Array(slotCount).fill(null), routes: {} };
}

// Build prefixes through the same transitions as live play. A legacy handoff
// has no first chapter history, so its earliest stop is the storm opening.
export function timeline(save: Save, ending?: Accord) {
  const archived = !save.history.length && save.plan;
  let run = archived ? fromArchive(archived) : opening([])!;
  const sources = investigation(save)?.sources ?? [];
  const steps: string[] = [...save.history];
  if (!archived && save.plan) steps.push(save.plan);
  if (!archived && save.storm) steps.push("startStorm");
  steps.push(...(save.storm ?? []));
  if (save.response) steps.push(save.response);
  if (save.council) steps.push("startCouncil", ...save.council);
  if (ending) steps.push(ending);
  const stops: { chapter: number; label: string; before: Campaign }[] = [];
  for (const step of steps) {
    const before = run;
    const stage = phase(before);
    run = advance(before, step, [...sources])!;
    if (stage === "firstClose" || stage === "secondClose") continue;
    const choice = choices(before, [...sources]).find(
      (item) => item.id === step,
    )!;
    stops.push({
      chapter: before.save.council ? 3 : before.save.storm ? 2 : 1,
      label: choice.label,
      before,
    });
  }
  return stops;
}
