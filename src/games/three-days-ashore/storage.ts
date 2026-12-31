import {
  count,
  type Data,
  type GameStorage,
  record,
} from "../../platform/storage/validation.ts";
import {
  accords,
  advance,
  investigation,
  replayCampaign,
  unlockedLeads,
} from "./campaign.ts";
import { slotCount } from "./checkpoints.ts";
import { plans } from "./rules.ts";

const recordKey = "three-days-ashore:classic:records";
function validRun(value: Data, data: Data) {
  const run = replayCampaign(value);
  if (!run) return false;
  const archived = data[recordKey];
  if (investigation(run.save))
    return (
      Array.isArray(archived) &&
      unlockedLeads(archived).some((id) => id === run.save.history[0])
    );
  if (run.save.history.length) return true;
  return Boolean(
    run.save.plan &&
    Array.isArray(archived) &&
    archived.includes(run.save.plan),
  );
}

export const storage: GameStorage = {
  run: (value, _mode, data) => validRun(value, data),
  checkpoints(value, data) {
    if (
      !record(value) ||
      !Array.isArray(value.slots) ||
      value.slots.length !== slotCount ||
      !record(value.routes)
    )
      return false;
    function validBookmark(slot: unknown) {
      return (
        record(slot) &&
        count(slot.time) &&
        slot.time <= 8640000000000000 &&
        record(slot.save) &&
        validRun(slot.save, data)
      );
    }
    if (!value.slots.every((slot) => slot === null || validBookmark(slot)))
      return false;
    if (value.previous !== undefined && !validBookmark(value.previous))
      return false;
    const records = data[recordKey];
    return Object.entries(value.routes).every(([id, save]) => {
      if (
        !Object.hasOwn(accords, id) ||
        !Array.isArray(records) ||
        !records.includes(id) ||
        !record(save) ||
        !validRun(save, data)
      )
        return false;
      return advance(replayCampaign(save)!, id)?.accord === id;
    });
  },
  records: (value) =>
    Array.isArray(value) &&
    value.every(
      (id) =>
        typeof id === "string" &&
        (Object.hasOwn(plans, id) || Object.hasOwn(accords, id)),
    ) &&
    new Set(value).size === value.length,
};
