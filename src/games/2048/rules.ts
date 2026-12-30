export type Direction = "Left" | "Right" | "Up" | "Down";
export const boardSize = (mode: string) =>
  mode === "large" ? 5 : mode === "giant" ? 6 : 4;
export const moveLimit = 50;
export function slide(board: number[], dir: Direction) {
  const side = Math.sqrt(board.length);
  const cells = Array(board.length).fill(0) as number[],
    merged: number[] = [],
    origins: number[] = [];
  let gain = 0;
  for (let i = 0; i < side; i++) {
    const line = Array.from({ length: side }, (_, k) => {
      const j = dir === "Right" || dir === "Down" ? side - 1 - k : k;
      return dir === "Left" || dir === "Right" ? side * i + j : side * j + i;
    });
    const source = line.filter((n) => board[n]);
    const vals = source.map((n) => board[n]);
    for (let k = 0, j = 0; k < vals.length; k++, j++) {
      origins[line[j]] = source[k];
      let v = vals[k];
      if (v === vals[k + 1]) {
        v *= 2;
        gain += v;
        k++;
        merged.push(line[j]);
      }
      cells[line[j]] = v;
    }
  }
  return {
    cells,
    gain,
    merged,
    origins,
    changed: cells.some((v, i) => v !== board[i]),
  };
}
export function spawn(cells: number[]) {
  const free = cells.flatMap((v, i) => (v ? [] : [i]));
  const n = free[Math.floor(Math.random() * free.length)];
  cells[n] = Math.random() < 0.9 ? 2 : 4;
  return n;
}
export function stuck(cells: number[]) {
  const side = Math.sqrt(cells.length);
  return cells.every(
    (v, i) =>
      v !== 0 &&
      (i % side === side - 1 || v !== cells[i + 1]) &&
      v !== cells[i + side],
  );
}
