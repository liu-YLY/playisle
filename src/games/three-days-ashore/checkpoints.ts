import {
  type Accord,
  advance,
  type Campaign,
  cases,
  choices,
  connection,
  fromArchive,
  investigation,
  opening,
  phase,
  type RecordId,
  type Save,
} from "./campaign.ts";

import { isLead, type Lead } from "./rules.ts";

export const slotCount = 3;
export type Bookmark = { save: Save; time: number };
export type Library = {
  slots: (Bookmark | null)[];
  previous?: Bookmark;
  proofs?: Partial<Record<Lead, Save>>;
  routes: Partial<Record<Accord, Save>>;
};

export function emptyLibrary(): Library {
  return { slots: Array(slotCount).fill(null), routes: {} };
}

export function collected(records: RecordId[], proofs: Library["proofs"]) {
  return (Object.keys(cases) as Lead[]).filter(
    (id) => records.includes(cases[id].ending) || !!proofs?.[id],
  );
}

// Keep the actual route that first established each fact, even if the player
// rewinds or overwrites the slot where it was found.
export function rememberProofs(book: Library, current: Save) {
  let changed = false;
  for (const save of [
    current,
    ...Object.values(book.routes),
    book.previous?.save,
    ...book.slots.map((slot) => slot?.save),
  ]) {
    if (!save) continue;
    const id = save.history[0];
    if (
      !isLead(id) ||
      book.proofs?.[id] ||
      !save.storm?.includes(cases[id].event)
    )
      continue;
    book.proofs ??= {};
    book.proofs[id] = save;
    changed = true;
  }
  return changed;
}

// Build prefixes through the same transitions as live play. A legacy handoff
// has no first chapter history, so its earliest stop is the storm opening.
export function timeline(save: Save, ending?: Accord) {
  const archived = !save.history.length && save.plan;
  let run = archived ? fromArchive(archived) : opening([])!;
  const joint = !!connection(save);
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
    run = advance(before, step, [...sources], joint)!;
    if (stage === "firstClose" || stage === "secondClose") continue;
    const choice = choices(before, [...sources], joint).find(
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
