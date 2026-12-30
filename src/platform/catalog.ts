import { registeredGames } from "../games/registry.generated.ts";
import type { GameManifest, Metric } from "./game-manifest.ts";

export type Game = (typeof registeredGames)[number]["id"];
type Entry = GameManifest & { id: Game };
export const allGames: readonly Entry[] = registeredGames;

declare const __PLAYISLE_GAME_IDS__: string[] | undefined;
// The constant is injected for a production build or dev server. Node tests
// and tools that read the registry directly use the complete set.
const selected =
  typeof __PLAYISLE_GAME_IDS__ === "undefined"
    ? undefined
    : __PLAYISLE_GAME_IDS__;
export const catalog = selected
  ? allGames.filter(({ id }) => selected.includes(id))
  : allGames;
const byId = new Map(allGames.map((game) => [game.id, game]));

export function gameDetails(id: Game): Entry {
  return byId.get(id)!;
}
export function metricFor(
  game: Pick<Entry, "metric" | "metrics">,
  mode = "classic",
): Metric {
  return game.metrics?.[mode] ?? game.metric;
}
export function formatTime(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
export function gameModes(id: Game) {
  return Object.keys(gameDetails(id)?.modes ?? { classic: "" });
}
export function modeName(id: Game, mode: string) {
  return gameDetails(id)?.modes?.[mode] ?? "";
}
export function defaultMode(id: Game) {
  const modes = gameModes(id);
  return modes.includes("classic")
    ? "classic"
    : modes.includes("normal")
      ? "normal"
      : modes[0];
}
