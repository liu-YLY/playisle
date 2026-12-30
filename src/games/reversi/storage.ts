import { type GameStorage } from "../../platform/storage/validation.ts";
import { validRun as validReversi } from "./rules.ts";

export const storage: GameStorage = {
  run: (d) => validReversi(d.moves),
};
