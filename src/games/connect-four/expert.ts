// Each column uses six bits from the bottom up, followed by a carry bit.
const columns = Array.from({ length: 7 }, (_, col) => 63n << BigInt(7 * col));
const boardMask = columns.reduce((mask, col) => mask | col, 0n);
const bottom = columns.reduce((mask, col) => mask | (col & -col), 0n);
const oddRows = bottom | (bottom << 2n) | (bottom << 4n);
const evenRows = boardMask ^ oddRows;
const columnOrder = [3, 2, 4, 1, 5, 0, 6];
const shifts = [6n, 7n, 8n];
const nodeBudget = 120_000;
const winScore = 10_000;

// Includes empty winning squares above the current landing row.
function winningSquares(stones: bigint, occupied: bigint) {
  let wins = (stones << 1n) & (stones << 2n) & (stones << 3n);
  for (const shift of shifts) {
    const pair = (stones << shift) & (stones << (2n * shift));
    wins |= pair & ((stones << (3n * shift)) | (stones >> shift));
    wins |=
      (pair >> (3n * shift)) & ((stones << shift) | (stones >> (3n * shift)));
  }
  return wins & (boardMask ^ occupied);
}

function onlyOne(bits: bigint) {
  return bits !== 0n && (bits & (bits - 1n)) === 0n;
}

function safeDrops(drops: bigint, opponentWins: bigint) {
  const blocks = drops & opponentWins;
  if (blocks) {
    if (!onlyOne(blocks)) return 0n;
    drops = blocks;
  }
  // A drop directly below an opponent win would make that square playable.
  return drops & ~(opponentWins >> 1n);
}

function count(bits: bigint) {
  let total = 0;
  for (; bits; bits &= bits - 1n) total++;
  return total;
}

type Entry = {
  col: number;
  depth: number;
  score: number;
  bound: "lower" | "upper" | "exact";
};

// The caller uses 2 for the computer, regardless of whether it moves first.
export function chooseExpert(cells: number[]) {
  let occupied = 0n;
  let stones = 0n;
  let empty = 42;
  for (let col = 0; col < 7; col++) {
    let square = 1n << BigInt(7 * col);
    for (let at = 35 + col; at >= 0 && cells[at]; at -= 7) {
      occupied |= square;
      if (cells[at] === 2) stones |= square;
      square <<= 1n;
      empty--;
    }
  }

  const drops = (occupied + bottom) & boardMask;
  const wins = drops & winningSquares(stones, occupied);
  const safe = safeDrops(drops, winningSquares(occupied ^ stones, occupied));
  const playable = wins || safe || drops;
  let best = columnOrder.find((col) => (columns[col] & playable) !== 0n) ?? -1;
  if (wins || !safe || onlyOne(safe)) return best;

  const table = new Map<bigint, Entry>();
  let nodes = 0;
  function search(
    side: bigint,
    mask: bigint,
    left: number,
    depth: number,
    alpha: number,
    beta: number,
  ): number | undefined {
    if (++nodes > nodeBudget) return;
    // In each column, the sum encodes its height and the side's stones.
    const key = side + mask;
    const cached = table.get(key);
    if (
      cached &&
      cached.depth >= depth &&
      (cached.bound === "exact" ||
        (cached.bound === "lower" && cached.score >= beta) ||
        (cached.bound === "upper" && cached.score <= alpha))
    )
      return cached.score;

    const legal = (mask + bottom) & boardMask;
    if (!legal) return 0;
    const ownWins = winningSquares(side, mask);
    if (legal & ownWins) return winScore + left - 1;
    const other = mask ^ side;
    const otherWins = winningSquares(other, mask);
    const moves = safeDrops(legal, otherWins);
    if (!moves) return -winScore - left + 2;
    // Follow forced blocks beyond the horizon before applying the heuristic.
    if (depth === 0 && !onlyOne(moves)) {
      const preferred = left % 2 === 0 ? oddRows : evenRows;
      return (
        18 * (count(ownWins) - count(otherWins)) +
        8 *
          (count(ownWins & preferred) -
            count(otherWins & (boardMask ^ preferred))) +
        3 * (count(side & columns[3]) - count(other & columns[3]))
      );
    }

    const initialAlpha = alpha;
    let bestScore = -Infinity;
    let bestCol = -1;
    for (let index = -1; index < columnOrder.length; index++) {
      const col = index === -1 ? cached?.col : columnOrder[index];
      if (col === undefined || (index >= 0 && col === cached?.col)) continue;
      const drop = moves & columns[col];
      if (!drop) continue;
      const next = search(
        other,
        mask | drop,
        left - 1,
        Math.max(0, depth - 1),
        -beta,
        -alpha,
      );
      if (next === undefined) return;
      const score = -next;
      if (score > bestScore) {
        bestScore = score;
        bestCol = col;
      }
      alpha = Math.max(alpha, score);
      if (alpha >= beta) break;
    }
    const bound =
      bestScore <= initialAlpha
        ? "upper"
        : bestScore >= beta
          ? "lower"
          : "exact";
    table.set(key, { col: bestCol, depth, score: bestScore, bound });
    return bestScore;
  }

  for (let depth = 1; depth <= empty; depth++) {
    const score = search(stones, occupied, empty, depth, -Infinity, Infinity);
    if (score === undefined) break;
    best = table.get(stones + occupied)!.col;
    // A forced extension can show a win before shorter wins are within reach.
    if (
      score <= -winScore ||
      (score >= winScore && winScore + empty - score <= depth)
    )
      break;
  }
  return best;
}
