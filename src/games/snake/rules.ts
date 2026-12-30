export const size = 20;
export const directions = { Left: -1, Up: -size, Down: size, Right: 1 };
export type Dir = keyof typeof directions;
export type Snake = { body: number[]; food: number; dir: Dir };
export function fresh(): Snake {
  return { body: [208, 207, 206, 205], dir: "Right", food: 213 };
}
const islands = [105, 106, 125, 126, 145, 146, 253, 254, 273, 274, 293, 294];
const gates = [4, 5, 6, 7, 8, 11, 12, 13, 14, 15].flatMap((x) => [
  120 + x,
  260 + x,
]);
export function obstacles(mode: string) {
  return mode === "isles" ? islands : mode === "gates" ? gates : [];
}
export function speed(length: number, mode = "classic") {
  const factor = mode === "slow" ? 1.45 : mode === "fast" ? 0.67 : 1;
  return Math.round(
    factor * Math.max(84, 200 - 16 * Math.floor((length - 4) / 5)),
  );
}
export function nextTurn(dir: Dir, queued: Dir | undefined, next: Dir) {
  if (queued || Math.abs(directions[dir]) === Math.abs(directions[next]))
    return queued;
  return next;
}
function neighbor(head: number, dir: Dir, wrap: boolean) {
  const delta = directions[dir],
    to = head + delta;
  if (!wrap)
    return to < 0 ||
      to >= size * size ||
      Math.abs((to % size) - (head % size)) > 1
      ? -1
      : to;
  return Math.abs(delta) === 1
    ? head - (head % size) + ((to + size) % size)
    : (to + size * size) % (size * size);
}
export function advance(s: Snake, dir: Dir, mode = "classic") {
  const to = neighbor(s.body[0], dir, mode === "wrap"),
    walls = obstacles(mode);
  if (to < 0 || walls.includes(to)) return "loss";
  const eating = to === s.food;
  // The tail vacates its cell during a normal move.
  if (s.body.slice(0, eating ? s.body.length : -1).includes(to)) return "loss";
  s.dir = dir;
  s.body.unshift(to);
  if (!eating) {
    s.body.pop();
    return "move";
  }
  if (s.body.length === size * size - walls.length) {
    s.food = -1;
    return "win";
  }
  const occupied = new Set([...s.body, ...walls]);
  let offset = Math.floor(Math.random() * (size * size - occupied.size));
  for (let i = 0; i < size * size; i++)
    if (!occupied.has(i) && offset-- === 0) {
      s.food = i;
      break;
    }
  return "eat";
}

export function connected(body: number[], dir: string, mode = "classic") {
  const wrap = mode === "wrap";
  return (
    Object.hasOwn(directions, dir) &&
    neighbor(body[1], dir as Dir, wrap) === body[0] &&
    body.every(
      (n, i) =>
        !i ||
        (Object.keys(directions) as Dir[]).some(
          (d) => neighbor(body[i - 1], d, wrap) === n,
        ),
    )
  );
}
