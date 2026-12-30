import { validDateSeed } from "../../platform/daily.ts";
import {
  bool,
  count,
  type GameStorage,
  index,
  millis,
} from "../../platform/storage/validation.ts";
import { validCells } from "./rules.ts";

export const storage: GameStorage = {
  run: (d, mode) =>
    millis(d.ms) &&
    bool(d.assisted) &&
    validCells(d.cells, mode) &&
    (mode !== "daily" ||
      (count(d.seed) && validDateSeed(d.seed) && index(d.cursor, 4294967296))),
};
