import { key, read, write } from "./storage/local.ts";
import { catalog, type Game, gameModes } from "./catalog.ts";
export type Stats = { rounds: number; days: Record<string, number> };
export function dateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function totals(s: Stats) {
  return Object.values(s.days).reduce((n, d) => n + d, 0);
}
export function summary(id: Game, mode: string) {
  return read<Stats>(key(id, "stats", mode), { rounds: 0, days: {} });
}
export function overview() {
  const rows = catalog.map((g) => {
    const modes = gameModes(g.id).map((mode) => ({
      ...summary(g.id, mode),
      mode,
    }));
    return {
      ...g,
      modes,
      ms: modes.reduce((n, s) => n + totals(s), 0),
      rounds: modes.reduce((n, s) => n + s.rounds, 0),
    };
  });
  const days: Record<string, number> = {};
  for (const row of rows)
    for (const mode of row.modes)
      for (const [date, ms] of Object.entries(mode.days))
        days[date] = (days[date] ?? 0) + ms;
  return {
    rows,
    days,
    ms: rows.reduce((n, r) => n + r.ms, 0),
    rounds: rows.reduce((n, r) => n + r.rounds, 0),
  };
}
// Each segment lasts from an accepted action or resume until pause, exit or finish.
export function recordSegment(
  s: Stats,
  ms: number,
  finished: boolean,
  end = new Date(),
) {
  if (finished) s.rounds++;
  let left = Math.round(ms);
  while (left > 0) {
    const last = new Date(end.getTime() - 1);
    const d = dateKey(last);
    const midnight = last.setHours(0, 0, 0, 0);
    const duration = Math.min(left, end.getTime() - midnight);
    s.days[d] = (s.days[d] ?? 0) + duration;
    left -= duration;
    end = new Date(midnight);
  }
}
export function session(id: Game, mode = "classic") {
  let active = false,
    settled = false,
    from: number | undefined;
  function start() {
    if (!settled && !document.hidden) {
      active = true;
      from ??= performance.now();
    }
  }
  function flush(finish = false) {
    if (settled) return;
    if (from === undefined && !finish) return;
    const data = summary(id, mode);
    const ms = from === undefined ? 0 : performance.now() - from;
    recordSegment(data, ms, finish);
    write(key(id, "stats", mode), data);
    from = undefined;
    settled = finish;
  }
  return {
    start,
    pause: () => flush(),
    resume: () => {
      if (active) start();
    },
    finish: () => flush(true),
    reset() {
      flush();
      active = false;
      settled = false;
    },
  };
}
