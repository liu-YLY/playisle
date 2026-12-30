import {
  bool,
  count,
  type GameStorage,
} from "../../platform/storage/validation.ts";
import { boardSize, moveLimit, stuck } from "./rules.ts";

export const storage: GameStorage = {
  run: (d, mode) =>
    (mode === "sprint"
      ? count(d.left) && d.left > 0 && d.left < moveLimit
      : d.left === undefined) &&
    Array.isArray(d.cells) &&
    d.cells.length === boardSize(mode) ** 2 &&
    d.cells.every(
      (v) =>
        count(v) && (v === 0 || (v >= 2 && Number.isInteger(Math.log2(v)))),
    ) &&
    d.cells.some(Boolean) &&
    !stuck(d.cells) &&
    count(d.score) &&
    bool(d.continued),
};
