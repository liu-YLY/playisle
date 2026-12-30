import { key } from "../../platform/storage/local.ts";
import {
  count,
  type GameStorage,
  index,
} from "../../platform/storage/validation.ts";
import { matches, moves, stages } from "./rules.ts";

export const storage: GameStorage = {
  run(d, mode, data) {
    const { level, cells, left, score, seed } = d;
    if (
      typeof level !== "number" ||
      (mode === "classic" ? level !== -1 : !index(level, stages.length)) ||
      !count(left)
    )
      return false;
    const stage = stages[level];
    if (stage) {
      const cleared = data[key("match3", "best", "stages")] ?? 0;
      if (!count(cleared) || level > cleared) return false;
    }
    const used = (stage?.moves ?? 30) - left;
    return (
      left > 0 &&
      used > 0 &&
      count(score) &&
      score >= used * 30 &&
      score % 10 === 0 &&
      (!stage || score < stage.target) &&
      index(seed, 4294967296) &&
      Array.isArray(cells) &&
      cells.length === 64 &&
      cells.every((x) => index(x, 6)) &&
      !matches(cells).length &&
      moves(cells, true).length > 0
    );
  },
  stageCount: stages.length,
};
