import {
  count,
  type GameStorage,
  index,
} from "../../platform/storage/validation.ts";
import { targets, validBoard } from "./rules.ts";

export const storage: GameStorage = {
  run(d, mode) {
    const target = targets[mode];
    const grid = d.grid;
    return (
      Array.isArray(grid) &&
      grid.length <= 120 &&
      grid.length % 10 === 0 &&
      grid.every((n) => index(n, 6)) &&
      index(d.offset, 2) &&
      validBoard(grid, d.offset as number) &&
      [d.current, d.next].every((c) => grid.includes(c) && c !== 0) &&
      count(d.score) &&
      count(d.shots) &&
      (!target ||
        (d.shots < target.shots &&
          d.score < target.score &&
          grid.every((n) => n <= target.colors))) &&
      count(d.combo) &&
      d.combo <= d.shots
    );
  },
};
