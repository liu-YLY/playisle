// The 49-bit board fits exactly in a Number. JavaScript bitwise operations
// use two lanes, split at the edge between columns four and five.
const lowWidth = 28;
const base = 2 ** lowWidth;
const lowMask = base - 1;
const columns = Array.from({ length: 7 }, (_, col) => 63 * 2 ** (7 * col));
const boardMask = columns.reduce((mask, col) => mask + col, 0);
const bottom = columns.reduce((mask, col) => mask + col / 63, 0);
const oddRows = 21 * bottom;
const evenRows = boardMask - oddRows;
const columnOrder = [3, 2, 4, 1, 5, 0, 6];
const shifts = [6, 7, 8];
const nodeBudget = 120_000;
const winScore = 10_000;
const upperBound = 1;
const lowerBound = 2;
const exact = 3;

function high(board: number) {
  return (board / base) | 0;
}

function intersect(a: number, b: number) {
  return (a & b & lowMask) + (high(a) & high(b)) * base;
}

// Includes empty winning squares above the current landing row.
function winningSquares(stones: number, occupied: number) {
  const lo = stones & lowMask;
  const hi = high(stones);
  // The lane boundary sits between columns, so vertical triples stay in one lane.
  let lowWins = (lo << 1) & (lo << 2) & (lo << 3);
  let highWins = (hi << 1) & (hi << 2) & (hi << 3);
  for (const step of shifts) {
    // In each direction fill either end of a triple or an interior gap.
    const twice = 2 * step;
    const thrice = 3 * step;
    const forwardLo = lo << step;
    const forwardHi = (hi << step) | (lo >>> (lowWidth - step));
    const backwardLo = (lo >>> step) | (hi << (lowWidth - step));
    const backwardHi = hi >>> step;

    const beforeLo = forwardLo & (lo << twice);
    const beforeHi = forwardHi & ((hi << twice) | (lo >>> (lowWidth - twice)));
    const afterLo = backwardLo & ((lo >>> twice) | (hi << (lowWidth - twice)));
    const afterHi = backwardHi & (hi >>> twice);

    lowWins |= beforeLo & ((lo << thrice) | backwardLo);
    highWins |=
      beforeHi & ((hi << thrice) | (lo >>> (lowWidth - thrice)) | backwardHi);
    lowWins |=
      afterLo & ((lo >>> thrice) | (hi << (lowWidth - thrice)) | forwardLo);
    highWins |= afterHi & ((hi >>> thrice) | forwardHi);
  }
  const empty = boardMask - occupied;
  return (lowWins & empty & lowMask) + (highWins & high(empty)) * base;
}

function onlyOne(bits: number) {
  const lo = bits & lowMask;
  const hi = high(bits);
  return lo ? !hi && (lo & (lo - 1)) === 0 : hi !== 0 && (hi & (hi - 1)) === 0;
}

function safeDrops(drops: number, opponentWins: number) {
  const blocks = intersect(drops, opponentWins);
  if (blocks) {
    if (!onlyOne(blocks)) return 0;
    drops = blocks;
  }
  // A drop directly below an opponent win would make that square playable.
  return drops - intersect(drops, Math.floor(opponentWins / 2));
}

function countLane(bits: number) {
  let total = 0;
  for (; bits; bits &= bits - 1) total++;
  return total;
}

function count(bits: number) {
  return countLane(bits & lowMask) + countLane(high(bits));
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
    get(value: number): Entry | undefined {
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
    set(value: number, entry: Entry) {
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
  let occupied = 0;
  let stones = 0;
  let empty = 42;
  for (let col = 0; col < 7; col++) {
    let square = 2 ** (7 * col);
    for (let at = 35 + col; at >= 0 && cells[at]; at -= 7) {
      occupied += square;
      if (cells[at] === 2) stones += square;
      square *= 2;
      empty--;
    }
  }

  const master = budgetMs !== undefined;
  if (master && empty === 42) return columnOrder[0];
  // When the starting board is symmetric, searching one of each pair suffices.
  const rootColumns =
    master && cells.every((cell, at) => cell === cells[at + 6 - 2 * (at % 7)])
      ? columns[0] + columns[1] + columns[2] + columns[3]
      : boardMask;
  const drops = intersect(occupied + bottom, boardMask);
  const wins = intersect(drops, winningSquares(stones, occupied));
  const safe = intersect(
    safeDrops(drops, winningSquares(occupied - stones, occupied)),
    rootColumns,
  );
  const playable = wins || safe || drops;
  let best =
    columnOrder.find((col) => intersect(columns[col], playable) !== 0) ?? -1;
  if (wins || !safe || onlyOne(safe)) return best;

  const deadline =
    budgetMs === undefined ? Infinity : performance.now() + budgetMs;
  const table = master ? boundedTable() : new Map<number, Entry>();
  const ranked = new Uint16Array(43 * columnOrder.length);
  let nodes = 0;

  function rankDrops(
    side: number,
    mask: number,
    moves: number,
    first: number | undefined,
    offset: number,
  ) {
    // Keep one scratch row per ply so a recursive call cannot disturb its parent.
    let size = 0;
    for (const col of columnOrder) {
      const drop = intersect(moves, columns[col]);
      if (!drop || col === first) continue;
      const threats = count(winningSquares(side + drop, mask + drop));
      let slot = offset + size;
      while (slot > offset && ranked[slot - 1] >> 3 < threats) {
        ranked[slot] = ranked[slot - 1];
        slot--;
      }
      ranked[slot] = (threats << 3) | col;
      size++;
    }
    return size;
  }

  function search(
    side: number,
    mask: number,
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

    const legal = intersect(mask + bottom, boardMask);
    if (!legal) return 0;
    const ownWins = winningSquares(side, mask);
    if (intersect(legal, ownWins)) return winScore + left - 1;
    const other = mask - side;
    const otherWins = winningSquares(other, mask);
    const moves =
      left === empty
        ? intersect(safeDrops(legal, otherWins), rootColumns)
        : safeDrops(legal, otherWins);
    if (!moves) return -winScore - left + 2;
    // Follow forced blocks beyond the horizon before applying the heuristic.
    if (depth === 0 && !onlyOne(moves)) {
      const preferred = left % 2 === 0 ? oddRows : evenRows;
      return (
        18 * (count(ownWins) - count(otherWins)) +
        8 *
          (count(intersect(ownWins, preferred)) -
            count(intersect(otherWins, boardMask - preferred))) +
        3 *
          (count(intersect(side, columns[3])) -
            count(intersect(other, columns[3])))
      );
    }

    const initialAlpha = alpha;
    let bestScore = -Infinity;
    let bestCol = -1;
    // Deeper nodes can recoup ordering work through more alpha-beta cutoffs.
    const orderByThreats = master && depth >= 5;
    const offset = left * columnOrder.length;
    let size = columnOrder.length;
    for (let index = -1; index < size; index++) {
      if (orderByThreats && index === 0) {
        size = rankDrops(side, mask, moves, cached?.col, offset);
        if (!size) break;
      }
      const col =
        index === -1
          ? cached?.col
          : orderByThreats
            ? ranked[offset + index] & 7
            : columnOrder[index];
      if (col === undefined || (index >= 0 && col === cached?.col)) continue;
      const drop = intersect(moves, columns[col]);
      if (!drop) continue;
      const nextDepth = Math.max(0, depth - 1);
      // Once an ordered move sets alpha, test whether the others can beat it.
      const probe = master && bestCol >= 0 && alpha + 1 < beta;
      let next = search(
        other,
        mask + drop,
        left - 1,
        nextDepth,
        probe ? -alpha - 1 : -beta,
        -alpha,
      );
      if (probe && next !== undefined && -next > alpha && -next < beta)
        next = search(other, mask + drop, left - 1, nextDepth, -beta, -alpha);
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
