import type { Game } from "../catalog.ts";
import { read, key } from "./storage.ts";
import { dailySeed } from "./daily.ts";
import { dateKey } from "./statistics.ts";

// Earlier versions saved some boards on first render. Use the same criteria
// when listing old saves and deciding whether to persist a new board.
function rule<T>(started: (value: T) => boolean) {
  return {
    started,
    hasSave(k: string) {
      const r = read<T | null>(k, null);
      return r !== null && started(r);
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
  fifteen: rule((r: { steps: number }) => r.steps > 0),
} satisfies Partial<Record<Game, unknown>>;

export function hasRun(id: Game, mode: string) {
  const k = key(id, "run", mode);
  if (id in progressRules)
    return progressRules[id as keyof typeof progressRules].hasSave(k);
  const saved = read<{ seed?: number } | null>(k, null);
  return (
    saved !== null &&
    (mode !== "daily" || saved.seed === dailySeed(dateKey(new Date())))
  );
}
