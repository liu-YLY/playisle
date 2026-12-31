import type { GameStorage } from "../../platform/storage/validation.ts";
import { accords, replayCampaign } from "./campaign.ts";
import { plans } from "./rules.ts";

export const storage: GameStorage = {
  run: (value, _mode, data) => {
    const run = replayCampaign(value);
    if (!run) return false;
    if (run.save.history.length) return true;
    const archived = data["three-days-ashore:classic:records"];
    return Boolean(
      run.save.plan &&
      Array.isArray(archived) &&
      archived.includes(run.save.plan),
    );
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
