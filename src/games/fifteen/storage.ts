import {
  count,
  type GameStorage,
  millis,
  positions,
} from "../../platform/storage/validation.ts";
import { solvable } from "./rules.ts";

export const storage: GameStorage = {
  run: (d) =>
    positions(d.tiles, 16) &&
    d.tiles.length === 16 &&
    solvable(d.tiles) &&
    count(d.steps) &&
    millis(d.ms),
  bestTime: true,
};
