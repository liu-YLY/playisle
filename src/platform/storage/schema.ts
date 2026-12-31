import { gameStorage } from "../../games/storage.ts";
import { bool, count, type Data, millis, record } from "./validation.ts";
import { dailyCompletionSlots, validDateSeed } from "../daily.ts";
import { slots } from "../library.ts";
import { allGames, gameModes, metricFor } from "../catalog.ts";
import { key } from "./local.ts";

function uniqueList(allowed: string[]) {
  return (v: unknown) =>
    Array.isArray(v) &&
    v.length <= allowed.length &&
    new Set(v).size === v.length &&
    v.every((item) => allowed.includes(item));
}
export const checks = new Map<string, (v: unknown, data: Data) => boolean>([
  ["favorites", uniqueList(allGames.map((g) => g.id))],
  ["playOrder", uniqueList(slots.map((s) => s.slot))],
  ["dark", bool],
  ["muted", bool],
  ["recent", (v) => allGames.some((g) => g.id === v)],
]);
for (const { id, mode } of dailyCompletionSlots)
  checks.set(
    key(id, "completion", mode),
    (v) =>
      record(v) &&
      count(v.seed) &&
      validDateSeed(v.seed) &&
      count(v.seconds) &&
      v.seconds > 0 &&
      bool(v.assisted),
  );
for (const game of allGames) {
  const { id } = game;
  const modes = gameModes(id);
  const schema = gameStorage[id];
  if (schema.checkpoints)
    checks.set(key(id, "checkpoints"), schema.checkpoints);
  if (schema.records) checks.set(key(id, "records"), schema.records);
  if (modes.length > 1)
    checks.set(id + ":mode", (v) => typeof v === "string" && modes.includes(v));
  for (const mode of modes) {
    if (schema.bestTime) checks.set(key(id, "bestTime", mode), millis);
    if (metricFor(game, mode) === "wins")
      checks.set(
        key(id, "results", mode),
        (v) => record(v) && count(v.win) && count(v.draw) && count(v.loss),
      );

    checks.set(
      key(id, "run", mode),
      (v, data) => record(v) && schema.run(v, mode, data),
    );
    const limit = mode === "stages" ? schema.stageCount : undefined;
    checks.set(
      key(id, "best", mode),
      (v) => count(v) && (limit === undefined || v <= limit),
    );
    checks.set(
      key(id, "stats", mode),
      (v) =>
        record(v) &&
        !Object.hasOwn(v, "mode") &&
        count(v.rounds) &&
        record(v.days) &&
        Object.entries(v.days).every(
          ([date, ms]) =>
            /^\d{4}-\d{2}-\d{2}$/.test(date) &&
            validDateSeed(Number(date.replaceAll("-", ""))) &&
            count(ms),
        ),
    );
  }
}
