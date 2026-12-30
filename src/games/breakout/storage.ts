import { key } from "../../platform/storage/local.ts";
import {
  bits,
  bool,
  count,
  type GameStorage,
  numeric,
  record,
} from "../../platform/storage/validation.ts";
import { stages, validStage } from "./stages.ts";

export const storage: GameStorage = {
  run: (d, mode, data) =>
    bits(d.remaining, 40) &&
    (mode === "classic"
      ? d.stage === undefined
      : validStage(d.stage, d.remaining, d.score) &&
        record(d.stage) &&
        count(d.stage.level) &&
        d.stage.level <=
          Number(data[key("breakout", "best", "stages")] ?? 0)) &&
    d.remaining.some(Boolean) &&
    numeric(d.vx) &&
    numeric(d.vy) &&
    // Require visible vertical travel and keep the collision step within its speed bound.
    Math.abs(d.vy) >= 1 &&
    Math.hypot(d.vx, d.vy) <= 381 &&
    count(d.score) &&
    count(d.lives) &&
    d.lives >= 1 &&
    d.lives <= 3 &&
    bool(d.active) &&
    [d.x, d.y, d.bar].every((n) => numeric(n) && Math.abs(n) < 1000),
  stageCount: stages.length,
};
