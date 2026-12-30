import { type GameStorage } from "../../platform/storage/validation.ts";
import { validMoves } from "./rules.ts";

export const storage: GameStorage = {
  run: (d) => validMoves(d.moves),
};
