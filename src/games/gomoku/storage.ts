import {
  type GameStorage,
  validSide,
} from "../../platform/storage/validation.ts";
import { validMoves } from "./rules.ts";

export const storage: GameStorage = {
  run: (d, mode) =>
    validSide(d, mode) &&
    (d.restricted === undefined || d.restricted === true) &&
    validMoves(d.moves, d.restricted === true),
};
