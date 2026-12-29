export const solved = () => Array.from({ length: 16 }, (_, i) => (i + 1) % 16);
export const complete = (a: number[]) => a.every((v, i) => v === (i + 1) % 16);
export function shift(a: number[], from: number) {
  const gap = a.indexOf(0);
  if (from === gap) return false;
  const row = Math.floor(from / 4) === Math.floor(gap / 4);
  if (!row && from % 4 !== gap % 4) return false;
  const step = Math.sign(from - gap) * (row ? 1 : 4);
  for (let i = gap; i !== from; i += step) a[i] = a[i + step];
  a[from] = 0;
  return true;
}
export function shuffle() {
  const a = solved();
  let prev = -1;
  for (let i = 0; i < 180; i++) {
    const gap = a.indexOf(0);
    const choices = [gap - 1, gap + 1, gap - 4, gap + 4].filter(
      (n) =>
        n >= 0 && n < 16 && n !== prev && Math.abs((n % 4) - (gap % 4)) <= 1,
    );
    shift(a, choices[Math.floor(Math.random() * choices.length)]);
    prev = gap;
  }
  if (complete(a)) shift(a, 14);
  return a;
}
export function better(
  steps: number,
  ms: number,
  best: number,
  bestMs: number,
) {
  return !best || steps < best || (steps === best && ms < bestMs);
}
