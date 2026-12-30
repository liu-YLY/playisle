import type { Game } from "../catalog.ts";
import { key, read } from "./local.ts";
import { dailySeed } from "../daily.ts";
import { dateKey } from "../statistics.ts";

// Earlier versions saved some boards on first render. Use the same criteria
// when listing old saves and deciding whether to persist a new board.
function rule<T>(started: (value: T) => boolean) {
  return {
    started,
    hasSave(value: unknown) {
      return started(value as T);
    },
  };
}
export const progressRules = {
  "catch-cat": rule((r: { current: { steps: number } }) => r.current.steps > 0),
  "2048": rule(
    (r: { score: number; cells: number[] }) =>
      r.score > 0 ||
      r.cells.filter(Boolean).length !== 2 ||
      r.cells.some((n) => n > 4),
  ),
  breakout: rule(
    (r: { active: boolean; lives: number }) => r.active || r.lives < 3,
  ),
  minesweeper: rule(
    (r: { mines: number[]; flags: boolean[] }) =>
      r.mines.length > 0 || r.flags.some(Boolean),
  ),
  sokoban: rule((r: { path: string }) => r.path.length > 0),
  fifteen: rule((r: { steps: number }) => r.steps > 0),
} satisfies Partial<Record<Game, unknown>>;

export function hasRun(id: Game, mode: string) {
  return isProgress(id, mode, read(key(id, "run", mode), null));
}
export function isProgress(id: Game, mode: string, value: unknown) {
  if (value == null) return false;
  if (id in progressRules)
    return progressRules[id as keyof typeof progressRules].hasSave(value);
  const saved = value as { seed?: number };
  return mode !== "daily" || saved.seed === dailySeed(dateKey(new Date()));
}
