import { matches, moves, stages } from "../match3/rules.ts";
import { validStage, stages as brickStages } from "../breakout/stages.ts";
import { layouts } from "../memory/rules.ts";
import { validCells } from "../linkup/rules.ts";
import { stuck } from "../2048/rules.ts";
import { edge, escapeStep } from "../catch-cat/rules.ts";
import { solvable } from "../fifteen/rules.ts";
import { connected } from "../snake/rules.ts";
import { reachable, winner } from "../connect-four/rules.ts";
import { validRun as validReversi } from "../reversi/rules.ts";
import { bank, validPuzzle, solved } from "../nonogram/rules.ts";
import { dailyGames, validDateSeed } from "./daily.ts";
import { slots } from "./library.ts";
import { levels, replay, won } from "../sokoban/rules.ts";
import { validBoard } from "../bubbles/rules.ts";
import { validMoves } from "../gomoku/rules.ts";
import {
  catalog,
  metricFor,
  gameModes,
  modeName,
  type Game,
} from "../catalog.ts";
import { key, prefix, revisionKey } from "./storage.ts";

type Data = Record<string, unknown>;
export type Backup = {
  format: "playisle";
  version: 1;
  createdAt: string;
  data: Data;
};
export const undoKey = prefix + "beforeImport";
const record = (v: unknown): v is Data =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const bool = (v: unknown) => typeof v === "boolean";
const numeric = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const count = (v: unknown): v is number =>
  numeric(v) && Number.isSafeInteger(v) && v >= 0;
const millis = (v: unknown) =>
  numeric(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;
const index = (v: unknown, n: number) => count(v) && v < n;
const positions = (v: unknown, n: number): v is number[] =>
  Array.isArray(v) &&
  v.length <= n &&
  new Set(v).size === v.length &&
  v.every((i) => index(i, n));
const bits = (v: unknown, n: number): v is boolean[] =>
  Array.isArray(v) && v.length === n && v.every(bool);
function cat(v: unknown) {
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
// Validate only at the import boundary. Existing V1.0 storage needs no migration.
const runs: Record<Game, (d: Data, mode: string, data: Data) => boolean> = {
  "catch-cat": (d) =>
    cat(d.current) && (d.previous === undefined || cat(d.previous)),
  "2048": (d) =>
    Array.isArray(d.cells) &&
    d.cells.length === 16 &&
    d.cells.every(
      (v) =>
        count(v) && (v === 0 || (v >= 2 && Number.isInteger(Math.log2(v)))),
    ) &&
    d.cells.some(Boolean) &&
    !stuck(d.cells) &&
    count(d.score) &&
    bool(d.continued),
  snake: (d) =>
    positions(d.body, 400) &&
    d.body.length >= 4 &&
    index(d.food, 400) &&
    !d.body.includes(d.food as number) &&
    typeof d.dir === "string" &&
    connected(d.body, d.dir),
  minesweeper(d, mode) {
    const [size, total] = mode === "medium" ? [256, 40] : [81, 10];
    const { mines, flags, open } = d;
    return (
      bits(open, size) &&
      bits(flags, size) &&
      positions(mines, size) &&
      (mines.length === total || (!mines.length && !open.some(Boolean))) &&
      !mines.some((n) => open[n]) &&
      !open.some((v, i) => v && flags[i]) &&
      open.filter(Boolean).length < size - total &&
      millis(d.ms)
    );
  },
  fifteen: (d) =>
    positions(d.tiles, 16) &&
    d.tiles.length === 16 &&
    solvable(d.tiles) &&
    count(d.steps) &&
    millis(d.ms),
  match3(d, mode, data) {
    const { level, cells, left, score, seed } = d;
    if (
      typeof level !== "number" ||
      (mode === "classic" ? level !== -1 : !index(level, stages.length)) ||
      !count(left)
    )
      return false;
    const stage = stages[level];
    if (stage) {
      const cleared = data[key("match3", "best", "stages")] ?? 0;
      if (!count(cleared) || level > cleared) return false;
    }
    const used = (stage?.moves ?? 30) - left;
    return (
      left > 0 &&
      used > 0 &&
      count(score) &&
      score >= used * 30 &&
      score % 10 === 0 &&
      (!stage || score < stage.target) &&
      index(seed, 4294967296) &&
      Array.isArray(cells) &&
      cells.length === 64 &&
      cells.every((x) => index(x, 6)) &&
      !matches(cells).length &&
      moves(cells, true).length > 0
    );
  },
  flight: (d) =>
    count(d.wave) &&
    d.wave >= 1 &&
    d.wave <= 5 &&
    count(d.lives) &&
    d.lives >= 1 &&
    d.lives <= 3 &&
    count(d.score) &&
    d.score % 100 === 0 &&
    d.score <= (d.wave - 1) * 2300,
  memory(d, mode) {
    const { deck, matched } = d;
    const { cols, rows, group, limit } = layouts[mode];
    const size = cols * rows;
    if (
      !Array.isArray(deck) ||
      deck.length !== size ||
      !positions(matched, size) ||
      matched.length === size ||
      !count(d.attempts)
    )
      return false;
    const misses = d.attempts - matched.length / group;
    return (
      misses >= 0 &&
      (!limit || misses < limit) &&
      millis(d.ms) &&
      deck.every(
        (v) =>
          index(v, size / group) &&
          deck.filter((x) => x === v).length === group,
      ) &&
      matched.every(
        (i) => matched.filter((j) => deck[j] === deck[i]).length === group,
      )
    );
  },
  breakout: (d, mode, data) =>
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
  sokoban(d) {
    if (!index(d.level, levels.length) || typeof d.path !== "string")
      return false;
    const board = replay(d.level as number, d.path);
    return !!board && !won(board);
  },
  bubbles(d) {
    const grid = d.grid;
    return (
      Array.isArray(grid) &&
      grid.length <= 120 &&
      grid.length % 10 === 0 &&
      grid.every((n) => index(n, 6)) &&
      index(d.offset, 2) &&
      validBoard(grid, d.offset as number) &&
      [d.current, d.next].every((c) => grid.includes(c) && c !== 0) &&
      count(d.score) &&
      count(d.shots) &&
      count(d.combo) &&
      d.combo <= d.shots
    );
  },
  reversi: (d) => validReversi(d.moves),
  gomoku: (d) => validMoves(d.moves),
  linkup: (d, mode) =>
    millis(d.ms) &&
    bool(d.assisted) &&
    validCells(d.cells, mode) &&
    (mode !== "daily" ||
      (count(d.seed) && validDateSeed(d.seed) && index(d.cursor, 4294967296))),
  nonogram(d, mode) {
    if (!count(d.seed) || !millis(d.ms)) return false;
    const p = validPuzzle(mode, d.id, d.seed);
    if (!p) return false;
    const cells = (s: unknown) =>
      typeof s === "string" &&
      s.length === p.rows.length ** 2 &&
      /^[012]+$/.test(s) &&
      !solved(p, s);
    return (
      cells(d.cells) &&
      Array.isArray(d.history) &&
      d.history.length <= 100 &&
      d.history.every(cells)
    );
  },
  sudoku(d, mode) {
    const digit = (n: unknown) => index(n, 10);
    const mask = (n: unknown) => index(n, 1024) && Number(n) % 2 === 0;
    return (
      count(d.seed) &&
      d.seed < 4294967296 &&
      (mode !== "daily" || validDateSeed(d.seed)) &&
      millis(d.ms) &&
      index(d.hints, 4) &&
      Array.isArray(d.values) &&
      d.values.length === 81 &&
      d.values.every(digit) &&
      Array.isArray(d.notes) &&
      d.notes.length === 81 &&
      d.notes.every(mask) &&
      Array.isArray(d.history) &&
      d.history.length <= 100 &&
      d.history.every(
        (row) =>
          Array.isArray(row) &&
          row.length === 3 &&
          index(row[0], 81) &&
          digit(row[1]) &&
          mask(row[2]),
      )
    );
  },
  "connect-four"(d) {
    const a = d.cells;
    return (
      Array.isArray(a) &&
      a.length === 42 &&
      a.every((n) => index(n, 3)) &&
      !winner(a) &&
      a.every((n, i) => !n || i >= 35 || a[i + 7] !== 0) &&
      count(d.moves) &&
      d.moves < 42 &&
      a.filter((n) => n === 1).length === Math.ceil(d.moves / 2) &&
      a.filter((n) => n === 2).length === Math.floor(d.moves / 2) &&
      reachable(a, d.moves)
    );
  },
};
function uniqueList(allowed: string[]) {
  return (v: unknown) =>
    Array.isArray(v) &&
    v.length <= allowed.length &&
    new Set(v).size === v.length &&
    v.every((item) => allowed.includes(item));
}
const checks = new Map<string, (v: unknown, data: Data) => boolean>([
  [
    key("sokoban", "records"),
    (v) =>
      record(v) &&
      Object.entries(v).every(
        ([k, r]) =>
          String(+k) === k &&
          index(+k, levels.length) &&
          record(r) &&
          count(r.steps) &&
          count(r.pushes) &&
          r.steps >= r.pushes &&
          r.pushes > 0,
      ),
  ],
  ["favorites", uniqueList(catalog.map((g) => g.id))],
  ["playOrder", uniqueList(slots.map((s) => s.slot))],
  ["dark", bool],
  ["muted", bool],
  ["recent", (v) => catalog.some((g) => g.id === v)],
  [key("fifteen", "bestTime"), millis],
]);
const puzzleIds = new Set(
  Object.values(bank)
    .flat()
    .map((p) => p.id),
);
checks.set(
  key("nonogram", "records"),
  (v) =>
    record(v) &&
    Object.entries(v).every(
      ([id, n]) => puzzleIds.has(id) && count(n) && n > 0,
    ),
);
for (const game of dailyGames)
  checks.set(
    key(game, "completion", "daily"),
    (v) =>
      record(v) &&
      count(v.seed) &&
      validDateSeed(v.seed) &&
      count(v.seconds) &&
      v.seconds > 0 &&
      bool(v.assisted),
  );
for (const game of catalog) {
  const { id } = game;
  const modes = gameModes(id);
  if (modes.length > 1)
    checks.set(id + ":mode", (v) => typeof v === "string" && modes.includes(v));
  for (const mode of modes) {
    if (id === "memory") checks.set(key(id, "bestTime", mode), millis);
    if (metricFor(game, mode) === "wins")
      checks.set(
        key(id, "results", mode),
        (v) => record(v) && count(v.win) && count(v.draw) && count(v.loss),
      );

    checks.set(
      key(id, "run", mode),
      (v, data) => record(v) && runs[id](v, mode, data),
    );
    checks.set(
      key(id, "best", mode),
      id === "breakout" && mode === "stages"
        ? (v) => count(v) && v <= brickStages.length
        : id === "match3" && mode === "stages"
          ? (v) => count(v) && v <= stages.length
          : count,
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
function validate(b: unknown, local = false): asserts b is Backup {
  if (
    !record(b) ||
    b.format !== "playisle" ||
    b.version !== 1 ||
    typeof b.createdAt !== "string" ||
    !Number.isFinite(Date.parse(b.createdAt)) ||
    !record(b.data)
  )
    throw Error("请选择小玩岛导出的 JSON 备份，当前仅支持格式版本 1。");
  for (const [k, v] of Object.entries(b.data)) {
    if (checks.get(k)?.(v, b.data)) continue;
    const slot = slots.find((s) => s.slot === k);
    if (slot && local) {
      const { game, mode } = slot;
      throw Error(
        `本机「${[game.title, modeName(game.id, mode)].filter(Boolean).join(" · ")}」的进度异常。请先检查该局，确认可放弃后在游戏中重新开局，再重试。其他存档未更改。`,
      );
    }
    throw Error("文件含有无法识别或损坏的存档，请检查文件和版本。");
  }
}
export function parseBackup(text: string) {
  let b: unknown;
  try {
    b = JSON.parse(text);
  } catch {
    throw Error("文件不是有效的 JSON，未更改任何进度。");
  }
  validate(b);
  if (!Object.keys(b.data).length) throw Error("备份为空，没有可恢复的记录。");
  return b;
}
export function snapshot(storage: Storage): Backup {
  const data: Data = {};
  for (const k of checks.keys()) {
    const raw = storage.getItem(prefix + k);
    if (raw !== null) data[k] = JSON.parse(raw);
  }
  const b: Backup = {
    format: "playisle",
    version: 1,
    createdAt: new Date().toISOString(),
    data,
  };
  validate(b, true);
  return b;
}
function replace(storage: Storage, data: Data) {
  for (const k of checks.keys())
    if (!Object.hasOwn(data, k)) storage.removeItem(prefix + k);
  for (const [k, v] of Object.entries(data))
    storage.setItem(prefix + k, JSON.stringify(v));
}
// The previous snapshot is not part of the export. Save it before replacing any game.
export function restore(storage: Storage, incoming: Backup, expected: Backup) {
  validate(incoming);
  const before = snapshot(storage);
  if (JSON.stringify(before.data) !== JSON.stringify(expected.data))
    throw Error("预览后本机存档发生变化，请重新选择备份。");
  const previous = storage.getItem(undoKey);
  const revision = storage.getItem(revisionKey);
  // Save the undo point before touching any existing game key.
  storage.setItem(undoKey, JSON.stringify(before));
  try {
    storage.setItem(revisionKey, String(Number(revision) + 1));
    replace(storage, incoming.data);
  } catch {
    storage.removeItem(undoKey);
    if (revision === null) storage.removeItem(revisionKey);
    else storage.setItem(revisionKey, revision);
    replace(storage, before.data);
    if (previous !== null) storage.setItem(undoKey, previous);
    throw Error("写入失败，已恢复原存档。请检查可用空间。");
  }
}
export function previousBackup(storage: Storage) {
  const raw = storage.getItem(undoKey);
  if (!raw) return null;
  const b: unknown = JSON.parse(raw);
  validate(b);
  return b;
}
