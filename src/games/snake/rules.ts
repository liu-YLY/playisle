export const size = 20;
export const directions = { Left: -1, Up: -size, Down: size, Right: 1 };
export type Dir = keyof typeof directions;
export type Snake = { body: number[]; food: number; dir: Dir };
export function fresh(): Snake {
  return { body: [208, 207, 206, 205], dir: "Right", food: 213 };
}
export function speed(length: number) {
  return Math.max(84, 200 - 16 * Math.floor((length - 4) / 5));
}
export function nextTurn(dir: Dir, queued: Dir | undefined, next: Dir) {
  if (queued || Math.abs(directions[dir]) === Math.abs(directions[next]))
    return queued;
  return next;
}
export function advance(s: Snake, dir: Dir) {
  const head = s.body[0],
    to = head + directions[dir];
  if (to < 0 || to >= size * size || Math.abs((to % size) - (head % size)) > 1)
    return "loss";
  const eating = to === s.food;
  // The tail vacates its cell during a normal move.
  if (s.body.slice(0, eating ? s.body.length : -1).includes(to)) return "loss";
  s.dir = dir;
  s.body.unshift(to);
  if (!eating) {
    s.body.pop();
    return "move";
  }
  if (s.body.length === size * size) {
    s.food = -1;
    return "win";
  }
  const occupied = new Set(s.body);
  let offset = Math.floor(Math.random() * (size * size - occupied.size));
  for (let i = 0; i < size * size; i++)
    if (!occupied.has(i) && offset-- === 0) {
      s.food = i;
      break;
    }
  return "eat";
}

export function connected(body: number[], dir: string) {
  return (
    Object.hasOwn(directions, dir) &&
    body[0] - body[1] === directions[dir as Dir] &&
    body.every((cell, i) => {
      if (!i) return true;
      const previous = body[i - 1];
      return (
        Math.abs(cell - previous) === size ||
        (Math.abs(cell - previous) === 1 &&
          Math.floor(cell / size) === Math.floor(previous / size))
      );
    })
  );
}
