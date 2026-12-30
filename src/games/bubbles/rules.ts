export type Run = {
  grid: number[];
  offset: number;
  current: number;
  next: number;
  score: number;
  shots: number;
  combo: number;
};
export const origin = { x: 160, y: 405 },
  limit = 352;
export const row = (i: number) => Math.floor(i / 10);
const odd = (r: Run, i: number) => (row(i) + r.offset) % 2;
const valid = (r: Run, i: number) => i >= 0 && i % 10 < 10 - odd(r, i);
export function center(r: Run, i: number) {
  return { x: 16 + 32 * (i % 10) + 16 * odd(r, i), y: 16 + 28 * row(i) };
}
function neighbors(r: Run, i: number) {
  const shift = odd(r, i) ? 1 : -1;
  return [i - 1, i + 1, i - 10, i - 10 + shift, i + 10, i + 10 + shift].filter(
    (j) => valid(r, j) && Math.abs((j % 10) - (i % 10)) <= 1,
  );
}
function flood(r: Run, start: number[], color?: number) {
  const seen = new Set(start);
  for (const i of seen)
    for (const j of neighbors(r, i))
      if (r.grid[j] && (!color || r.grid[j] === color)) seen.add(j);
  return seen;
}
const pick = (colors: number[]) =>
  colors[Math.floor(Math.random() * colors.length)];
export const targets: Record<
  string,
  { score: number; shots: number; colors: number; rows: number; next?: string }
> = {
  lagoon: { score: 300, shots: 18, colors: 3, rows: 4, next: "coral" },
  coral: { score: 600, shots: 20, colors: 4, rows: 5, next: "abyss" },
  abyss: { score: 900, shots: 22, colors: 5, rows: 6 },
};
export const blast = (r: Run, mode: string, next = false) =>
  !!targets[mode] && (r.shots + (next ? 2 : 1)) % 5 === 0;
export function fresh(mode = "classic"): Run {
  const stage = targets[mode];
  const r = {
    grid: Array((stage?.rows ?? 5) * 10).fill(0),
    offset: 0,
    current: 1,
    next: 2,
    score: 0,
    shots: 0,
    combo: 0,
  };
  for (let i = 0; i < r.grid.length; i++)
    if (valid(r, i))
      r.grid[i] = stage
        ? 1 + ((Math.floor((i % 10) / 2) + row(i)) % stage.colors)
        : pick([1, 2, 3, 4, 5]);
  r.current = r.grid[r.grid.length - 6];
  r.next = r.grid[r.grid.length - 3];
  return r;
}
export function trace(r: Run, angle: number) {
  let { x, y } = origin,
    dx = 3 * Math.sin(angle);
  const dy = 3 * Math.cos(angle),
    path = [origin];
  const filled = r.grid.flatMap((c, i) => (c ? [{ ...center(r, i), i }] : []));
  const distance = (p: typeof origin) => (p.x - x) ** 2 + (p.y - y) ** 2;
  while (y > 16) {
    x += dx;
    y = Math.max(16, y - dy);
    if (x < 16 || x > 304) {
      x = x < 16 ? 32 - x : 608 - x;
      dx = -dx;
    }
    path.push({ x, y });
    const hits = filled.filter((p) => distance(p) <= 30 ** 2);
    if (!hits.length && y > 16) continue;
    const candidates = hits.flatMap((p) => neighbors(r, p.i));
    if (y === 16)
      for (let i = 0; i < 10; i++) if (valid(r, i)) candidates.push(i);
    const free = candidates.filter((i) => !r.grid[i]);
    if (free.length)
      return {
        path,
        spot: free.sort(
          (a, b) => distance(center(r, a)) - distance(center(r, b)),
        )[0],
      };
  }
  throw Error("No open landing cell");
}
export function settle(r: Run, spot: number, mode = "classic") {
  while (r.grid.length <= spot) r.grid.push(...Array(10).fill(0));
  r.grid[spot] = r.current;
  const stage = targets[mode],
    special = blast(r, mode);
  const group = special
    ? new Set([spot, ...neighbors(r, spot).filter((n) => r.grid[n])])
    : flood(r, [spot], r.current);
  r.shots++;
  if (special || group.size >= 3) {
    r.combo++;
    for (const i of group) r.grid[i] = 0;
    const anchored = flood(
      r,
      r.grid.slice(0, 10).flatMap((c, i) => (c ? [i] : [])),
    );
    r.score += group.size * 10 * r.combo;
    r.grid.forEach((c, i) => {
      if (c && !anchored.has(i)) {
        r.grid[i] = 0;
        r.score += 20;
      }
    });
  } else r.combo = 0;
  const colors = [...new Set(r.grid.filter(Boolean))];
  if (!colors.length || (stage && r.score >= stage.score)) return "win";
  if (stage && r.shots >= stage.shots) return "loss";
  while (!r.grid.slice(-10).some(Boolean)) r.grid.length -= 10;
  // A stage uses the shot number for its color sequence, including after reload.
  const color = (slot: number) =>
    stage
      ? colors[(r.shots * 7 + slot * 3 + Math.floor(slot / 2)) % colors.length]
      : pick(colors);
  if (r.shots % 6 === 0) {
    r.offset = 1 - r.offset;
    r.grid.unshift(
      ...Array.from({ length: 10 }, (_, i) => (valid(r, i) ? color(i) : 0)),
    );
  }
  if (r.grid.length > 120) return "loss";
  r.current = colors.includes(r.next) ? r.next : color(10);
  r.next = color(11);
  return "play";
}
export function validBoard(grid: number[], offset: number) {
  const r = { grid, offset } as Run;
  const occupied = grid.flatMap((v, i) => (v ? [i] : []));
  return (
    occupied.length > 0 &&
    occupied.every((i) => valid(r, i)) &&
    flood(
      r,
      occupied.filter((i) => i < 10),
    ).size === occupied.length
  );
}
