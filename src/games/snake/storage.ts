import {
  type GameStorage,
  index,
  positions,
} from "../../platform/storage/validation.ts";
import { connected, obstacles } from "./rules.ts";

export const storage: GameStorage = {
  run: (d, mode) =>
    positions(d.body, 400) &&
    d.body.length >= 4 &&
    index(d.food, 400) &&
    !d.body.includes(d.food as number) &&
    typeof d.dir === "string" &&
    !obstacles(mode).some(
      (n) => n === d.food || (d.body as number[]).includes(n),
    ) &&
    connected(d.body, d.dir, mode),
};
