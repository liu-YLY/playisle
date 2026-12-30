import {
  count,
  type GameStorage,
  index,
  record,
} from "../../platform/storage/validation.ts";
import { levels, replay, won } from "./rules.ts";

export const storage: GameStorage = {
  run(d) {
    if (!index(d.level, levels.length) || typeof d.path !== "string")
      return false;
    const board = replay(d.level as number, d.path);
    return !!board && !won(board);
  },
  records: (v) =>
    record(v) &&
    Object.entries(v).every(
      ([k, r]) =>
        String(+k) === k &&
        index(+k, levels.length) &&
        record(r) &&
        count(r.steps) &&
        count(r.pushes) &&
        r.steps >= r.pushes &&
        r.pushes > 0,
    ),
};
