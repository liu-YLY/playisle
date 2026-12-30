import {
  count,
  type GameStorage,
  millis,
  record,
} from "../../platform/storage/validation.ts";
import { bank, solved, validPuzzle } from "./rules.ts";
const puzzleIds = new Set(
  Object.values(bank)
    .flat()
    .map((p) => p.id),
);

export const storage: GameStorage = {
  run(d, mode) {
    if (!count(d.seed) || !millis(d.ms)) return false;
    const p = validPuzzle(mode, d.id, d.seed);
    if (!p) return false;
    const cells = (s: unknown) =>
      typeof s === "string" &&
      s.length === p.rows.length ** 2 &&
      /^[012]+$/.test(s) &&
      !solved(p, s);
    return (
      cells(d.cells) &&
      Array.isArray(d.history) &&
      d.history.length <= 100 &&
      d.history.every(cells)
    );
  },
  records: (v) =>
    record(v) &&
    Object.entries(v).every(
      ([id, n]) => puzzleIds.has(id) && count(n) && n > 0,
    ),
};
