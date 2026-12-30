export const modes = {
  classic: { size: 9, total: 10, title: "初级" },
  medium: { size: 16, total: 40, title: "中级" },
};
export type Mode = keyof typeof modes;
export type Minefield = {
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
export function reveal(s: Minefield, i: number, mode: Mode) {
  if (s.flags[i] || s.open[i]) return "ignored";
  const { size, total } = modes[mode];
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
