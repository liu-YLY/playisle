import {
  count,
  type GameStorage,
  index,
  positions,
  record,
} from "../../platform/storage/validation.ts";
import { edge, escapeStep } from "./rules.ts";
function cat(v: unknown) {
  return (
    record(v) &&
    index(v.cat, 121) &&
    positions(v.walls, 121) &&
    !v.walls.includes(v.cat as number) &&
    !edge(v.cat as number) &&
    escapeStep(v.cat as number, v.walls) !== undefined &&
    count(v.steps)
  );
}

export const storage: GameStorage = {
  run: (d) => cat(d.current) && (d.previous === undefined || cat(d.previous)),
};
