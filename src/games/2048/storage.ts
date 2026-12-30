import {
  bool,
  count,
  type GameStorage,
} from "../../platform/storage/validation.ts";
import { stuck } from "./rules.ts";

export const storage: GameStorage = {
  run: (d) =>
    Array.isArray(d.cells) &&
    d.cells.length === 16 &&
    d.cells.every(
      (v) =>
        count(v) && (v === 0 || (v >= 2 && Number.isInteger(Math.log2(v)))),
    ) &&
    d.cells.some(Boolean) &&
    !stuck(d.cells) &&
    count(d.score) &&
    bool(d.continued),
};
