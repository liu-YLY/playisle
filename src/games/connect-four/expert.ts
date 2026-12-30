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
const upperBound = 1;
const lowerBound = 2;
const exact = 3;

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
  bound: number;
};

// Two entries per bucket retain deeper searches in 6 MiB of fixed storage.
function boundedTable() {
  const bucketBits = 19;
  const size = 1 << bucketBits;
  const keys = new Float64Array(size);
  const scores = new Int16Array(size);
  const depths = new Uint8Array(size);
  const moves = new Uint8Array(size);

  function bucket(key: number) {
    // A 49-bit key fits exactly in a Number. Mix both halves before indexing.
    const mixed = Math.imul(key ^ (key / 0x100000000), 0x9e3779b1);
    return (mixed >>> (32 - bucketBits)) & ~1;
  }

  return {
    get(key: bigint): Entry | undefined {
      const value = Number(key);
      let slot = bucket(value);
      if (keys[slot] !== value) slot++;
      const move = moves[slot];
      if (!move || keys[slot] !== value) return;
      return {
        col: move >> 2,
        depth: depths[slot],
        score: scores[slot],
        bound: move & 3,
      };
    },
    set(key: bigint, entry: Entry) {
      const value = Number(key);
      let slot = bucket(value);
      if (moves[slot] && keys[slot] !== value) {
        const neighbor = slot + 1;
        if (
          !moves[neighbor] ||
          keys[neighbor] === value ||
          depths[neighbor] < depths[slot]
        )
          slot = neighbor;
        if (keys[slot] !== value && depths[slot] > entry.depth) return;
      }
      keys[slot] = value;
      scores[slot] = entry.score;
      depths[slot] = entry.depth;
      moves[slot] = (entry.col << 2) | entry.bound;
    },
  };
}

// The caller uses 2 for the computer, regardless of whether it moves first.
export function chooseExpert(cells: number[], budgetMs?: number) {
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

  const master = budgetMs !== undefined;
  if (master && empty === 42) return columnOrder[0];
  // When the starting board is symmetric, searching one of each pair suffices.
  const rootColumns =
    master && cells.every((cell, at) => cell === cells[at + 6 - 2 * (at % 7)])
      ? columns[0] | columns[1] | columns[2] | columns[3]
      : boardMask;
  const drops = (occupied + bottom) & boardMask;
  const wins = drops & winningSquares(stones, occupied);
  const safe =
    safeDrops(drops, winningSquares(occupied ^ stones, occupied)) & rootColumns;
  const playable = wins || safe || drops;
  let best = columnOrder.find((col) => (columns[col] & playable) !== 0n) ?? -1;
  if (wins || !safe || onlyOne(safe)) return best;

  const deadline =
    budgetMs === undefined ? Infinity : performance.now() + budgetMs;
  const table = master ? boundedTable() : new Map<bigint, Entry>();
  let nodes = 0;
  function search(
    side: bigint,
    mask: bigint,
    left: number,
    depth: number,
    alpha: number,
    beta: number,
  ): number | undefined {
    nodes++;
    if (
      master
        ? (nodes & 1023) === 0 && performance.now() >= deadline
        : nodes > nodeBudget
    )
      return;
    // In each column, the sum encodes its height and the side's stones.
    const key = side + mask;
    const cached = table.get(key);
    if (
      cached &&
      cached.depth >= depth &&
      (cached.bound === exact ||
        (cached.bound === lowerBound && cached.score >= beta) ||
        (cached.bound === upperBound && cached.score <= alpha))
    )
      return cached.score;

    const legal = (mask + bottom) & boardMask;
    if (!legal) return 0;
    const ownWins = winningSquares(side, mask);
    if (legal & ownWins) return winScore + left - 1;
    const other = mask ^ side;
    const otherWins = winningSquares(other, mask);
    const moves =
      safeDrops(legal, otherWins) & (left === empty ? rootColumns : boardMask);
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
      const nextDepth = Math.max(0, depth - 1);
      // Once an ordered move sets alpha, test whether the others can beat it.
      const probe = master && bestCol >= 0 && alpha + 1 < beta;
      let next = search(
        other,
        mask | drop,
        left - 1,
        nextDepth,
        probe ? -alpha - 1 : -beta,
        -alpha,
      );
      if (probe && next !== undefined && -next > alpha && -next < beta)
        next = search(other, mask | drop, left - 1, nextDepth, -beta, -alpha);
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
        ? upperBound
        : bestScore >= beta
          ? lowerBound
          : exact;
    table.set(key, { col: bestCol, depth, score: bestScore, bound });
    return bestScore;
  }

  for (let depth = 1; depth <= empty; depth++) {
    if (master && performance.now() >= deadline) break;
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
