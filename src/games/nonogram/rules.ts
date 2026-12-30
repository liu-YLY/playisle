import { validDateSeed } from "../../platform/daily.ts";
import puzzles from "./puzzles.json" with { type: "json" };
export const bank: Record<string, Puzzle[]> = puzzles;
export type Puzzle = { id: string; name: string; rows: string[] };
export type Run = {
  id: string;
  seed: number;
  cells: string;
  history: string[];
  ms: number;
};
// Keep the rotation independent of practice order and future additions.
const rotation = [
  "tent",
  "hat",
  "bunny",
  "plus",
  "cup",
  "castle",
  "flag",
  "boat",
  "house",
  "fish",
  "mug",
  "cake",
  "home",
  "star",
  "moth",
  "crown",
  "umbrella",
  "lock",
  "cup5",
  "mushroom",
  "camera",
  "bow",
  "balloon",
  "pear",
  "stairs",
  "lamp",
  "snail",
  "tower",
  "cat",
  "owl",
  "heart",
  "cloud",
  "crab",
  "tree",
  "apple",
  "shell",
  "arrow",
  "potion",
  "acorn",
  "moon",
  "whale",
  "ghost",
  "drop",
  "mouse",
  "cactus",
  "bell",
  "anchor",
  "train",
  "key",
  "duck",
  "rocket",
  "chair",
  "watch",
  "island",
  "diamond",
  "cherry",
  "envelope",
  "leaf",
  "pencil",
  "tulip",
];
export function dailyPuzzle(seed: number) {
  const day =
    Date.UTC(
      Math.floor(seed / 10000),
      (Math.floor(seed / 100) % 100) - 1,
      seed % 100,
    ) / 86400000;
  const id =
    rotation[((day % rotation.length) + rotation.length) % rotation.length];
  return Object.values(bank)
    .flat()
    .find((p) => p.id === id)!;
}
export function clues(line: string) {
  return line.match(/1+/g)?.map((s) => s.length) ?? [0];
}
export function lines(rows: string[]) {
  return [...rows, ...rows.map((_, i) => rows.map((row) => row[i]).join(""))];
}
export function fresh(p: Puzzle, seed: number): Run {
  return {
    id: p.id,
    seed,
    cells: "0".repeat(p.rows.length ** 2),
    history: [],
    ms: 0,
  };
}
export function solved(p: Puzzle, cells: string) {
  return cells.replaceAll("2", "0") === p.rows.join("");
}
export function stroke(run: Run, before: string) {
  if (run.cells === before) return false;
  run.history.push(before);
  if (run.history.length > 100) run.history.shift();
  return true;
}
export function validPuzzle(mode: string, id: unknown, seed: number) {
  if (mode === "daily") {
    if (!validDateSeed(seed)) return;
    const p = dailyPuzzle(seed);
    return p.id === id ? p : undefined;
  }
  return seed === 0 ? bank[mode].find((p) => p.id === id) : undefined;
}

// Try clue placements against the player's marks, without reading the solution.
export function feasible(line: string, runs: number[]): boolean {
  if (!runs[0]) return !line.includes("1");
  function place(start: number, k: number): boolean {
    if (k === runs.length) return !line.slice(start).includes("1");
    for (let a = start; a + runs[k] <= line.length; a++) {
      const end = a + runs[k];
      if (
        !line.slice(a, end).includes("2") &&
        line[end] !== "1" &&
        place(end + 1, k + 1)
      )
        return true;
      if (line[a] === "1") break;
    }
    return false;
  }
  return place(0, 0);
}
