import type { Data, GameStorage } from "../../platform/storage/validation.ts";
import { keys, validArchive } from "./archive.ts";
import { endingOrder } from "./content.ts";
import { type ClosingEnding, ending, restore } from "./rules.ts";

export const storage: GameStorage = {
  run(value: Data) {
    const state = restore(value);
    return state !== null && !ending(state);
  },
  records: (value) =>
    Array.isArray(value) &&
    new Set(value).size === value.length &&
    value.every((id) => endingOrder.includes(id as ClosingEnding)),
  checkpoints(value, data) {
    if (!validArchive(value)) return false;
    const records = data[keys.records];
    return (
      Array.isArray(records) &&
      Object.keys(value.routes).every((id) => records.includes(id))
    );
  },
};
