import { allGames, type Game } from "./catalog.ts";
import { dateKey } from "./statistics.ts";
import { key, read, write } from "./storage/local.ts";
export function dailySeed(date: string) {
  return Number(date.replaceAll("-", ""));
}
export function validDateSeed(seed: number) {
  if (seed < 10000101 || seed > 99991231) return false;
  const date = new Date(
    Date.UTC(
      Math.floor(seed / 10000),
      (Math.floor(seed / 100) % 100) - 1,
      seed % 100,
    ),
  );
  return dailySeed(date.toISOString().slice(0, 10)) === seed;
}
export const dailyCompletionSlots = allGames
  .filter((game) => game.daily !== undefined)
  .flatMap(({ id, dailyModes = ["daily"] }) =>
    dailyModes.map((mode) => ({ id, mode })),
  );
type Completion = { seed: number; seconds: number; assisted: boolean };
export function completion(id: Game, seed: number, mode = "daily") {
  const last = read<Completion | null>(key(id, "completion", mode), null);
  return last?.seed === seed ? last : null;
}
export function completeDaily(
  id: Game,
  seed: number,
  seconds: number,
  assisted = false,
  mode = "daily",
) {
  if (seed !== dailySeed(dateKey(new Date()))) return;
  const old = completion(id, seed, mode);
  if (
    !old ||
    (old.assisted && !assisted) ||
    (old.assisted === assisted && seconds < old.seconds)
  )
    write(key(id, "completion", mode), { seed, seconds, assisted });
}
export function refreshAtMidnight() {
  const now = new Date();
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  window.setTimeout(
    () => location.reload(),
    midnight.getTime() - now.getTime(),
  );
}
