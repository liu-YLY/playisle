import {
  type GameStorage,
  index,
  positions,
} from "../../platform/storage/validation.ts";
import { connected } from "./rules.ts";

export const storage: GameStorage = {
  run: (d) =>
    positions(d.body, 400) &&
    d.body.length >= 4 &&
    index(d.food, 400) &&
    !d.body.includes(d.food as number) &&
    typeof d.dir === "string" &&
    connected(d.body, d.dir),
};
