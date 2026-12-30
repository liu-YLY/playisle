import {
  count,
  type GameStorage,
  index,
} from "../../platform/storage/validation.ts";
import { reachable, winner } from "./rules.ts";

export const storage: GameStorage = {
  run(d) {
    const a = d.cells;
    return (
      Array.isArray(a) &&
      a.length === 42 &&
      a.every((n) => index(n, 3)) &&
      !winner(a) &&
      a.every((n, i) => !n || i >= 35 || a[i + 7] !== 0) &&
      count(d.moves) &&
      d.moves < 42 &&
      a.filter((n) => n === 1).length === Math.ceil(d.moves / 2) &&
      a.filter((n) => n === 2).length === Math.floor(d.moves / 2) &&
      reachable(a, d.moves)
    );
  },
};
