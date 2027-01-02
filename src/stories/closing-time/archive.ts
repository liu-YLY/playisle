import {
  type Archive,
  emptyArchive,
  validBookmark,
} from "../../shared/story/archive.ts";
import { count } from "../../platform/storage/validation.ts";
import { endingOrder } from "./content.ts";
import { type ClosingEnding, type ClosingState, restore } from "./rules.ts";

export const slotCount = 3;
export const keys = {
  run: "closing-time:classic:run",
  records: "closing-time:classic:records",
  archive: "closing-time:classic:archive",
};

export type ClosingArchive = Archive<ClosingState, ClosingEnding> & {
  rounds: number;
};

export function emptyClosingArchive(): ClosingArchive {
  return { ...emptyArchive<ClosingState, ClosingEnding>(slotCount), rounds: 0 };
}

export function validArchive(value: unknown): value is ClosingArchive {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const archive = value as Partial<ClosingArchive>;
  const validSlot = (slot: unknown) =>
    validBookmark(slot, (save) => restore(save) !== null);
  if (
    !Array.isArray(archive.slots) ||
    archive.slots.length !== slotCount ||
    !archive.slots.every((slot) => slot === null || validSlot(slot))
  )
    return false;
  if (archive.previous !== undefined && !validSlot(archive.previous))
    return false;
  if (
    !archive.routes ||
    typeof archive.routes !== "object" ||
    Array.isArray(archive.routes)
  )
    return false;
  if (
    !Object.entries(archive.routes).every(
      ([id, save]) =>
        endingOrder.includes(id as ClosingEnding) && restore(save) !== null,
    )
  )
    return false;
  return count(archive.rounds);
}
