import { validDateSeed } from "../../platform/daily.ts";
import {
  count,
  type GameStorage,
  index,
  millis,
} from "../../platform/storage/validation.ts";

export const storage: GameStorage = {
  run(d, mode) {
    const digit = (n: unknown) => index(n, 10);
    const mask = (n: unknown) => index(n, 1024) && Number(n) % 2 === 0;
    return (
      count(d.seed) &&
      d.seed < 4294967296 &&
      (mode !== "daily" || validDateSeed(d.seed)) &&
      millis(d.ms) &&
      index(d.hints, 4) &&
      Array.isArray(d.values) &&
      d.values.length === 81 &&
      d.values.every(digit) &&
      Array.isArray(d.notes) &&
      d.notes.length === 81 &&
      d.notes.every(mask) &&
      Array.isArray(d.history) &&
      d.history.length <= 100 &&
      d.history.every(
        (row) =>
          Array.isArray(row) &&
          row.length === 3 &&
          index(row[0], 81) &&
          digit(row[1]) &&
          mask(row[2]),
      )
    );
  },
};
