import {
  type GameStorage,
  validSide,
} from "../../platform/storage/validation.ts";
import { validRun as validReversi } from "./rules.ts";

export const storage: GameStorage = {
  run: (d, mode) => validSide(d, mode) && validReversi(d.moves),
};
