import {
  allGames,
  catalog,
  defaultMode,
  type Game,
  gameModes,
} from "./catalog.ts";
import { key, read, write } from "./storage/local.ts";
import { hasRun } from "./storage/progress.ts";

export const slots = allGames.flatMap((game) =>
  gameModes(game.id).map((mode) => ({
    game,
    mode,
    slot: key(game.id, "run", mode),
  })),
);
export type Slot = (typeof slots)[number];
// The legacy pointer knows one game only. Never synthesize timestamps for old saves.
function history() {
  const list = read<string[] | null>("playOrder", null);
  if (list) return list;
  const id = read<Game | null>("recent", null);
  return id ? [key(id, "run", read(id + ":mode", defaultMode(id)))] : [];
}
export function played(id: Game, mode = "classic") {
  const slot = key(id, "run", mode);
  const order = history();
  write("playOrder", [slot, ...order.filter((k) => k !== slot)]);
  write("recent", id);
}
export function library() {
  const available = slots.filter(({ game }) => catalog.includes(game));
  const order = history();
  const ranked = order.flatMap((k) => available.filter((s) => s.slot === k));
  const recent = ranked.filter(
    (s, i) => ranked.findIndex((r) => r.game.id === s.game.id) === i,
  );
  const progress = [
    ...ranked,
    ...available.filter((s) => !order.includes(s.slot)),
  ].filter((s) => hasRun(s.game.id, s.mode));
  return { recent, progress };
}
export function gamePath(id: Game, mode?: string) {
  return (
    "play/" +
    id +
    "/" +
    (mode && gameModes(id).length > 1 ? "?mode=" + mode : "")
  );
}
