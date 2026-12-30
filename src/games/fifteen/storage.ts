import {
  count,
  type GameStorage,
  millis,
  positions,
} from "../../platform/storage/validation.ts";
import { boardSize, solvable } from "./rules.ts";

export const storage: GameStorage = {
  run: (d, mode) =>
    positions(d.tiles, boardSize(mode) ** 2) &&
    d.tiles.length === boardSize(mode) ** 2 &&
    solvable(d.tiles) &&
    count(d.steps) &&
    millis(d.ms),
  bestTime: true,
};
