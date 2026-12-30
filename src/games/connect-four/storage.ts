import {
  count,
  type GameStorage,
  index,
  validSide,
} from "../../platform/storage/validation.ts";
import { reachable, rewind, winner } from "./rules.ts";

export const storage: GameStorage = {
  run(d, mode) {
    const a = d.cells;
    if (!(
      validSide(d, mode) &&
      Array.isArray(a) &&
      a.length === 42 &&
      a.every((n) => index(n, 3)) &&
      !winner(a) &&
      a.every((n, i) => !n || i >= 35 || a[i + 7] !== 0) &&
      count(d.moves) &&
      d.moves < 42 &&
      a.filter((n) => n === 1).length === Math.ceil(d.moves / 2) &&
      a.filter((n) => n === 2).length === Math.floor(d.moves / 2)
    ))
      return false;
    const drops = d.drops === undefined ? [] : d.drops;
    if (!Array.isArray(drops) || drops.length > d.moves) return false;
    const initial = rewind(a, d.moves, drops);
    return !!initial && reachable(initial, d.moves - drops.length);
  },
};
