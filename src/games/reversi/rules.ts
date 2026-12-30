// Black is +1, white is -1. A turn of zero marks a finished game.
export type Move = { at: number; flips: number[] };
export type Position = {
  board: number[];
  turn: number;
  options: Move[];
  passed: boolean;
};
export const corners = [0, 7, 56, 63];
const rays = Array.from({ length: 64 }, (_, i) => {
  const paths: number[][] = [];
  for (const dy of [-1, 0, 1])
    for (const dx of [-1, 0, 1]) {
      if (!dx && !dy) continue;
      const path: number[] = [];
      for (
        let x = (i % 8) + dx, y = Math.floor(i / 8) + dy;
        x >= 0 && x < 8 && y >= 0 && y < 8;
        x += dx, y += dy
      )
        path.push(y * 8 + x);
      if (path.length >= 2) paths.push(path);
    }
  return paths;
});
const adjacent = Array.from({ length: 64 }, (_, at) => {
  const cells: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const x = (at % 8) + dx,
        y = Math.floor(at / 8) + dy;
      if (x >= 0 && x < 8 && y >= 0 && y < 8) cells.push(y * 8 + x);
    }
  return cells;
});
export function legal(board: number[], side: number) {
  const moves: Move[] = [];
  for (let at = 0; at < 64; at++) {
    if (board[at]) continue;
    // 合法点必须与对方棋子相邻；先做 8 邻域剪枝，再沿 8 个方向找翻转
    let near = false;
    for (const n of adjacent[at])
      if (board[n] === -side) {
        near = true;
        break;
      }
    if (!near) continue;
    let flips: number[] | undefined;
    for (const path of rays[at]) {
      if (board[path[0]] !== -side) continue;
      let n = 1;
      while (n < path.length && board[path[n]] === -side) n++;
      if (n < path.length && board[path[n]] === side) {
        if (!flips) flips = [];
        for (let i = 0; i < n; i++) flips.push(path[i]);
      }
    }
    if (flips) moves.push({ at, flips });
  }
  return moves;
}
// Count legal squares without building move/flip lists (hot path for evaluation).
export function legalCount(board: number[], side: number) {
  let count = 0;
  for (let at = 0; at < 64; at++) {
    if (board[at]) continue;
    let near = false;
    for (const n of adjacent[at])
      if (board[n] === -side) {
        near = true;
        break;
      }
    if (!near) continue;
    for (const path of rays[at]) {
      if (board[path[0]] !== -side) continue;
      let n = 1;
      while (n < path.length && board[path[n]] === -side) n++;
      if (n < path.length && board[path[n]] === side) {
        count++;
        break;
      }
    }
  }
  return count;
}
export function position(board: number[], side: number): Position {
  const options = legal(board, side);
  if (options.length) return { board, turn: side, options, passed: false };
  const other = legal(board, -side);
  return {
    board,
    turn: other.length ? -side : 0,
    options: other,
    passed: !!other.length,
  };
}
export function initial() {
  const board = Array<number>(64).fill(0);
  board[27] = board[36] = -1;
  board[28] = board[35] = 1;
  return position(board, 1);
}
export function play(state: Position, move: Move) {
  const board = state.board.slice();
  board[move.at] = state.turn;
  for (const i of move.flips) board[i] = state.turn;
  return position(board, -state.turn);
}
// Replay reconstructs forced passes; move parity alone cannot determine whose turn it is.
export function replay(moves: number[]) {
  let state = initial();
  const history = [state];
  for (const at of moves) {
    const action = state.options.find((m) => m.at === at);
    if (!action) return null;
    state = play(state, action);
    history.push(state);
  }
  return history;
}
export function validRun(moves: unknown) {
  if (!Array.isArray(moves) || !moves.length || moves.length > 60) return false;
  return !!replay(moves)?.at(-1)?.turn;
}
export function undoIndex(history: Position[], local: boolean, second = false) {
  let i = history.length - 2;
  while (i >= 0 && !local && history[i].turn !== (second ? -1 : 1)) i--;
  return i < 0 ? history.length - 1 : i;
}
export function counts(board: number[]) {
  let black = 0,
    white = 0;
  for (const n of board) {
    if (n === 1) black++;
    else if (n === -1) white++;
  }
  return { black, white };
}

export function analysis(state: Position) {
  const owned = (side: number) =>
    corners.filter((i) => state.board[i] === side).length;
  const offered = state.options.filter((m) => corners.includes(m.at));
  const risky = state.options
    .filter((move) => {
      const next = play(state, move);
      return (
        next.turn === -state.turn &&
        next.options.some((reply) => corners.includes(reply.at))
      );
    })
    .map((move) => notation(move.at));
  const free = state.board.filter((v) => !v).length;
  const blackMoves = legal(state.board, 1).length,
    whiteMoves = legal(state.board, -1).length;
  return {
    risky,
    free,
    blackMoves,
    whiteMoves,
    blackCorners: owned(1),
    whiteCorners: owned(-1),
    offered: offered.map((m) => notation(m.at)),
  };
}
export function notation(at: number) {
  return String.fromCharCode(65 + (at % 8)) + (1 + Math.floor(at / 8));
}
