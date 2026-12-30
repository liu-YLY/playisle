import {
  count,
  type GameStorage,
  index,
  millis,
  positions,
} from "../../platform/storage/validation.ts";
import { layouts } from "./rules.ts";

export const storage: GameStorage = {
  run(d, mode) {
    const { deck, matched } = d;
    const { cols, rows, group, limit } = layouts[mode];
    const size = cols * rows;
    if (
      !Array.isArray(deck) ||
      deck.length !== size ||
      !positions(matched, size) ||
      matched.length === size ||
      !count(d.attempts)
    )
      return false;
    const misses = d.attempts - matched.length / group;
    return (
      misses >= 0 &&
      (!limit || misses < limit) &&
      millis(d.ms) &&
      deck.every(
        (v) =>
          index(v, size / group) &&
          deck.filter((x) => x === v).length === group,
      ) &&
      matched.every(
        (i) => matched.filter((j) => deck[j] === deck[i]).length === group,
      )
    );
  },
  bestTime: true,
};
