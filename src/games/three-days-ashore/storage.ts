import {
  count,
  type Data,
  type GameStorage,
  record,
} from "../../platform/storage/validation.ts";
import {
  accords,
  advance,
  cases,
  connection,
  investigation,
  replayCampaign,
  unlockedLeads,
} from "./campaign.ts";
import { witnesses } from "./finale.ts";
import {
  collected,
  letterMemory,
  slotCount,
  yearMemory,
} from "./checkpoints.ts";
import { isLead, plans } from "./rules.ts";

import { completeSet, seal } from "./weave.ts";
import { winters } from "./after.ts";
import { farewells } from "./decade.ts";
import { handovers } from "./third.ts";
import { contracts } from "./second.ts";
const recordKey = "three-days-ashore:classic:records";
function validRun(value: Data, data: Data) {
  const run = replayCampaign(value);
  if (!run) return false;
  const archived = data[recordKey];
  const third = run.save.decade?.third ?? run.save.third;
  const second = third?.second ?? run.save.second;
  const first = second?.first ?? run.save.year;
  if (first) {
    if (!Array.isArray(archived)) return false;
    const book = data["three-days-ashore:classic:checkpoints"];
    if (run.save.decade && !archived.includes(run.save.decade.line))
      return false;
    if (third && !archived.includes(third.contract)) return false;
    if (second && !archived.includes(second.winter)) return false;
    const legacy = yearMemory(archived, record(book) ? book : {});
    return !!legacy && first.legacy.every((key) => legacy.includes(key));
  }
  if (run.save.weave) return Array.isArray(archived) && completeSet(archived);
  if (run.save.finale) {
    if (!Array.isArray(archived)) return false;
    const book = data["three-days-ashore:classic:checkpoints"];
    const memory = letterMemory(archived, record(book) ? book : {});
    return (
      !!memory && run.save.finale.memory.every((id) => memory.includes(id))
    );
  }
  if (connection(run.save)) {
    const book = data["three-days-ashore:classic:checkpoints"];
    const proofs =
      record(book) && record(book.proofs) ? book.proofs : undefined;
    return Array.isArray(archived) && collected(archived, proofs).length === 3;
  }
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
    if (value.bonds !== undefined) {
      if (!record(value.bonds)) return false;
      for (const [id, save] of Object.entries(value.bonds)) {
        if (
          !witnesses.some((key) => key === id) ||
          !record(save) ||
          !validRun(save, data) ||
          !Array.isArray(save.council) ||
          !save.council.includes(id)
        )
          return false;
      }
    }
    if (value.proofs !== undefined) {
      if (!record(value.proofs)) return false;
      for (const [id, save] of Object.entries(value.proofs)) {
        if (
          !isLead(id) ||
          !record(save) ||
          !Array.isArray(save.history) ||
          save.history[0] !== id ||
          !validRun(save, data) ||
          !Array.isArray(save.storm) ||
          !save.storm.includes(cases[id].event)
        )
          return false;
      }
    }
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
    new Set(value).size === value.length &&
    (!value.includes(seal.id) || completeSet(value)) &&
    (!value.some((id) => Object.hasOwn(winters, id)) ||
      value.includes(seal.id)) &&
    (!value.some((id) => Object.hasOwn(farewells, id)) ||
      value.some((id) => Object.hasOwn(handovers, id))) &&
    (!value.some((id) => Object.hasOwn(handovers, id)) ||
      value.some((id) => Object.hasOwn(contracts, id))) &&
    (!value.some((id) => Object.hasOwn(contracts, id)) ||
      value.some((id) => Object.hasOwn(winters, id))),
};
