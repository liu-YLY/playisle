import { dateKey } from "./statistics.ts";
import { key, read } from "./storage.ts";
import type { Game } from "../catalog.ts";
export function dailySeed(date: string) {
  return Number(date.replaceAll("-", ""));
}

export function hasRun(id: Game, mode: string) {
  const saved = read<{ seed?: number } | null>(key(id, "run", mode), null);
  return (
    saved !== null &&
    (mode !== "daily" || saved.seed === dailySeed(dateKey(new Date())))
  );
}
