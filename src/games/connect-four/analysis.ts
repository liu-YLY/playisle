import { landing, search, winner } from "./rules.ts";

export type ConnectFourReason =
  "win" | "block" | "fork" | "threat" | "shape" | "loss" | "draw";

export type ConnectFourCandidate = {
  p: number;
  score: number;
  reason: ConnectFourReason;
};

const searchPlies = 6;

function winningDrops(board: number[], player: number) {
  let wins = 0;
  for (let col = 0; col < 7; col++) {
    const at = landing(board, col);
    if (at < 0) continue;
    board[at] = player;
    if (winner(board)) wins++;
    board[at] = 0;
  }
  return wins;
}

function explain(
  board: number[],
  player: number,
  wasThreatened: boolean,
): ConnectFourReason {
  if (winner(board)) return "win";
  if (!board.includes(0)) return "draw";
  if (winningDrops(board, 3 - player)) return "loss";
  if (wasThreatened) return "block";
  const wins = winningDrops(board, player);
  if (wins > 1) return "fork";
  if (wins) return "threat";
  return "shape";
}

// Search the legal drops independently under the same horizon.
export function analyze(
  cells: number[],
  player: number,
): ConnectFourCandidate[] {
  const board = cells.slice();
  if (winner(board)) return [];
  const wasThreatened = winningDrops(board, 3 - player) > 0;
  const ranked: ConnectFourCandidate[] = [];
  for (let col = 0; col < 7; col++) {
    const at = landing(board, col);
    if (at < 0) continue;
    board[at] = player;
    const { score } = search(board, searchPlies - 1, player === 1);
    ranked.push({
      p: col,
      score: player === 2 ? score : 0 - score,
      reason: explain(board, player, wasThreatened),
    });
    board[at] = 0;
  }
  return ranked
    .sort(
      (a, b) =>
        b.score - a.score || Math.abs(a.p - 3) - Math.abs(b.p - 3) || a.p - b.p,
    )
    .slice(0, 5);
}
