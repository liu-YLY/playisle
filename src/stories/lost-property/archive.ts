import {
  type Archive,
  emptyArchive,
  validBookmark,
} from "../../shared/story/archive.ts";
import { count } from "../../platform/storage/validation.ts";
import { endingOrder } from "./content.ts";
import { type LostEnding, type LostState, restore } from "./rules.ts";

export const slotCount = 3;
export const keys = {
  run: "lost-property:classic:run",
  records: "lost-property:classic:records",
  archive: "lost-property:classic:archive",
};

export type LostArchive = Archive<LostState, LostEnding> & {
  rounds: number;
};

export function emptyLostArchive(): LostArchive {
  return { ...emptyArchive<LostState, LostEnding>(slotCount), rounds: 0 };
}

export function validArchive(value: unknown): value is LostArchive {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const archive = value as Partial<LostArchive>;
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
        endingOrder.includes(id as LostEnding) && restore(save) !== null,
    )
  )
    return false;
  return count(archive.rounds);
}
