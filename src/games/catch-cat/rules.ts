export type CatState = { cat: number; walls: number[]; steps: number };
export function neighbors(p: number) {
  const x = p % 11,
    y = Math.floor(p / 11),
    left = x - 1 + (y % 2);
  return [
    [x - 1, y],
    [left, y - 1],
    [left + 1, y - 1],
    [x + 1, y],
    [left + 1, y + 1],
    [left, y + 1],
  ]
    .filter(([a, b]) => a >= 0 && a < 11 && b >= 0 && b < 11)
    .map(([a, b]) => a + b * 11);
}
export const edge = (n: number) =>
  n < 11 || n >= 110 || n % 11 === 0 || n % 11 === 10;
// Multi-source BFS from exits. Break shortest-path ties by the number of escape routes.
export function escapeStep(cat: number, walls: number[]) {
  const queue: number[] = [],
    dist = Array(121).fill(Infinity),
    ways = Array(121).fill(0),
    blocked = new Set(walls);
  for (let n = 0; n < 121; n++)
    if (edge(n) && !blocked.has(n)) {
      queue.push(n);
      dist[n] = 0;
      ways[n] = 1;
    }
  for (const n of queue) {
    for (const v of neighbors(n)) {
      if (blocked.has(v)) continue;
      if (dist[v] === Infinity) {
        queue.push(v);
        dist[v] = dist[n] + 1;
      }
      if (dist[v] === dist[n] + 1) ways[v] += ways[n];
    }
  }
  return neighbors(cat)
    .filter((n) => dist[n] === dist[cat] - 1 && ways[n] > 0)
    .sort((a, b) => ways[b] - ways[a])[0];
}
type Opening = { cat: number; walls: number[]; limit: number };
type Challenge = Opening & { next?: string; previous: Opening };

export const challenges: Partial<Record<string, Challenge>> = {
  cove: {
    cat: 60,
    walls: [14, 15, 16, 35, 36, 47, 48, 77, 78],
    limit: 8,
    next: "reef",
    previous: {
      cat: 60,
      walls: [58, 48, 70, 37, 39, 51, 62, 73, 83, 81],
      limit: 2,
    },
  },
  reef: {
    cat: 61,
    walls: [31, 42, 53, 70, 81, 92],
    limit: 10,
    next: "cape",
    previous: {
      cat: 60,
      walls: [47, 69, 36, 80, 26, 27, 29, 40, 52, 74, 84, 95, 94, 93, 92],
      limit: 3,
    },
  },
  cape: {
    cat: 58,
    walls: [6, 18, 99, 111],
    limit: 14,
    previous: {
      cat: 60,
      walls: [
        46, 68, 35, 79, 25, 91, 14, 15, 17, 18, 30, 41, 53, 75, 85, 96, 106,
        105, 103, 102,
      ],
      limit: 4,
    },
  },
};

export function challengeOpening(
  mode: string,
  walls: number[],
): Opening | undefined {
  const level = challenges[mode];
  // Saves list the original walls first, followed by the player's moves.
  return level?.previous.walls.every((n, i) => walls[i] === n)
    ? level.previous
    : level;
}

export function newCat(mode = "classic"): CatState {
  const level = challenges[mode];
  if (level) return { cat: level.cat, walls: level.walls.slice(), steps: 0 };
  const total = mode === "easy" ? 18 : mode === "hard" ? 5 : 8;
  const walls: number[] = [];
  while (walls.length < total) {
    const n = Math.floor(Math.random() * 121);
    if (n !== 60 && !walls.includes(n)) walls.push(n);
  }
  return escapeStep(60, walls) === undefined
    ? newCat(mode)
    : { cat: 60, walls, steps: 0 };
}
export function trap(s: CatState, n: number, mode = "classic") {
  if (n === s.cat || s.walls.includes(n)) return;
  const walls = [...s.walls, n],
    next = escapeStep(s.cat, walls),
    limit = challengeOpening(mode, s.walls)?.limit;
  return {
    state: { walls, cat: next ?? s.cat, steps: s.steps + 1 },
    outcome:
      next === undefined
        ? "win"
        : edge(next)
          ? "loss"
          : limit !== undefined && s.steps + 1 >= limit
            ? "timeout"
            : "playing",
  };
}
