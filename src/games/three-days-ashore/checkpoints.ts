import {
  type Archive,
  emptyArchive,
  type Bookmark as StoredBookmark,
} from "../../shared/story/archive.ts";
import { decisionTrail } from "../../shared/story/decision.ts";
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
  startDecade,
  startLetter,
  startSecond,
  startThird,
  startWeave,
  startYear,
} from "./campaign.ts";

import { type Memory, type Witness, witnesses } from "./finale.ts";
import { isLead, type Lead } from "./rules.ts";

import { type Legacy, promises } from "./after.ts";
import { seal } from "./weave.ts";
export const slotCount = 3;
export type Bookmark = StoredBookmark<Save>;
export type Library = Archive<Save, Accord> & {
  bonds?: Partial<Record<Witness, Save>>;
  proofs?: Partial<Record<Lead, Save>>;
};

export function emptyLibrary(): Library {
  return emptyArchive<Save, Accord>(slotCount);
}

export function collected(records: RecordId[], proofs: Library["proofs"]) {
  return (Object.keys(cases) as Lead[]).filter(
    (id) => records.includes(cases[id].ending) || !!proofs?.[id],
  );
}

function priorWitnesses(records: RecordId[], book: Pick<Library, "bonds">) {
  return Object.values(cases)
    .filter((file) => records.includes(file.ending) || book.bonds?.[file.voice])
    .map((file) => file.voice);
}

export function letterMemory(
  records: RecordId[],
  book: Pick<Library, "proofs" | "bonds">,
) {
  if (!records.includes("byName") || !records.includes("byHour")) return null;
  const memory: Memory[] = collected(records, book.proofs);
  memory.push(...priorWitnesses(records, book));
  if (records.includes("beacon")) memory.push("beacon");
  if (records.includes("restitution")) memory.push("restitution");
  return memory;
}

export function yearMemory(records: RecordId[], book: Pick<Library, "bonds">) {
  if (!records.includes(seal.id)) return null;
  const legacy: Legacy[] = promises.filter((id) => records.includes(id));
  legacy.push(...priorWitnesses(records, book));
  return legacy;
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
    for (const voice of witnesses) {
      if (save.council?.includes(voice) && !book.bonds?.[voice]) {
        book.bonds ??= {};
        book.bonds[voice] = save;
        changed = true;
      }
    }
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
  if (
    save.decade ||
    save.third ||
    save.second ||
    save.year ||
    save.finale ||
    save.weave
  ) {
    const run = save.decade
      ? startDecade(save.decade.third, save.decade.line)
      : save.third
        ? startThird(save.third.second, save.third.contract)
        : save.second
          ? startSecond(save.second.first, save.second.winter)
          : save.year
            ? startYear(save.year.legacy)
            : save.finale
              ? startLetter(save.finale.memory)
              : startWeave();
    const actions: string[] = [
      ...(save.decade?.steps ??
        save.third?.steps ??
        save.second?.steps ??
        save.year?.steps ??
        save.finale?.steps ??
        save.weave!),
    ];
    if (ending) actions.push(ending);
    const stops = decisionTrail(
      {
        choices: (state) => choices(state),
        step: (state, id) => advance(state, id),
        ended: (state) => Boolean(state.accord),
      },
      run,
      actions,
    );
    if (!stops) throw Error("无法重放故事路线");
    return stops.map(({ before, choice }, index) => ({
      chapter: save.decade
        ? 9
        : save.third
          ? 8
          : save.second
            ? 7
            : save.year
              ? 6
              : save.weave
                ? 5
                : 4,
      label:
        save.weave && index < 8
          ? "第" + (Math.floor(index / 2) + 1) + "组 · " + choice.label
          : choice.label,
      before,
    }));
  }
  const archived = !save.history.length && save.plan;
  const run = archived ? fromArchive(archived) : opening([])!;
  const joint = !!connection(save);
  const sources = investigation(save)?.sources ?? [];
  const steps: string[] = [...save.history];
  if (!archived && save.plan) steps.push(save.plan);
  if (!archived && save.storm) steps.push("startStorm");
  steps.push(...(save.storm ?? []));
  if (save.response) steps.push(save.response);
  if (save.council) steps.push("startCouncil", ...save.council);
  if (ending) steps.push(ending);
  const trail = decisionTrail(
    {
      choices: (state) => choices(state, [...sources], joint),
      step: (state, id) => advance(state, id, [...sources], joint),
      ended: (state) => Boolean(state.accord),
    },
    run,
    steps,
  );
  if (!trail) throw Error("无法重放故事路线");
  const stops: { chapter: number; label: string; before: Campaign }[] = [];
  for (const { before, choice } of trail) {
    const stage = phase(before);
    if (stage === "firstClose" || stage === "secondClose") continue;
    stops.push({
      chapter: before.save.council ? 3 : before.save.storm ? 2 : 1,
      label: choice.label,
      before,
    });
  }
  return stops;
}
