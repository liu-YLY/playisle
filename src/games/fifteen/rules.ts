export const boardSize = (mode: string) =>
  mode === "small" ? 3 : mode === "large" ? 5 : 4;
export const solved = (side = 4) =>
  Array.from({ length: side * side }, (_, i) => (i + 1) % (side * side));
export const complete = (a: number[]) =>
  a.every((v, i) => v === (i + 1) % a.length);
export function shift(a: number[], from: number) {
  const gap = a.indexOf(0);
  const side = Math.sqrt(a.length);
  if (from === gap) return false;
  const row = Math.floor(from / side) === Math.floor(gap / side);
  if (!row && from % side !== gap % side) return false;
  const step = Math.sign(from - gap) * (row ? 1 : side);
  for (let i = gap; i !== from; i += step) a[i] = a[i + step];
  a[from] = 0;
  return true;
}
export function shuffle(side = 4) {
  const a = solved(side);
  let prev = -1;
  for (let i = 0; i < 180; i++) {
    const gap = a.indexOf(0);
    const choices = [gap - 1, gap + 1, gap - side, gap + side].filter(
      (n) =>
        n >= 0 &&
        n < a.length &&
        n !== prev &&
        Math.abs((n % side) - (gap % side)) <= 1,
    );
    shift(a, choices[Math.floor(Math.random() * choices.length)]);
    prev = gap;
  }
  if (complete(a)) shift(a, a.length - 2);
  return a;
}

// Only even widths flip inversion parity on a vertical slide.
export function solvable(tiles: number[]) {
  const side = Math.sqrt(tiles.length);
  let parity = side % 2 ? 0 : Math.floor(tiles.indexOf(0) / side);
  for (let i = 0; i < tiles.length; i++)
    for (let j = 0; j < i; j++) if (tiles[i] && tiles[j] > tiles[i]) parity++;
  return parity % 2 === (side - 1) % 2;
}
