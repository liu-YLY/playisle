import {
  type Archive,
  emptyArchive,
  validBookmark,
} from "../../shared/story/archive.ts";
import { count } from "../../platform/storage/validation.ts";
import { endingOrder } from "./content.ts";
import {
  type ClosingEnding,
  type ClosingState,
  ending,
  restore,
} from "./rules.ts";

export const slotCount = 3;
export const keys = {
  run: "closing-time:classic:run",
  records: "closing-time:classic:records",
  // 存档槽位、切换前备份与结局路线沿用平台约定的 checkpoints 键。
  archive: "closing-time:classic:checkpoints",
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
    !Object.entries(archive.routes).every(([id, save]) => {
      const state = restore(save);
      return (
        endingOrder.includes(id as ClosingEnding) &&
        state !== null &&
        ending(state) === id
      );
    })
  )
    return false;
  return count(archive.rounds);
}
