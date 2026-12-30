export const modes = {
  classic: { size: 9, total: 10, title: "初级" },
  expert: { size: 24, total: 99, title: "高级" },
  medium: { size: 16, total: 40, title: "中级" },
};
export type Mode = keyof typeof modes | "custom";
export type FieldSpec = { size: number; total: number };
export function validSpec(size: number, total: number) {
  return (
    Number.isInteger(size) &&
    size >= 6 &&
    size <= 24 &&
    Number.isInteger(total) &&
    total >= 1 &&
    total <= Math.floor((size * size) / 2)
  );
}
export type Minefield = {
  custom?: FieldSpec;
  mines: number[];
  open: boolean[];
  flags: boolean[];
  ms: number;
};
export function fresh(size: number): Minefield {
  return {
    mines: [],
    open: Array(size * size).fill(false),
    flags: Array(size * size).fill(false),
    ms: 0,
  };
}
function around(i: number, size: number) {
  const cells: number[] = [];
  for (let y = -1; y <= 1; y++)
    for (let x = -1; x <= 1; x++) {
      const j = i + x + y * size;
      if (
        j !== i &&
        (i % size) + x >= 0 &&
        (i % size) + x < size &&
        j >= 0 &&
        j < size * size
      )
        cells.push(j);
    }
  return cells;
}
export function adjacent(i: number, size: number, mines: number[]) {
  return around(i, size).filter((n) => mines.includes(n)).length;
}
export function chord(s: Minefield, i: number, size: number) {
  if (!s.open[i]) return [];
  const near = around(i, size);
  const n = adjacent(i, size, s.mines);
  if (!n || near.filter((j) => s.flags[j]).length !== n) return [];
  return near.filter((j) => !s.flags[j] && !s.open[j]);
}
export function reveal(s: Minefield, i: number, mode: Mode) {
  if (s.flags[i] || s.open[i]) return "ignored";
  const { size, total } = mode === "custom" ? s.custom! : modes[mode];
  if (!s.mines.length) {
    const free = s.open.flatMap((_, n) => (n === i ? [] : [n]));
    while (s.mines.length < total)
      s.mines.push(free.splice(Math.floor(Math.random() * free.length), 1)[0]);
  }
  if (s.mines.includes(i)) return "loss";
  const pending = [i];
  for (const n of pending) {
    if (s.flags[n] || s.open[n]) continue;
    s.open[n] = true;
    if (!adjacent(n, size, s.mines)) pending.push(...around(n, size));
  }
  return s.open.filter(Boolean).length === size * size - total
    ? "win"
    : "playing";
}
