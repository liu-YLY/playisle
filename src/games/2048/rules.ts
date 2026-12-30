export type Direction = "Left" | "Right" | "Up" | "Down";
export function slide(board: number[], dir: Direction) {
  const cells = Array(16).fill(0) as number[],
    merged: number[] = [],
    origins: number[] = [];
  let gain = 0;
  for (let i = 0; i < 4; i++) {
    const line = [0, 1, 2, 3].map((k) => {
      const j = dir === "Right" || dir === "Down" ? 3 - k : k;
      return dir === "Left" || dir === "Right" ? 4 * i + j : 4 * j + i;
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
  return cells.every(
    (v, i) =>
      v !== 0 && (i % 4 === 3 || v !== cells[i + 1]) && v !== cells[i + 4],
  );
}
