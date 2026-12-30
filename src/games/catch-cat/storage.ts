import {
  count,
  type GameStorage,
  index,
  positions,
  record,
} from "../../platform/storage/validation.ts";
import {
  type CatState,
  challengeOpening,
  edge,
  escapeStep,
  trap,
} from "./rules.ts";
function cat(v: unknown): v is CatState {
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
  run(d, mode) {
    if (!cat(d.current) || (d.previous !== undefined && !cat(d.previous)))
      return false;
    const opening = challengeOpening(mode, d.current.walls);
    if (!opening) return true;
    const valid = (s: CatState) => {
      if (
        s.steps >= opening.limit ||
        s.walls.length !== opening.walls.length + s.steps
      )
        return false;
      let state = { cat: opening.cat, walls: opening.walls, steps: 0 };
      for (const n of s.walls.slice(opening.walls.length)) {
        const next = trap(state, n, mode);
        if (next?.outcome !== "playing") return false;
        state = next.state;
      }
      return (
        state.cat === s.cat && state.walls.every((n, i) => n === s.walls[i])
      );
    };
    const current = d.current;
    return (
      valid(current) &&
      (!d.previous ||
        (valid(d.previous) &&
          d.previous.steps === d.current.steps - 1 &&
          d.previous.walls.every((n, i) => current.walls[i] === n)))
    );
  },
};
