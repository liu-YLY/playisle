import levels from "./levels.json" with { type: "json" };
export { levels };
export function initial(level: number) {
  const map = levels[level].join("");
  return {
    map,
    size: levels[level].length,
    player: map.indexOf("@"),
    boxes: [...map].flatMap((c, i) => (c === "$" ? [i] : [])),
    pushes: 0,
  };
}
type Board = ReturnType<typeof initial>;
export function move(board: Board, dir: string) {
  const delta = [-1, 1, -board.size, board.size]["LRUD".indexOf(dir)];
  if (!delta) return false;
  const pos = board.player + delta;
  if (board.map[pos] === "#") return false;
  const i = board.boxes.indexOf(pos);
  if (i !== -1) {
    const next = pos + delta;
    if (board.map[next] === "#" || board.boxes.includes(next)) return false;
    board.boxes[i] = next;
    board.pushes++;
  }
  board.player = pos;
  return true;
}
export const won = (board: Board) =>
  board.boxes.every((p) => board.map[p] === ".");
export function replay(level: number, path: string) {
  const board = initial(level);
  for (const d of path) if (won(board) || !move(board, d)) return null;
  return board;
}

export function trapped(board: Board, p: number) {
  const { map, size } = board;
  return (
    map[p] !== "." &&
    (map[p - 1] === "#" || map[p + 1] === "#") &&
    (map[p - size] === "#" || map[p + size] === "#")
  );
}

// Keep the walking route up to, but not including, the last push.
export function beforePush(level: number, path: string) {
  const b = initial(level);
  let last = 0;
  for (let i = 0; i < path.length; i++) {
    const pushes = b.pushes;
    move(b, path[i]);
    if (b.pushes !== pushes) last = i;
  }
  return path.slice(0, last);
}
